import { Inject, Injectable } from '@nestjs/common';
import { AccountNotFoundError } from '../../accounts/domain/account.errors';
import { ACCOUNT_REPOSITORY, AccountRepository } from '../../accounts/domain/account.repository';
import {
  BalancePoint,
  TRANSACTION_REPOSITORY,
  TransactionRepository,
} from '../domain/transaction.repository';
import { assertValidRange } from './list-transactions.use-case';

/** Máximo de puntos devueltos: los más recientes del rango. */
export const MAX_HISTORY_POINTS = 500;

@Injectable()
export class GetBalanceHistoryUseCase {
  constructor(
    @Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepository,
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
  ) {}

  async execute(
    userId: string,
    accountId: string,
    range: { from?: Date; to?: Date } = {},
  ): Promise<BalancePoint[]> {
    assertValidRange(range);
    if (!(await this.accounts.findByIdForUser(accountId, userId))) throw new AccountNotFoundError();
    return this.transactions.balanceHistory(accountId, range, MAX_HISTORY_POINTS);
  }
}
