import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { parseIdPipe } from '../../../shared/graphql/parse-id.pipe';
import { AuthenticatedUser } from '../../../shared/security/authenticated-user';
import { CurrentUser } from '../../auth/presentation/current-user.decorator';
import { CreditAccountUseCase } from '../application/credit-account.use-case';
import { DebitAccountUseCase } from '../application/debit-account.use-case';
import { GetAccountSummaryUseCase } from '../application/get-account-summary.use-case';
import { GetBalanceHistoryUseCase } from '../application/get-balance-history.use-case';
import { ListTransactionsUseCase } from '../application/list-transactions.use-case';
import {
  AccountSummary,
  BalancePoint,
  DateRangeInput,
  PageInput,
  TransactionFilterInput,
  TransactionInput,
  TransactionObject,
  TransactionPage,
} from './ledger.types';

/** Solo traduce GraphQL a casos de uso: no contiene reglas de negocio. */
@Resolver(() => TransactionObject)
export class LedgerResolver {
  constructor(
    private readonly creditAccountUseCase: CreditAccountUseCase,
    private readonly debitAccountUseCase: DebitAccountUseCase,
    private readonly listTransactionsUseCase: ListTransactionsUseCase,
    private readonly getAccountSummaryUseCase: GetAccountSummaryUseCase,
    private readonly getBalanceHistoryUseCase: GetBalanceHistoryUseCase,
  ) {}

  @Mutation(() => TransactionObject, { description: 'Registra un crédito (ingreso)' })
  creditAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: TransactionInput,
  ): Promise<TransactionObject> {
    return this.creditAccountUseCase.execute({ ...input, userId: user.userId });
  }

  @Mutation(() => TransactionObject, {
    description: 'Registra un débito (egreso); falla con INSUFFICIENT_FUNDS si el saldo no alcanza',
  })
  debitAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Args('input') input: TransactionInput,
  ): Promise<TransactionObject> {
    return this.debitAccountUseCase.execute({ ...input, userId: user.userId });
  }

  @Query(() => TransactionPage, { description: 'Movimientos con filtros y paginación' })
  transactions(
    @CurrentUser() user: AuthenticatedUser,
    @Args('accountId', { type: () => ID }, parseIdPipe) accountId: string,
    @Args('filter', { nullable: true }) filter?: TransactionFilterInput,
    @Args('page', { nullable: true }) page?: PageInput,
  ): Promise<TransactionPage> {
    return this.listTransactionsUseCase.execute(user.userId, accountId, filter, page);
  }

  @Query(() => AccountSummary, { description: 'Balance actual, total de créditos y de débitos' })
  accountSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Args('accountId', { type: () => ID }, parseIdPipe) accountId: string,
  ): Promise<AccountSummary> {
    return this.getAccountSummaryUseCase.execute(user.userId, accountId);
  }

  @Query(() => [BalancePoint], {
    description: 'Historial de saldo (del más antiguo al más reciente)',
  })
  balanceHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Args('accountId', { type: () => ID }, parseIdPipe) accountId: string,
    @Args('filter', { nullable: true }) filter?: DateRangeInput,
  ): Promise<BalancePoint[]> {
    return this.getBalanceHistoryUseCase.execute(user.userId, accountId, filter);
  }
}
