import { ApolloClient, ApolloLink, HttpLink, InMemoryCache } from '@apollo/client';
import { SetContextLink } from '@apollo/client/link/context';
import { tap } from 'rxjs';
import { API_URL } from './config';
import { TransactionsData } from './graphql/operations';
import { lastSyncedAt } from './sync-status';

type TransactionsPage = TransactionsData['transactions'];

// Caché normalizada. "Cargar más" agrega los nuevos elementos a los ya cargados.
export function createCache(): InMemoryCache {
  return new InMemoryCache({
    typePolicies: {
      AccountSummary: { keyFields: ['accountId'] },
      Query: {
        fields: {
          transactions: {
            keyArgs: ['accountId', 'filter', 'page', ['limit']],
            merge(
              existing: TransactionsPage | undefined,
              incoming: TransactionsPage,
              { args },
            ): TransactionsPage {
              const offset = (args?.page as { offset?: number } | undefined)?.offset ?? 0;
              if (!existing || offset === 0) return incoming;
              return {
                ...incoming,
                items: [...existing.items.slice(0, offset), ...incoming.items],
              };
            },
          },
        },
      },
    },
  });
}

interface ClientOptions {
  getToken: () => string | null;
  onUnauthenticated: () => void;
  uri?: string;
}

export function createApolloClient({ getToken, onUnauthenticated, uri = API_URL }: ClientOptions) {
  const authLink = new SetContextLink((prevContext) => {
    const token = getToken();
    return token ? { headers: { ...prevContext.headers, Authorization: `Bearer ${token}` } } : {};
  });

  // Registra la última sincronización y cierra la sesión si el token expiró.
  const statusLink = new ApolloLink((operation, forward) =>
    forward(operation).pipe(
      tap((result) => {
        const expired = result.errors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED');
        if (expired && operation.operationName !== 'Login') onUnauthenticated();
        else lastSyncedAt(new Date());
      }),
    ),
  );

  return new ApolloClient({
    link: ApolloLink.from([authLink, statusLink, new HttpLink({ uri })]),
    cache: createCache(),
    defaultOptions: { watchQuery: { fetchPolicy: 'cache-and-network' } },
  });
}
