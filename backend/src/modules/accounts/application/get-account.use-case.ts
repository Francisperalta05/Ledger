import { Inject, Injectable } from '@nestjs/common';
import { CACHE_PORT, cacheKeys, CachePort } from '../../../shared/cache/cache.port';
import { AccountProps } from '../domain/account';
import { AccountNotFoundError } from '../domain/account.errors';
import { ACCOUNT_REPOSITORY, AccountRepository } from '../domain/account.repository';

@Injectable()
export class GetAccountUseCase {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepository,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  async execute(userId: string, accountId: string): Promise<AccountProps> {
    const key = cacheKeys.account(userId, accountId);
    const cached = await this.cache.get<AccountProps>(key);
    if (cached) return { ...cached, createdAt: new Date(cached.createdAt) };

    const account = await this.accounts.findByIdForUser(accountId, userId);
    if (!account) throw new AccountNotFoundError();

    const snapshot = account.toSnapshot();
    await this.cache.set(key, snapshot);
    return snapshot;
  }
}
