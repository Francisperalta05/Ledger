import { ValidationError } from '../../../shared/domain/domain.error';

export class IdempotencyKeyConflictError extends ValidationError {
  constructor() {
    super('La clave de idempotencia ya se usó para otro movimiento con datos distintos.');
  }
}

export class InvalidDateRangeError extends ValidationError {
  constructor() {
    super('La fecha "desde" no puede ser posterior a la fecha "hasta".');
  }
}
