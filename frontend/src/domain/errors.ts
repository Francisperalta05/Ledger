export type ErrorCode =
  | 'INSUFFICIENT_FUNDS'
  | 'INVALID_AMOUNT'
  | 'ACCOUNT_NOT_FOUND'
  | 'ACCOUNT_CLOSED'
  | 'UNAUTHENTICATED'
  | 'VALIDATION_ERROR'
  | 'TOO_MANY_REQUESTS'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

export interface AppError {
  code: ErrorCode;
  message: string;
}

export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  INSUFFICIENT_FUNDS: 'Saldo insuficiente. El monto supera tu saldo disponible.',
  INVALID_AMOUNT: 'Ingresa un monto mayor que cero.',
  ACCOUNT_NOT_FOUND: 'No encontramos esta cuenta.',
  ACCOUNT_CLOSED: 'Esta cuenta está cerrada y no acepta movimientos.',
  UNAUTHENTICATED: 'Tu sesión expiró. Inicia sesión de nuevo.',
  VALIDATION_ERROR: 'Revisa los datos ingresados.',
  TOO_MANY_REQUESTS: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
  NETWORK_ERROR: 'Revisa tu conexión e inténtalo de nuevo.',
  UNKNOWN: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
};

/** En el login, UNAUTHENTICATED significa credenciales incorrectas. */
export const LOGIN_ERROR_MESSAGES: Partial<Record<ErrorCode, string>> = {
  UNAUTHENTICATED: 'Correo o contraseña incorrectos. Inténtalo de nuevo.',
};

const KNOWN = new Set<string>(Object.keys(ERROR_MESSAGES));

/**
 * Construye el error para la UI. VALIDATION_ERROR usa el mensaje del servidor, que ya viene
 * en español y explica qué campo falló; el resto usa los mensajes de esta tabla.
 */
export function appError(
  code: string | undefined,
  serverMessage?: string,
  overrides: Partial<Record<ErrorCode, string>> = {},
): AppError {
  const known: ErrorCode = code && KNOWN.has(code) ? (code as ErrorCode) : 'UNKNOWN';
  const message =
    overrides[known] ??
    (known === 'VALIDATION_ERROR' && serverMessage ? serverMessage : ERROR_MESSAGES[known]);
  return { code: known, message };
}
