import { cacheKeys } from '../../../shared/cache/cache.port';
import {
  InMemoryAccountRepository,
  InMemoryCache,
  InMemoryTransactionRepository,
  InMemoryTransactionRunner,
} from '../../../test-utils/in-memory';
import { Account, AccountStatus, AccountType } from '../../accounts/domain/account';
import {
  AccountClosedError,
  AccountNotFoundError,
  InsufficientFundsError,
  InvalidAmountError,
} from '../../accounts/domain/account.errors';
import { IdempotencyKeyConflictError } from '../domain/ledger.errors';
import { TransactionType } from '../domain/transaction';
import { CreditAccountUseCase } from './credit-account.use-case';
import { DebitAccountUseCase } from './debit-account.use-case';

const USER = 'user-1';

function setup(initialBalance = 10_000, status = AccountStatus.active) {
  const accounts = new InMemoryAccountRepository();
  const transactions = new InMemoryTransactionRepository();
  const cache = new InMemoryCache();
  const runner = new InMemoryTransactionRunner(accounts, transactions);
  const account = accounts.seed(
    Account.restore({
      id: 'acc-1',
      userId: USER,
      name: 'Nómina',
      type: AccountType.checking,
      currency: 'DOP',
      balance: initialBalance,
      status,
      createdAt: new Date(),
    }),
  );
  const balance = () => accounts.rows.get(account.id)!.balance;
  return {
    accounts,
    transactions,
    cache,
    balance,
    credit: new CreditAccountUseCase(runner, cache),
    debit: new DebitAccountUseCase(runner, cache),
    cmd: (amount: number, extra: Record<string, unknown> = {}) => ({
      userId: USER,
      accountId: account.id,
      amount,
      ...extra,
    }),
  };
}

describe('CreditAccountUseCase', () => {
  it('suma el monto al saldo y registra el movimiento con balanceAfter', async () => {
    const { credit, cmd, balance, transactions } = setup(10_000);

    const tx = await credit.execute(cmd(2_550, { description: '  Depósito  ' }));

    expect(balance()).toBe(12_550);
    expect(tx).toMatchObject({
      type: TransactionType.credit,
      amount: 2_550,
      balanceAfter: 12_550,
      description: 'Depósito',
    });
    expect(transactions.rows).toHaveLength(1);
  });

  it('invalida la caché de la cuenta y del resumen', async () => {
    const { credit, cmd, cache } = setup();
    await cache.set(cacheKeys.account(USER, 'acc-1'), { stale: true });
    await cache.set(cacheKeys.summary(USER, 'acc-1'), { stale: true });

    await credit.execute(cmd(100));

    expect(cache.store.size).toBe(0);
  });
});

describe('DebitAccountUseCase', () => {
  it('resta el monto del saldo', async () => {
    const { debit, cmd, balance } = setup(10_000);

    const tx = await debit.execute(cmd(4_000));

    expect(balance()).toBe(6_000);
    expect(tx).toMatchObject({ type: TransactionType.debit, amount: 4_000, balanceAfter: 6_000 });
  });

  it('acepta un débito igual al saldo y deja la cuenta en cero', async () => {
    const { debit, cmd, balance } = setup(10_000);

    const tx = await debit.execute(cmd(10_000));

    expect(balance()).toBe(0);
    expect(tx.balanceAfter).toBe(0);
  });

  it('rechaza un débito de un centavo más que el saldo con INSUFFICIENT_FUNDS', async () => {
    const { debit, cmd, balance, transactions } = setup(10_000);

    const error = await debit.execute(cmd(10_001)).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(InsufficientFundsError);
    expect((error as InsufficientFundsError).code).toBe('INSUFFICIENT_FUNDS');
    expect(balance()).toBe(10_000);
    expect(transactions.rows).toHaveLength(0);
  });
});

describe('reglas comunes de crédito y débito', () => {
  it.each([0, -100, 10.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1])(
    'rechaza el monto inválido %p con INVALID_AMOUNT',
    async (amount) => {
      const { credit, debit, cmd, balance } = setup(10_000);

      await expect(credit.execute(cmd(amount))).rejects.toBeInstanceOf(InvalidAmountError);
      await expect(debit.execute(cmd(amount))).rejects.toBeInstanceOf(InvalidAmountError);
      expect(balance()).toBe(10_000);
    },
  );

  it('rechaza un crédito que haría desbordar el saldo', async () => {
    const { credit, cmd } = setup(Number.MAX_SAFE_INTEGER - 1);

    await expect(credit.execute(cmd(2))).rejects.toBeInstanceOf(InvalidAmountError);
  });

  it('rechaza movimientos en una cuenta cerrada con ACCOUNT_CLOSED', async () => {
    const { credit, debit, cmd, transactions } = setup(10_000, AccountStatus.closed);

    await expect(credit.execute(cmd(100))).rejects.toBeInstanceOf(AccountClosedError);
    await expect(debit.execute(cmd(100))).rejects.toBeInstanceOf(AccountClosedError);
    expect(transactions.rows).toHaveLength(0);
  });

  it('no permite operar la cuenta de otro usuario', async () => {
    const { credit, cmd } = setup();

    await expect(credit.execute({ ...cmd(100), userId: 'intruso' })).rejects.toBeInstanceOf(
      AccountNotFoundError,
    );
  });

  it('con la misma idempotencyKey devuelve el movimiento original sin duplicarlo', async () => {
    const { credit, cmd, balance, transactions } = setup(0);

    const first = await credit.execute(cmd(500, { idempotencyKey: 'abc' }));
    const retry = await credit.execute(cmd(500, { idempotencyKey: 'abc' }));

    expect(retry).toEqual(first);
    expect(transactions.rows).toHaveLength(1);
    expect(balance()).toBe(500);
  });

  it('rechaza reutilizar una idempotencyKey con otros datos', async () => {
    const { credit, debit, cmd } = setup(1_000);
    await credit.execute(cmd(500, { idempotencyKey: 'abc' }));

    await expect(debit.execute(cmd(500, { idempotencyKey: 'abc' }))).rejects.toBeInstanceOf(
      IdempotencyKeyConflictError,
    );
    await expect(credit.execute(cmd(700, { idempotencyKey: 'abc' }))).rejects.toBeInstanceOf(
      IdempotencyKeyConflictError,
    );
  });
});
