import { Inject, Injectable } from '@nestjs/common';
import { Account, AccountProps, AccountType } from '../domain/account';
import { ACCOUNT_REPOSITORY, AccountRepository } from '../domain/account.repository';

export interface CreateAccountCommand {
  userId: string;
  name: string;
  type: AccountType;
  currency: string;
}

@Injectable()
export class CreateAccountUseCase {
  constructor(@Inject(ACCOUNT_REPOSITORY) private readonly accounts: AccountRepository) {}

  async execute(command: CreateAccountCommand): Promise<AccountProps> {
    const account = Account.open({
      userId: command.userId,
      name: command.name.trim(),
      type: command.type,
      currency: command.currency.toUpperCase(),
    });
    await this.accounts.insert(account);
    return account.toSnapshot();
  }
}
