import { Inject, Injectable } from '@nestjs/common';
import { AccountProps } from '../domain/account';
import { ACCOUNT_REPOSITORY, AccountRepository } from '../domain/account.repository';

@Injectable()
export class ListMyAccountsUseCase {
  constructor(@Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepository) {}

  async execute(userId: string): Promise<AccountProps[]> {
    const accounts = await this.accounts.findAllByUser(userId);
    return accounts.map((account) => account.toSnapshot());
  }
}
