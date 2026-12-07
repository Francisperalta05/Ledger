import { CombinedGraphQLErrors } from '@apollo/client';
import { AppError, appError, ErrorCode } from '../domain/errors';

export function toAppError(
  error: unknown,
  overrides?: Partial<Record<ErrorCode, string>>,
): AppError {
  if (CombinedGraphQLErrors.is(error)) {
    const [first] = error.errors;
    const code = first?.extensions?.code;
    return appError(typeof code === 'string' ? code : undefined, first?.message, overrides);
  }
  return appError('NETWORK_ERROR', undefined, overrides);
}

export const isUnauthenticated = (error: unknown) =>
  CombinedGraphQLErrors.is(error) &&
  error.errors.some((e) => e.extensions?.code === 'UNAUTHENTICATED');
