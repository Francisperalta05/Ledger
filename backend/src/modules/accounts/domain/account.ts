import { randomUUID } from 'node:crypto';
import { AccountClosedError, InsufficientFundsError, InvalidAmountError } from './account.errors';
import { Money } from './money';

export enum AccountType {
  checking = 'checking',
  savings = 'savings',
}

export enum AccountStatus {
  active = 'active',
  closed = 'closed',
}

export interface AccountProps {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  currency: string;
  balance: number;
  status: AccountStatus;
  createdAt: Date;
}

/** Cuenta bancaria. Concentra las reglas de saldo: el resto del sistema solo las invoca. */
export class Account {
  private constructor(private props: AccountProps) {}

  static open(input: Pick<AccountProps, 'userId' | 'name' | 'type' | 'currency'>): Account {
    return new Account({
      ...input,
      id: randomUUID(),
      balance: 0,
      status: AccountStatus.active,
      createdAt: new Date(),
    });
  }

  static restore(props: AccountProps): Account {
    return new Account({ ...props });
  }

  get id() {
    return this.props.id;
  }
  get balance() {
    return this.props.balance;
  }

  credit(amount: Money): void {
    this.assertActive();
    const next = this.props.balance + amount.cents;
    if (!Number.isSafeInteger(next)) throw new InvalidAmountError();
    this.props.balance = next;
  }

  debit(amount: Money): void {
    this.assertActive();
    if (amount.cents > this.props.balance) throw new InsufficientFundsError();
    this.props.balance -= amount.cents;
  }

  toSnapshot(): AccountProps {
    return { ...this.props };
  }

  private assertActive(): void {
    if (this.props.status !== AccountStatus.active) throw new AccountClosedError();
  }
}
