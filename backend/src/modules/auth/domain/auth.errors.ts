import { DomainError, ErrorCode } from '../../../shared/domain/domain.error';

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super(ErrorCode.UNAUTHENTICATED, 'Correo o contraseña incorrectos.');
  }
}

export class EmailAlreadyRegisteredError extends DomainError {
  constructor() {
    super(ErrorCode.VALIDATION_ERROR, 'Ya existe un usuario registrado con ese correo.');
  }
}

export class TooManyLoginAttemptsError extends DomainError {
  constructor() {
    super(
      ErrorCode.TOO_MANY_REQUESTS,
      'Demasiados intentos de inicio de sesión. Inténtalo de nuevo más tarde.',
    );
  }
}
