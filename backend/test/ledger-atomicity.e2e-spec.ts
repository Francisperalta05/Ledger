import { CACHE_PORT, CachePort } from '../src/shared/cache/cache.port';
import { CreditAccountUseCase } from '../src/modules/ledger/application/credit-account.use-case';
import { DebitAccountUseCase } from '../src/modules/ledger/application/debit-account.use-case';
import {
  TRANSACTION_RUNNER,
  TransactionRunner,
} from '../src/modules/ledger/application/transaction-runner.port';
import { TestApp } from './support/test-app';

describe('Ledger: atomicidad y defensas en la base de datos (PostgreSQL real)', () => {
  let t: TestApp;
  let token: string;
  let userId: string;
  let accountId: string;

  beforeAll(async () => {
    t = await TestApp.start();
  });
  afterAll(() => t.close());

  beforeEach(async () => {
    await t.reset();
    token = await t.registerUser('atomicidad@test.com');
    accountId = await t.createAccount(token);
    await t.post('credit', token, { accountId, amount: 10_000 });
    const [row] = await t.dataSource.query<Array<{ user_id: string }>>(
      'SELECT user_id FROM accounts WHERE id = $1',
      [accountId],
    );
    userId = row.user_id;
  });

  /** Runner real (PostgreSQL) cuyo guardado del movimiento falla después de actualizar el saldo. */
  const failingRunner = (): TransactionRunner => {
    const real = t.app.get<TransactionRunner>(TRANSACTION_RUNNER);
    return {
      run: (work) =>
        real.run((uow) =>
          work({
            accounts: uow.accounts,
            transactions: Object.assign(
              Object.create(uow.transactions) as typeof uow.transactions,
              {
                append: () => Promise.reject(new Error('Fallo simulado al guardar el movimiento')),
              },
            ),
          }),
        ),
    };
  };

  const transactionCount = async () => {
    const [row] = await t.dataSource.query<Array<{ count: string }>>(
      'SELECT COUNT(*) AS count FROM transactions WHERE account_id = $1',
      [accountId],
    );
    return Number(row.count);
  };

  it.each([
    ['débito', DebitAccountUseCase],
    ['crédito', CreditAccountUseCase],
  ])(
    'si falla el guardado del movimiento de un %s, el saldo no cambia (rollback)',
    async (_, UseCase) => {
      const useCase = new UseCase(failingRunner(), t.app.get<CachePort>(CACHE_PORT));

      await expect(useCase.execute({ userId, accountId, amount: 3_000 })).rejects.toThrow(
        'Fallo simulado al guardar el movimiento',
      );

      expect(await t.balanceOf(accountId)).toBe(10_000);
      expect(await transactionCount()).toBe(1);
    },
  );

  it('la base rechaza un saldo negativo aunque el código fallara (CHECK)', async () => {
    await expect(
      t.dataSource.query('UPDATE accounts SET balance = -1 WHERE id = $1', [accountId]),
    ).rejects.toThrow(/chk_accounts_balance_non_negative/);
  });

  it('la base rechaza editar o borrar movimientos (ledger inmutable)', async () => {
    await expect(
      t.dataSource.query('UPDATE transactions SET amount = 1 WHERE account_id = $1', [accountId]),
    ).rejects.toThrow(/immutable/);
    await expect(
      t.dataSource.query('DELETE FROM transactions WHERE account_id = $1', [accountId]),
    ).rejects.toThrow(/immutable/);
  });
});
