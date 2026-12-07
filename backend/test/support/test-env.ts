// Entorno de integración: base ledger_test y base 1 de Redis, para no tocar datos de desarrollo.
const TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USER: 'ledger',
  DB_PASSWORD: 'ledger',
  DB_NAME: 'ledger_test',
  REDIS_HOST: 'localhost',
  REDIS_PORT: '6379',
  REDIS_DB: '1',
  JWT_SECRET: 'test-secret-with-enough-length',
  JWT_EXPIRES_IN: '1h',
  CACHE_TTL_SECONDS: '30',
  LOGIN_MAX_ATTEMPTS: '5',
  LOGIN_WINDOW_SECONDS: '60',
};

export function applyTestEnv(): void {
  for (const [key, value] of Object.entries(TEST_ENV)) {
    process.env[key] ??= value;
  }
  // La base de pruebas nunca se toma del .env de desarrollo.
  process.env.DB_NAME = process.env.TEST_DB_NAME ?? 'ledger_test';
}

applyTestEnv();
