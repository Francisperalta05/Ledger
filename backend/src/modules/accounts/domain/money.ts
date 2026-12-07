import { InvalidAmountError } from './account.errors';

/** Monto en centavos: entero, positivo y dentro del rango seguro de JavaScript. */
export class Money {
  private constructor(readonly cents: number) {}

  static ofCents(value: number): Money {
    if (!Number.isSafeInteger(value) || value <= 0) throw new InvalidAmountError();
    return new Money(value);
  }
}
