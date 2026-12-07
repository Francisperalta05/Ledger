import { cacheKeys } from '../../../shared/cache/cache.port';
import {
  InMemoryAccountRepository,
  InMemoryCache,
  InMemoryTransactionRepository,
  InMemoryTransactionRunner,
} from '../../../test-utils/in-memory';
import { Account, AccountType } from '../../accounts/domain/account';
import { AccountNotFoundError } from '../../accounts/domain/account.errors';
import { InvalidDateRangeError } from '../domain/ledger.errors';
import { TransactionType } from '../domain/transaction';
import { CreditAccountUseCase } from './credit-account.use-case';
import { DebitAccountUseCase } from './debit-account.use-case';
import { GetAccountSummaryUseCase } from './get-account-summary.use-case';
import { GetBalanceHistoryUseCase } from './get-balance-history.use-case';
import { ListTransactionsUseCase } from './list-transactions.use-case';

const USER = 'user-1';

async function setup() {
  const accounts = new InMemoryAccountRepository();
  const transactions = new InMemoryTransactionRepository();
  const cache = new InMemoryCache();
  const runner = new InMemoryTransactionRunner(accounts, transactions);
  const account = accounts.seed(
    Account.open({ userId: USER, name: 'Nómina', type: AccountType.checking, currency: 'DOP' }),
  );
  const credit = new CreditAccountUseCase(runner, cache);
  const debit = new DebitAccountUseCase(runner, cache);
  // Saldo: +10000, -2000, +500, -1500, +3000 => 10000
  for (const [kind, amount] of [
    ['c', 10_000],
    ['d', 2_000],
    ['c', 500],
    ['d', 1_500],
    ['c', 3_000],
  ] as const) {
    const useCase = kind === 'c' ? credit : debit;
    await useCase.execute({ userId: USER, accountId: account.id, amount });
  }
  return {
    accountId: account.id,
    transactions,
    cache,
    credit,
    list: new ListTransactionsUseCase(accounts, transactions),
    summary: new GetAccountSummaryUseCase(accounts, transactions, cache),
    history: new GetBalanceHistoryUseCase(accounts, transactions),
  };
}

describe('ListTransactionsUseCase', () => {
  it('pagina del más reciente al más antiguo e informa total y hasNextPage', async () => {
    const { list, accountId } = await setup();

    const first = await list.execute(USER, accountId, {}, { limit: 2, offset: 0 });
    const last = await list.execute(USER, accountId, {}, { limit: 2, offset: 4 });

    expect(first.items.map((t) => t.amount)).toEqual([3_000, 1_500]);
    expect(first).toMatchObject({ total: 5, hasNextPage: true });
    expect(last.items.map((t) => t.amount)).toEqual([10_000]);
    expect(last.hasNextPage).toBe(false);
  });

  it('usa 20 por página por defecto y nunca más de 100', async () => {
    const { list, accountId, transactions } = await setup();
    const spy = jest.spyOn(transactions, 'list');

    await list.execute(USER, accountId);
    await list.execute(USER, accountId, {}, { limit: 1_000 });

    expect(spy.mock.calls[0][2]).toEqual({ limit: 20, offset: 0 });
    expect(spy.mock.calls[1][2]).toEqual({ limit: 100, offset: 0 });
  });

  it('filtra por tipo y por rango de fechas', async () => {
    const { list, accountId, transactions } = await setup();
    const [, second, third] = transactions.rows;

    const debits = await list.execute(USER, accountId, { type: TransactionType.debit });
    const range = await list.execute(USER, accountId, {
      from: second.createdAt,
      to: third.createdAt,
    });

    expect(debits.items.map((t) => t.amount)).toEqual([1_500, 2_000]);
    expect(range.items.map((t) => t.amount)).toEqual([500, 2_000]);
  });

  it('rechaza un rango con "desde" posterior a "hasta"', async () => {
    const { list, accountId } = await setup();

    await expect(
      list.execute(USER, accountId, { from: new Date('2026-12-05'), to: new Date('2026-12-01') }),
    ).rejects.toBeInstanceOf(InvalidDateRangeError);
  });

  it('no deja listar movimientos de una cuenta ajena', async () => {
    const { list, accountId } = await setup();

    await expect(list.execute('otro', accountId)).rejects.toBeInstanceOf(AccountNotFoundError);
  });
});

describe('GetAccountSummaryUseCase', () => {
  it('devuelve saldo y totales, y créditos − débitos = saldo', async () => {
    const { summary, accountId } = await setup();

    const result = await summary.execute(USER, accountId);

    expect(result).toEqual({
      accountId,
      currency: 'DOP',
      balance: 10_000,
      totalCredits: 13_500,
      totalDebits: 3_500,
    });
    expect(result.totalCredits - result.totalDebits).toBe(result.balance);
  });

  it('se cachea y se invalida con el siguiente movimiento', async () => {
    const { summary, credit, accountId, cache } = await setup();

    await summary.execute(USER, accountId);
    expect(cache.store.has(cacheKeys.summary(USER, accountId))).toBe(true);

    await credit.execute({ userId: USER, accountId, amount: 1_000 });
    expect(cache.store.has(cacheKeys.summary(USER, accountId))).toBe(false);
    expect((await summary.execute(USER, accountId)).balance).toBe(11_000);
  });

  it('no deja ver el resumen de una cuenta ajena', async () => {
    const { summary, accountId } = await setup();

    await expect(summary.execute('otro', accountId)).rejects.toBeInstanceOf(AccountNotFoundError);
  });
});

describe('GetBalanceHistoryUseCase', () => {
  it('reconstruye el saldo tras cada movimiento, del más antiguo al más reciente', async () => {
    const { history, accountId } = await setup();

    const points = await history.execute(USER, accountId);

    expect(points.map((p) => p.balance)).toEqual([10_000, 8_000, 8_500, 7_000, 10_000]);
  });

  it('valida la cuenta y el rango', async () => {
    const { history, accountId } = await setup();

    await expect(history.execute('otro', accountId)).rejects.toBeInstanceOf(AccountNotFoundError);
    await expect(
      history.execute(USER, accountId, {
        from: new Date('2026-12-05'),
        to: new Date('2026-12-01'),
      }),
    ).rejects.toBeInstanceOf(InvalidDateRangeError);
  });
});
