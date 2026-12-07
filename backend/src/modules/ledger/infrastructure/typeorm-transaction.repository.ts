import { Repository, SelectQueryBuilder } from 'typeorm';
import { NewTransaction, Transaction, TransactionType } from '../domain/transaction';
import {
  BalancePoint,
  PageRequest,
  TransactionFilter,
  TransactionRepository,
} from '../domain/transaction.repository';
import { TransactionOrmEntity } from './transaction.orm-entity';

export class TypeOrmTransactionRepository implements TransactionRepository {
  constructor(private readonly repo: Repository<TransactionOrmEntity>) {}

  async append(transaction: NewTransaction): Promise<Transaction> {
    const result = await this.repo
      .createQueryBuilder()
      .insert()
      .values(transaction)
      .returning('created_at')
      .execute();
    const [row] = result.raw as Array<{ created_at: Date }>;
    return { ...transaction, createdAt: row.created_at };
  }

  findByIdempotencyKey(accountId: string, idempotencyKey: string): Promise<Transaction | null> {
    return this.repo.findOneBy({ accountId, idempotencyKey });
  }

  async list(
    accountId: string,
    filter: TransactionFilter,
    page: PageRequest,
  ): Promise<{ items: Transaction[]; total: number }> {
    const [items, total] = await this.filtered(accountId, filter)
      .orderBy('t.created_at', 'DESC')
      .addOrderBy('t.id', 'DESC')
      .take(page.limit)
      .skip(page.offset)
      .getManyAndCount();
    return { items, total };
  }

  async totalsByType(accountId: string): Promise<{ totalCredits: number; totalDebits: number }> {
    const rows = await this.repo
      .createQueryBuilder('t')
      .select('t.type', 'type')
      .addSelect('COALESCE(SUM(t.amount), 0)', 'total')
      .where('t.account_id = :accountId', { accountId })
      .groupBy('t.type')
      .getRawMany<{ type: TransactionType; total: string }>();
    const total = (type: TransactionType) => Number(rows.find((r) => r.type === type)?.total ?? 0);
    return {
      totalCredits: total(TransactionType.credit),
      totalDebits: total(TransactionType.debit),
    };
  }

  async balanceHistory(
    accountId: string,
    filter: TransactionFilter,
    limit: number,
  ): Promise<BalancePoint[]> {
    const rows = await this.filtered(accountId, filter)
      .orderBy('t.created_at', 'DESC')
      .addOrderBy('t.id', 'DESC')
      .take(limit)
      .getMany();
    return rows.reverse().map((t) => ({ at: t.createdAt, balance: t.balanceAfter }));
  }

  private filtered(
    accountId: string,
    filter: TransactionFilter,
  ): SelectQueryBuilder<TransactionOrmEntity> {
    const query = this.repo
      .createQueryBuilder('t')
      .where('t.account_id = :accountId', { accountId });
    if (filter.type) query.andWhere('t.type = :type', { type: filter.type });
    if (filter.from) query.andWhere('t.created_at >= :from', { from: filter.from });
    if (filter.to) query.andWhere('t.created_at <= :to', { to: filter.to });
    return query;
  }
}
