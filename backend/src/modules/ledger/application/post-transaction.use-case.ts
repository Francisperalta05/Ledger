import { CachePort, cacheKeys } from '../../../shared/cache/cache.port';
import { AccountNotFoundError } from '../../accounts/domain/account.errors';
import { Money } from '../../accounts/domain/money';
import { IdempotencyKeyConflictError } from '../domain/ledger.errors';
import { recordTransaction, Transaction, TransactionType } from '../domain/transaction';
import { TransactionRunner } from './transaction-runner.port';

export interface PostTransactionCommand {
  userId: string;
  accountId: string;
  amount: number;
  description?: string | null;
  idempotencyKey?: string | null;
}

// Flujo común de crédito y débito: transacción, bloqueo de la cuenta, idempotencia, regla de dominio
// y guardado. Si algo falla se revierte todo; la caché se invalida después del commit.
export abstract class PostTransactionUseCase {
  protected abstract readonly type: TransactionType;

  constructor(
    private readonly runner: TransactionRunner,
    private readonly cache: CachePort,
  ) {}

  async execute(command: PostTransactionCommand): Promise<Transaction> {
    const amount = Money.ofCents(command.amount);
    const description = command.description?.trim() || null;
    const idempotencyKey = command.idempotencyKey?.trim() || null;

    const transaction = await this.runner.run(async ({ accounts, transactions }) => {
      const account = await accounts.findByIdForUserForUpdate(command.accountId, command.userId);
      if (!account) throw new AccountNotFoundError();

      if (idempotencyKey) {
        const existing = await transactions.findByIdempotencyKey(account.id, idempotencyKey);
        if (existing) {
          if (existing.type !== this.type || existing.amount !== amount.cents) {
            throw new IdempotencyKeyConflictError();
          }
          return existing;
        }
      }

      if (this.type === TransactionType.credit) account.credit(amount);
      else account.debit(amount);

      await accounts.updateBalance(account);
      return transactions.append(
        recordTransaction({
          accountId: account.id,
          type: this.type,
          amount: amount.cents,
          balanceAfter: account.balance,
          description,
          idempotencyKey,
        }),
      );
    });

    await this.cache.del(
      cacheKeys.account(command.userId, command.accountId),
      cacheKeys.summary(command.userId, command.accountId),
    );
    return transaction;
  }
}
