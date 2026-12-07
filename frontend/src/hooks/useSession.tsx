import { ApolloClient } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { createApolloClient } from '../data/apollo-client';
import {
  getAuthToken,
  notifySessionExpired,
  onSessionExpired,
  setAuthToken,
} from '../data/auth-token';
import { sessionStorage } from '../data/session-storage';
import { Session } from '../domain/types';

type SessionStatus = 'loading' | 'signedOut' | 'signedIn';

interface SessionContextValue {
  status: SessionStatus;
  session: Session | null;
  signIn: (session: Session) => Promise<void>;
  signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

interface Props {
  children: ReactNode;
  client?: ApolloClient;
}

export function SessionProvider({ children, client: injectedClient }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [client] = useState(
    () =>
      injectedClient ??
      createApolloClient({ getToken: getAuthToken, onUnauthenticated: notifySessionExpired }),
  );

  const signIn = useCallback(async (next: Session) => {
    setAuthToken(next.token);
    await sessionStorage.save(next);
    setSession(next);
    setStatus('signedIn');
  }, []);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    await sessionStorage.clear();
    await client.clearStore();
    setSession(null);
    setStatus('signedOut');
  }, [client]);

  useEffect(() => onSessionExpired(() => void signOut()), [signOut]);

  useEffect(() => {
    let cancelled = false;
    sessionStorage
      .load()
      .catch(() => null)
      .then((stored) => {
        if (cancelled) return;
        setAuthToken(stored?.token ?? null);
        setSession(stored);
        setStatus(stored ? 'signedIn' : 'signedOut');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({ status, session, signIn, signOut }),
    [status, session, signIn, signOut],
  );

  return (
    <ApolloProvider client={client}>
      <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
    </ApolloProvider>
  );
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession debe usarse dentro de SessionProvider');
  return value;
}
