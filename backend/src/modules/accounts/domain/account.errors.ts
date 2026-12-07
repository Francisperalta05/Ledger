import { DomainError, ErrorCode } from '../../../shared/domain/domain.error';

export class AccountNotFoundError extends DomainError {
  constructor() {
    super(ErrorCode.ACCOUNT_NOT_FOUND, 'La cuenta no existe.');
  }
}

export class AccountClosedError extends DomainError {
  constructor() {
    super(ErrorCode.ACCOUNT_CLOSED, 'La cuenta está cerrada y no acepta movimientos.');
  }
}

export class InsufficientFundsError extends DomainError {
  constructor() {
    super(ErrorCode.INSUFFICIENT_FUNDS, 'Saldo insuficiente. El monto supera tu saldo disponible.');
  }
}

export class InvalidAmountError extends DomainError {
  constructor() {
    super(
      ErrorCode.INVALID_AMOUNT,
      'El monto debe ser un número entero de centavos mayor que cero.',
    );
  }
}
