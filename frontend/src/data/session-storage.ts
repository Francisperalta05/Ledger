import * as SecureStore from 'expo-secure-store';
import { Session } from '../domain/types';

const KEY = 'ledger.session';

export const sessionStorage = {
  async load(): Promise<Session | null> {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<Session>;
      return parsed.token && parsed.email ? { token: parsed.token, email: parsed.email } : null;
    } catch {
      return null;
    }
  },
  save: (session: Session) => SecureStore.setItemAsync(KEY, JSON.stringify(session)),
  clear: () => SecureStore.deleteItemAsync(KEY),
};
