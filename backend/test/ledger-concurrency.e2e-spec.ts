import { codeOf, TestApp } from './support/test-app';

describe('Ledger: concurrencia (PostgreSQL real)', () => {
  let t: TestApp;
  let token: string;
  let accountId: string;

  beforeAll(async () => {
    t = await TestApp.start();
  });
  afterAll(() => t.close());

  beforeEach(async () => {
    await t.reset();
    token = await t.registerUser('concurrencia@test.com');
    accountId = await t.createAccount(token);
  });

  const ledgerTotals = async () => {
    const [row] = await t.dataSource.query<Array<{ credits: string; debits: string }>>(
      `SELECT COALESCE(SUM(amount) FILTER (WHERE type = 'credit'), 0) AS credits,
              COALESCE(SUM(amount) FILTER (WHERE type = 'debit'), 0) AS debits
       FROM transactions WHERE account_id = $1`,
      [accountId],
    );
    return { credits: Number(row.credits), debits: Number(row.debits) };
  };

  it('20 débitos simultáneos sobre un saldo que solo alcanza para 10: el saldo nunca queda negativo', async () => {
    await t.post('credit', token, { accountId, amount: 10_000 });

    const results = await Promise.all(
      Array.from({ length: 20 }, () => t.post('debit', token, { accountId, amount: 1_000 })),
    );

    const ok = results.filter((r) => !r.errors);
    const rejected = results.filter((r) => codeOf(r) === 'INSUFFICIENT_FUNDS');
    expect(ok).toHaveLength(10);
    expect(rejected).toHaveLength(10);
    expect(await t.balanceOf(accountId)).toBe(0);

    const { credits, debits } = await ledgerTotals();
    expect(credits - debits).toBe(0);
  });

  it('créditos y débitos mezclados en paralelo: créditos − débitos = saldo y la cadena de balanceAfter cuadra', async () => {
    await t.post('credit', token, { accountId, amount: 5_000 });
    const operations = Array.from({ length: 40 }, (_, i) =>
      i % 3 === 0
        ? t.post('credit', token, { accountId, amount: 700 + i })
        : t.post('debit', token, { accountId, amount: 900 + i }),
    );

    const results = await Promise.all(operations);
    results.forEach((r) =>
      expect(r.errors === undefined || codeOf(r) === 'INSUFFICIENT_FUNDS').toBe(true),
    );

    const balance = await t.balanceOf(accountId);
    const { credits, debits } = await ledgerTotals();
    expect(balance).toBeGreaterThanOrEqual(0);
    expect(credits - debits).toBe(balance);

    // Cada movimiento parte del saldo que dejó el anterior: prueba que se aplicaron en serie.
    const rows = await t.dataSource.query<
      Array<{ type: string; amount: string; balance_after: string }>
    >(
      `SELECT type, amount, balance_after FROM transactions WHERE account_id = $1 ORDER BY created_at, id`,
      [accountId],
    );
    let running = 0;
    for (const row of rows) {
      running += row.type === 'credit' ? Number(row.amount) : -Number(row.amount);
      expect(Number(row.balance_after)).toBe(running);
      expect(running).toBeGreaterThanOrEqual(0);
    }
    expect(running).toBe(balance);
  });

  it('la misma idempotencyKey enviada en paralelo registra un solo movimiento', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        t.post('credit', token, { accountId, amount: 2_500, idempotencyKey: 'retry-1' }),
      ),
    );

    const ids = new Set(results.map((r) => r.data?.creditAccount.id));
    expect(ids.size).toBe(1);
    expect(await t.balanceOf(accountId)).toBe(2_500);
  });
});
