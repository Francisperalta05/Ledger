/** Puerto de caché de lectura. Nunca se usa para decidir reglas de negocio. */
export interface CachePort {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds?: number): Promise<void>;
  del(...keys: string[]): Promise<void>;
}

export const CACHE_PORT = Symbol('CACHE_PORT');

export const cacheKeys = {
  account: (userId: string, accountId: string) => `account:${userId}:${accountId}`,
  summary: (userId: string, accountId: string) => `summary:${userId}:${accountId}`,
};
