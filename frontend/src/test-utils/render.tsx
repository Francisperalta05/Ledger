import { ApolloClient } from '@apollo/client';
import { MockLink } from '@apollo/client/testing';
import { render } from '@testing-library/react-native';
import { ReactElement, ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createCache } from '../data/apollo-client';
import { sessionStorage } from '../data/session-storage';
import { Account, AccountSummary, Session, Transaction } from '../domain/types';
import { SessionProvider } from '../hooks/useSession';
import { RootStackParamList, ScreenProps } from '../navigation/types';

export const SESSION: Session = { token: 'test-token', email: 'ana.perez@correo.com' };

/** Cliente Apollo con la caché real de la app y respuestas simuladas. */
export const mockClient = (mocks: MockLink.MockedResponse[]) =>
  new ApolloClient({
    link: new MockLink(mocks, { defaultOptions: { delay: 0 } }),
    cache: createCache(),
  });

export function Providers({ client, children }: { client: ApolloClient; children: ReactNode }) {
  return (
    <SafeAreaProvider>
      <SessionProvider client={client}>{children}</SessionProvider>
    </SafeAreaProvider>
  );
}

export async function renderWithProviders(
  ui: ReactElement,
  {
    mocks = [],
    session = SESSION,
    prepare,
  }: {
    mocks?: MockLink.MockedResponse[];
    session?: Session | null;
    prepare?: (client: ApolloClient) => void;
  } = {},
) {
  if (session) await sessionStorage.save(session);
  else await sessionStorage.clear();
  const client = mockClient(mocks);
  prepare?.(client);
  const result = await render(<Providers client={client}>{ui}</Providers>);
  return { ...result, client };
}

export function screenProps<T extends keyof RootStackParamList>(
  name: T,
  params: RootStackParamList[T],
): ScreenProps<T> {
  const navigation = { navigate: jest.fn(), goBack: jest.fn() };
  return {
    navigation: navigation as unknown as ScreenProps<T>['navigation'],
    route: { key: `${name}-key`, name, params } as unknown as ScreenProps<T>['route'],
  };
}

export const graphqlError = (code: string, message = 'Error') => ({
  errors: [{ message, extensions: { code } }],
});

export const anyVariables = () => true;

export const account = (overrides: Partial<Account> = {}): Account & { __typename: 'Account' } => ({
  __typename: 'Account',
  id: 'a1b2c3d4-0000-0000-0000-000000004821',
  name: 'Cuenta de nómina',
  type: 'checking',
  currency: 'DOP',
  balance: 4_825_000,
  status: 'active',
  createdAt: '2026-11-01T12:00:00.000Z',
  ...overrides,
});

export const transaction = (
  overrides: Partial<Transaction> = {},
): Transaction & { __typename: 'Transaction' } => ({
  __typename: 'Transaction',
  id: 'tx-1',
  accountId: account().id,
  type: 'credit',
  amount: 500_000,
  balanceAfter: 4_825_000,
  description: 'Transferencia recibida',
  createdAt: new Date().toISOString(),
  ...overrides,
});

export const summary = (
  overrides: Partial<AccountSummary> = {},
): AccountSummary & { __typename: 'AccountSummary' } => ({
  __typename: 'AccountSummary',
  accountId: account().id,
  currency: 'DOP',
  balance: 4_825_000,
  totalCredits: 9_500_000,
  totalDebits: 4_675_000,
  ...overrides,
});
