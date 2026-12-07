import { Module } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateAccountUseCase } from './application/create-account.use-case';
import { GetAccountUseCase } from './application/get-account.use-case';
import { ListMyAccountsUseCase } from './application/list-my-accounts.use-case';
import { ACCOUNT_REPOSITORY } from './domain/account.repository';
import { AccountOrmEntity } from './infrastructure/account.orm-entity';
import { TypeOrmAccountRepository } from './infrastructure/typeorm-account.repository';
import { AccountsResolver } from './presentation/accounts.resolver';

@Module({
  imports: [TypeOrmModule.forFeature([AccountOrmEntity])],
  providers: [
    CreateAccountUseCase,
    ListMyAccountsUseCase,
    GetAccountUseCase,
    AccountsResolver,
    {
      provide: ACCOUNT_REPOSITORY,
      inject: [getRepositoryToken(AccountOrmEntity)],
      useFactory: (repo: Repository<AccountOrmEntity>) => new TypeOrmAccountRepository(repo),
    },
  ],
  exports: [ACCOUNT_REPOSITORY],
})
export class AccountsModule {}
