import { CachePort } from '../shared/cache/cache.port';
import { Account, AccountProps } from '../modules/accounts/domain/account';
import { AccountRepository } from '../modules/accounts/domain/account.repository';
import {
  LedgerUnitOfWork,
  TransactionRunner,
} from '../modules/ledger/application/transaction-runner.port';
import { NewTransaction, Transaction, TransactionType } from '../modules/ledger/domain/transaction';
import {
  BalancePoint,
  PageRequest,
  TransactionFilter,
  TransactionRepository,
} from '../modules/ledger/domain/transaction.repository';

/** Dobles de prueba en memoria para los puertos. Solo se usan en pruebas unitarias. */
export class InMemoryAccountRepository implements AccountRepository {
  readonly rows = new Map<string, AccountProps>();

  seed(account: Account): Account {
    this.rows.set(account.id, account.toSnapshot());
    return account;
  }

  findByIdForUser(id: string, userId: string): Promise<Account | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row && row.userId === userId ? Account.restore(row) : null);
  }

  findAllByUser(userId: string): Promise<Account[]> {
    return Promise.resolve(
      [...this.rows.values()].filter((r) => r.userId === userId).map((r) => Account.restore(r)),
    );
  }

  findByIdForUserForUpdate(id: string, userId: string): Promise<Account | null> {
    return this.findByIdForUser(id, userId);
  }

  insert(account: Account): Promise<void> {
    this.rows.set(account.id, account.toSnapshot());
    return Promise.resolve();
  }

  updateBalance(account: Account): Promise<void> {
    const row = this.rows.get(account.id);
    if (row) row.balance = account.balance;
    return Promise.resolve();
  }
}

export class InMemoryCache implements CachePort {
  readonly store = new Map<string, string>();

  get<T>(key: string): Promise<T | null> {
    const raw = this.store.get(key);
    return Promise.resolve(raw ? (JSON.parse(raw) as T) : null);
  }

  set<T>(key: string, value: T): Promise<void> {
    this.store.set(key, JSON.stringify(value));
    return Promise.resolve();
  }

  del(...keys: string[]): Promise<void> {
    keys.forEach((key) => this.store.delete(key));
    return Promise.resolve();
  }
}

export class InMemoryTransactionRepository implements TransactionRepository {
  readonly rows: Transaction[] = [];
  private clock = Date.UTC(2026, 11, 1);

  append(transaction: NewTransaction): Promise<Transaction> {
    const stored = { ...transaction, createdAt: new Date((this.clock += 1000)) };
    this.rows.push(stored);
    return Promise.resolve(stored);
  }

  findByIdempotencyKey(accountId: string, key: string): Promise<Transaction | null> {
    return Promise.resolve(
      this.rows.find((t) => t.accountId === accountId && t.idempotencyKey === key) ?? null,
    );
  }

  list(accountId: string, filter: TransactionFilter, page: PageRequest) {
    const all = this.filtered(accountId, filter).reverse();
    return Promise.resolve({
      items: all.slice(page.offset, page.offset + page.limit),
      total: all.length,
    });
  }

  totalsByType(accountId: string) {
    const sum = (type: TransactionType) =>
      this.rows
        .filter((t) => t.accountId === accountId && t.type === type)
        .reduce((acc, t) => acc + t.amount, 0);
    return Promise.resolve({
      totalCredits: sum(TransactionType.credit),
      totalDebits: sum(TransactionType.debit),
    });
  }

  balanceHistory(
    accountId: string,
    filter: TransactionFilter,
    limit: number,
  ): Promise<BalancePoint[]> {
    return Promise.resolve(
      this.filtered(accountId, filter)
        .slice(-limit)
        .map((t) => ({ at: t.createdAt, balance: t.balanceAfter })),
    );
  }

  private filtered(accountId: string, filter: TransactionFilter): Transaction[] {
    return this.rows.filter(
      (t) =>
        t.accountId === accountId &&
        (!filter.type || t.type === filter.type) &&
        (!filter.from || t.createdAt >= filter.from) &&
        (!filter.to || t.createdAt <= filter.to),
    );
  }
}

/** Runner en memoria: ejecuta el trabajo sin transacción. La atomicidad real se prueba en test/. */
export class InMemoryTransactionRunner implements TransactionRunner {
  constructor(
    readonly accounts: InMemoryAccountRepository,
    readonly transactions: InMemoryTransactionRepository,
  ) {}

  run<T>(work: (uow: LedgerUnitOfWork) => Promise<T>): Promise<T> {
    return work({ accounts: this.accounts, transactions: this.transactions });
  }
}
