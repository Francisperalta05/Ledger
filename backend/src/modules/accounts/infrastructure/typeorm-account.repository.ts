import { Repository } from 'typeorm';
import { Account } from '../domain/account';
import { AccountRepository } from '../domain/account.repository';
import { AccountOrmEntity } from './account.orm-entity';

const toDomain = (row: AccountOrmEntity): Account => Account.restore({ ...row });

// Recibe el Repository para poder crearse también con el EntityManager de una transacción.
export class TypeOrmAccountRepository implements AccountRepository {
  constructor(private readonly repo: Repository<AccountOrmEntity>) {}

  async findByIdForUser(id: string, userId: string): Promise<Account | null> {
    const row = await this.repo.findOneBy({ id, userId });
    return row ? toDomain(row) : null;
  }

  async findAllByUser(userId: string): Promise<Account[]> {
    const rows = await this.repo.find({ where: { userId }, order: { createdAt: 'ASC' } });
    return rows.map(toDomain);
  }

  async findByIdForUserForUpdate(id: string, userId: string): Promise<Account | null> {
    const row = await this.repo.findOne({
      where: { id, userId },
      lock: { mode: 'pessimistic_write' },
    });
    return row ? toDomain(row) : null;
  }

  async insert(account: Account): Promise<void> {
    await this.repo.insert(account.toSnapshot());
  }

  async updateBalance(account: Account): Promise<void> {
    await this.repo.update({ id: account.id }, { balance: account.balance });
  }
}
