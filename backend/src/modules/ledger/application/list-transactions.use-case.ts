import { Inject, Injectable } from '@nestjs/common';
import { AccountNotFoundError } from '../../accounts/domain/account.errors';
import { ACCOUNT_REPOSITORY, AccountRepository } from '../../accounts/domain/account.repository';
import { InvalidDateRangeError } from '../domain/ledger.errors';
import { Transaction } from '../domain/transaction';
import {
  TRANSACTION_REPOSITORY,
  TransactionFilter,
  TransactionRepository,
} from '../domain/transaction.repository';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export interface TransactionPage {
  items: Transaction[];
  total: number;
  hasNextPage: boolean;
}

export function assertValidRange(filter: TransactionFilter): void {
  if (filter.from && filter.to && filter.from > filter.to) throw new InvalidDateRangeError();
}

@Injectable()
export class ListTransactionsUseCase {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepository,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
  ) {}

  async execute(
    userId: string,
    accountId: string,
    filter: TransactionFilter = {},
    page: { limit?: number; offset?: number } = {},
  ): Promise<TransactionPage> {
    assertValidRange(filter);
    if (!(await this.accounts.findByIdForUser(accountId, userId))) throw new AccountNotFoundError();

    const limit = Math.min(Math.max(page.limit ?? DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
    const offset = Math.max(page.offset ?? 0, 0);
    const { items, total } = await this.transactions.list(accountId, filter, { limit, offset });
    return { items, total, hasNextPage: offset + items.length < total };
  }
}
