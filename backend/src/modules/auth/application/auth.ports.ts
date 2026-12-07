export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

export interface TokenIssuer {
  issue(payload: { userId: string; email: string }): Promise<string>;
}

export interface LoginAttemptLimiter {
  /** Lanza TooManyLoginAttemptsError si el cliente superó el límite. */
  assertAllowed(clientKey: string): Promise<void>;
  registerFailure(clientKey: string): Promise<void>;
  reset(clientKey: string): Promise<void>;
}

export const PASSWORD_HASHER = Symbol('PASSWORD_HASHER');
export const TOKEN_ISSUER = Symbol('TOKEN_ISSUER');
export const LOGIN_ATTEMPT_LIMITER = Symbol('LOGIN_ATTEMPT_LIMITER');

export interface AuthResult {
  accessToken: string;
  user: { id: string; email: string };
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
