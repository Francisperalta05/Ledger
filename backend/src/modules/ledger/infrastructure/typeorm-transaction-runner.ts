import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AccountOrmEntity } from '../../accounts/infrastructure/account.orm-entity';
import { TypeOrmAccountRepository } from '../../accounts/infrastructure/typeorm-account.repository';
import { LedgerUnitOfWork, TransactionRunner } from '../application/transaction-runner.port';
import { TransactionOrmEntity } from './transaction.orm-entity';
import { TypeOrmTransactionRepository } from './typeorm-transaction.repository';

@Injectable()
export class TypeOrmTransactionRunner implements TransactionRunner {
  constructor(private readonly dataSource: DataSource) {}

  run<T>(work: (uow: LedgerUnitOfWork) => Promise<T>): Promise<T> {
    return this.dataSource.transaction((manager) =>
      work({
        accounts: new TypeOrmAccountRepository(manager.getRepository(AccountOrmEntity)),
        transactions: new TypeOrmTransactionRepository(manager.getRepository(TransactionOrmEntity)),
      }),
    );
  }
}
