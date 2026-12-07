import { randomUUID } from 'node:crypto';

export enum TransactionType {
  credit = 'credit',
  debit = 'debit',
}

/** Movimiento del ledger. Inmutable: una vez registrado no se edita ni se borra. */
export interface Transaction {
  readonly id: string;
  readonly accountId: string;
  readonly type: TransactionType;
  readonly amount: number;
  readonly balanceAfter: number;
  readonly description: string | null;
  readonly idempotencyKey: string | null;
  readonly createdAt: Date;
}

export type NewTransaction = Omit<Transaction, 'createdAt'>;

export function recordTransaction(input: Omit<NewTransaction, 'id'>): NewTransaction {
  return { id: randomUUID(), ...input };
}
