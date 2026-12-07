import { NewTransaction, Transaction, TransactionType } from './transaction';

export interface TransactionFilter {
  type?: TransactionType;
  from?: Date;
  to?: Date;
}

export interface PageRequest {
  limit: number;
  offset: number;
}

export interface BalancePoint {
  at: Date;
  balance: number;
}

export interface TransactionRepository {
  append(transaction: NewTransaction): Promise<Transaction>;
  findByIdempotencyKey(accountId: string, idempotencyKey: string): Promise<Transaction | null>;
  list(
    accountId: string,
    filter: TransactionFilter,
    page: PageRequest,
  ): Promise<{ items: Transaction[]; total: number }>;
  totalsByType(accountId: string): Promise<{ totalCredits: number; totalDebits: number }>;
  balanceHistory(
    accountId: string,
    filter: TransactionFilter,
    limit: number,
  ): Promise<BalancePoint[]>;
}

export const TRANSACTION_REPOSITORY = Symbol('TRANSACTION_REPOSITORY');
