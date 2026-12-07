import { Module } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountsModule } from '../accounts/accounts.module';
import { CreditAccountUseCase } from './application/credit-account.use-case';
import { DebitAccountUseCase } from './application/debit-account.use-case';
import { GetAccountSummaryUseCase } from './application/get-account-summary.use-case';
import { GetBalanceHistoryUseCase } from './application/get-balance-history.use-case';
import { ListTransactionsUseCase } from './application/list-transactions.use-case';
import { TRANSACTION_RUNNER } from './application/transaction-runner.port';
import { TRANSACTION_REPOSITORY } from './domain/transaction.repository';
import { TransactionOrmEntity } from './infrastructure/transaction.orm-entity';
import { TypeOrmTransactionRunner } from './infrastructure/typeorm-transaction-runner';
import { TypeOrmTransactionRepository } from './infrastructure/typeorm-transaction.repository';
import { LedgerResolver } from './presentation/ledger.resolver';

@Module({
  imports: [TypeOrmModule.forFeature([TransactionOrmEntity]), AccountsModule],
  providers: [
    CreditAccountUseCase,
    DebitAccountUseCase,
    ListTransactionsUseCase,
    GetAccountSummaryUseCase,
    GetBalanceHistoryUseCase,
    LedgerResolver,
    { provide: TRANSACTION_RUNNER, useClass: TypeOrmTransactionRunner },
    {
      provide: TRANSACTION_REPOSITORY,
      inject: [getRepositoryToken(TransactionOrmEntity)],
      useFactory: (repo: Repository<TransactionOrmEntity>) =>
        new TypeOrmTransactionRepository(repo),
    },
  ],
})
export class LedgerModule {}
