import { AccountRepository } from '../../accounts/domain/account.repository';
import { TransactionRepository } from '../domain/transaction.repository';

export interface LedgerUnitOfWork {
  accounts: AccountRepository;
  transactions: TransactionRepository;
}

/** Unit of Work: si `work` lanza un error se hace rollback. */
export interface TransactionRunner {
  run<T>(work: (uow: LedgerUnitOfWork) => Promise<T>): Promise<T>;
}

export const TRANSACTION_RUNNER = Symbol('TRANSACTION_RUNNER');
