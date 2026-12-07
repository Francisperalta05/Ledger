import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { parseIdPipe } from '../../../shared/graphql/parse-id.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user';
import { CurrentUser } from '../../auth/presentation/current-user.decorator';
import { CreateAccountUseCase } from '../application/create-account.use-case';
import { GetAccountUseCase } from '../application/get-account.use-case';
import { ListMyAccountsUseCase } from '../application/list-my-accounts.use-case';
import { AccountObject, CreateAccountInput } from './account.types';

@Resolver(() => AccountObject)
export class AccountsResolver {
  constructor(
    private readonly createAccountUseCase: CreateAccountUseCase,
    private readonly listMyAccountsUseCase: ListMyAccountsUseCase,
    private readonly getAccountUseCase: GetAccountUseCase,
  ) {}

  @Mutation(() => AccountObject, { description: 'Crea una cuenta para el usuario autenticado' })
  createAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: CreateAccountInput,
  ): Promise<AccountObject> {
    return this.createAccountUseCase.execute({ ...input, userId: user.userId });
  }

  @Query(() => [AccountObject], { description: 'Cuentas del usuario autenticado' })
  myAccounts(@CurrentUser() user: AuthenticatedUser): Promise<AccountObject[]> {
    return this.listMyAccountsUseCase.execute(user.userId);
  }

  @Query(() => AccountObject, { description: 'Detalle de una cuenta, incluido su saldo' })
  account(
    @CurrentUser() user: AuthenticatedUser,
    @Args('id', { type: () => ID }, parseIdPipe) id: string,
  ): Promise<AccountObject> {
    return this.getAccountUseCase.execute(user.userId, id);
  }
}
