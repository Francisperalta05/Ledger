import { Inject, Injectable } from '@nestjs/common';
import { CACHE_PORT, cacheKeys, CachePort } from '../../../shared/cache/cache.port';
import { AccountNotFoundError } from '../../accounts/domain/account.errors';
import { ACCOUNT_REPOSITORY, AccountRepository } from '../../accounts/domain/account.repository';
import { TRANSACTION_REPOSITORY, TransactionRepository } from '../domain/transaction.repository';

export interface AccountSummary {
  accountId: string;
  currency: string;
  balance: number;
  totalCredits: number;
  totalDebits: number;
}

@Injectable()
export class GetAccountSummaryUseCase {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepository,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  async execute(userId: string, accountId: string): Promise<AccountSummary> {
    const key = cacheKeys.summary(userId, accountId);
    const cached = await this.cache.get<AccountSummary>(key);
    if (cached) return cached;

    const account = await this.accounts.findByIdForUser(accountId, userId);
    if (!account) throw new AccountNotFoundError();

    const totals = await this.transactions.totalsByType(accountId);
    const summary: AccountSummary = {
      accountId,
      currency: account.toSnapshot().currency,
      balance: account.balance,
      ...totals,
    };
    await this.cache.set(key, summary);
    return summary;
  }
}
