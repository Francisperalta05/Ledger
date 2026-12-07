import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../../../shared/database/postgres-errors';
import { EmailAlreadyRegisteredError } from '../domain/auth.errors';
import { User } from '../domain/user';
import { UserRepository } from '../domain/user.repository';
import { UserOrmEntity } from './user.orm-entity';

@Injectable()
export class TypeOrmUserRepository implements UserRepository {
  constructor(@InjectRepository(UserOrmEntity) private readonly repo: Repository<UserOrmEntity>) {}

  findByEmail(email: string): Promise<User | null> {
    return this.repo.findOneBy({ email });
  }

  async create(email: string, passwordHash: string): Promise<User> {
    try {
      const result = await this.repo
        .createQueryBuilder()
        .insert()
        .values({ id: randomUUID(), email, passwordHash })
        .returning('*')
        .execute();
      const row = (result.raw as Array<{ id: string; created_at: Date }>)[0];
      return { id: row.id, email, passwordHash, createdAt: row.created_at };
    } catch (error) {
      if (isUniqueViolation(error, 'uq_users_email')) throw new EmailAlreadyRegisteredError();
      throw error;
    }
  }
}
