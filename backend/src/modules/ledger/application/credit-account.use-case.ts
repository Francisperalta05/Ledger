import { Inject, Injectable } from '@nestjs/common';
import { CACHE_PORT, CachePort } from '../../../shared/cache/cache.port';
import { TransactionType } from '../domain/transaction';
import { PostTransactionUseCase } from './post-transaction.use-case';
import { TRANSACTION_RUNNER, TransactionRunner } from './transaction-runner.port';

@Injectable()
export class CreditAccountUseCase extends PostTransactionUseCase {
  protected readonly type = TransactionType.credit;

  constructor(
    @Inject(TRANSACTION_RUNNER) runner: TransactionRunner,
    @Inject(CACHE_PORT) cache: CachePort,
  ) {
    super(runner, cache);
  }
}
