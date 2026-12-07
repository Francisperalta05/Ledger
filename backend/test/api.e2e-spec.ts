import request from 'supertest';
import { codeOf, TestApp } from './support/test-app';

const ACCOUNT = `query($id: ID!) { account(id: $id) { id name balance status } }`;
const TRANSACTIONS = `query($accountId: ID!, $filter: TransactionFilterInput, $page: PageInput) {
  transactions(accountId: $accountId, filter: $filter, page: $page) {
    total hasNextPage items { type amount balanceAfter description }
  }
}`;
const SUMMARY = `query($accountId: ID!) { accountSummary(accountId: $accountId) { balance totalCredits totalDebits currency } }`;

describe('API GraphQL (PostgreSQL y Redis reales)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await TestApp.start();
  });
  afterAll(() => t.close());
  beforeEach(() => t.reset());

  describe('autenticación', () => {
    const LOGIN = `mutation($input: LoginInput!) { login(input: $input) { accessToken user { email } } }`;

    it('registra, inicia sesión y rechaza correos duplicados o inválidos', async () => {
      const token = await t.registerUser('Ana@Test.com');
      expect(token).toEqual(expect.any(String));

      const login = await t.gql(LOGIN, { input: { email: 'ana@test.com', password: 'secret123' } });
      expect(login.data?.login.user.email).toBe('ana@test.com');

      const duplicate = await t.gql(
        `mutation { register(input: { email: "ana@test.com", password: "secret123" }) { accessToken } }`,
      );
      expect(codeOf(duplicate)).toBe('VALIDATION_ERROR');

      const invalid = await t.gql(
        `mutation { register(input: { email: "no-es-correo", password: "123" }) { accessToken } }`,
      );
      expect(codeOf(invalid)).toBe('VALIDATION_ERROR');
    });

    it('rechaza credenciales incorrectas y limita los intentos por IP', async () => {
      await t.registerUser('ana@test.com');
      const bad = { input: { email: 'ana@test.com', password: 'incorrecta' } };

      for (let i = 0; i < 5; i++) expect(codeOf(await t.gql(LOGIN, bad))).toBe('UNAUTHENTICATED');

      const blocked = await t.gql(LOGIN, {
        input: { email: 'ana@test.com', password: 'secret123' },
      });
      expect(codeOf(blocked)).toBe('TOO_MANY_REQUESTS');
    });

    it('exige un JWT válido en todo excepto register y login', async () => {
      expect(codeOf(await t.gql(`{ myAccounts { id } }`))).toBe('UNAUTHENTICATED');
      expect(codeOf(await t.gql(`{ myAccounts { id } }`, {}, 'token-invalido'))).toBe(
        'UNAUTHENTICATED',
      );
    });
  });

  describe('cuentas y movimientos', () => {
    let token: string;
    let accountId: string;

    beforeEach(async () => {
      token = await t.registerUser('ana@test.com');
      accountId = await t.createAccount(token, 'Cuenta de nómina');
    });

    it('crea y lista cuentas del usuario con saldo inicial cero', async () => {
      await t.createAccount(token, 'Ahorros');

      const res = await t.gql(`{ myAccounts { name type currency balance status } }`, {}, token);

      expect(res.data?.myAccounts).toEqual([
        {
          name: 'Cuenta de nómina',
          type: 'checking',
          currency: 'DOP',
          balance: 0,
          status: 'active',
        },
        { name: 'Ahorros', type: 'checking', currency: 'DOP', balance: 0, status: 'active' },
      ]);
    });

    it('acredita, debita y rechaza débitos mayores al saldo con INSUFFICIENT_FUNDS', async () => {
      await t.post('credit', token, { accountId, amount: 1_250_000, description: 'Nómina' });
      const debit = await t.post('debit', token, { accountId, amount: 250_000 });
      expect(debit.data?.debitAccount.balanceAfter).toBe(1_000_000);

      const tooMuch = await t.post('debit', token, { accountId, amount: 1_000_001 });
      expect(codeOf(tooMuch)).toBe('INSUFFICIENT_FUNDS');

      const exact = await t.post('debit', token, { accountId, amount: 1_000_000 });
      expect(exact.data?.debitAccount.balanceAfter).toBe(0);
    });

    it.each([0, -500, 10.5])('rechaza el monto %p con INVALID_AMOUNT', async (amount) => {
      expect(codeOf(await t.post('credit', token, { accountId, amount }))).toBe('INVALID_AMOUNT');
    });

    it('rechaza un monto que no es número con VALIDATION_ERROR', async () => {
      const res = await t.gql(
        `mutation($input: TransactionInput!) { creditAccount(input: $input) { id } }`,
        { input: { accountId, amount: 'mil' } },
        token,
      );
      expect(codeOf(res)).toBe('VALIDATION_ERROR');
    });

    it('rechaza movimientos en una cuenta cerrada con ACCOUNT_CLOSED', async () => {
      await t.dataSource.query(`UPDATE accounts SET status = 'closed' WHERE id = $1`, [accountId]);

      expect(codeOf(await t.post('credit', token, { accountId, amount: 100 }))).toBe(
        'ACCOUNT_CLOSED',
      );
    });

    it('lista movimientos con filtros por tipo y fecha, y paginación', async () => {
      for (const amount of [1_000, 2_000, 3_000])
        await t.post('credit', token, { accountId, amount });
      await t.post('debit', token, { accountId, amount: 500 });

      const page1 = await t.gql(TRANSACTIONS, { accountId, page: { limit: 3 } }, token);
      expect(page1.data?.transactions).toMatchObject({ total: 4, hasNextPage: true });
      expect(page1.data?.transactions.items.map((i: { amount: number }) => i.amount)).toEqual([
        500, 3_000, 2_000,
      ]);

      const page2 = await t.gql(TRANSACTIONS, { accountId, page: { limit: 3, offset: 3 } }, token);
      expect(page2.data?.transactions).toMatchObject({ total: 4, hasNextPage: false });
      expect(page2.data?.transactions.items).toHaveLength(1);

      const credits = await t.gql(TRANSACTIONS, { accountId, filter: { type: 'credit' } }, token);
      expect(credits.data?.transactions.total).toBe(3);

      const now = Date.now();
      const inRange = await t.gql(
        TRANSACTIONS,
        {
          accountId,
          filter: {
            from: new Date(now - 60_000).toISOString(),
            to: new Date(now + 60_000).toISOString(),
          },
        },
        token,
      );
      expect(inRange.data?.transactions.total).toBe(4);

      const future = await t.gql(
        TRANSACTIONS,
        { accountId, filter: { from: new Date(now + 60_000).toISOString() } },
        token,
      );
      expect(future.data?.transactions).toMatchObject({ total: 0, hasNextPage: false, items: [] });
    });

    it('valida la paginación y el rango de fechas', async () => {
      const tooBig = await t.gql(TRANSACTIONS, { accountId, page: { limit: 101 } }, token);
      expect(codeOf(tooBig)).toBe('VALIDATION_ERROR');

      const badRange = await t.gql(
        TRANSACTIONS,
        { accountId, filter: { from: '2026-12-05T00:00:00Z', to: '2026-12-01T00:00:00Z' } },
        token,
      );
      expect(codeOf(badRange)).toBe('VALIDATION_ERROR');
    });

    it('resume la cuenta y la caché refleja cada nuevo movimiento', async () => {
      await t.post('credit', token, { accountId, amount: 10_000 });
      const before = await t.gql(SUMMARY, { accountId }, token);
      const accountBefore = await t.gql(ACCOUNT, { id: accountId }, token);

      await t.post('debit', token, { accountId, amount: 3_000 });

      const after = await t.gql(SUMMARY, { accountId }, token);
      const accountAfter = await t.gql(ACCOUNT, { id: accountId }, token);
      expect(before.data?.accountSummary.balance).toBe(10_000);
      expect(accountBefore.data?.account.balance).toBe(10_000);
      expect(after.data?.accountSummary).toEqual({
        balance: 7_000,
        totalCredits: 10_000,
        totalDebits: 3_000,
        currency: 'DOP',
      });
      expect(accountAfter.data?.account.balance).toBe(7_000);
    });

    it('devuelve el historial de saldo', async () => {
      await t.post('credit', token, { accountId, amount: 10_000 });
      await t.post('debit', token, { accountId, amount: 4_000 });

      const res = await t.gql(
        `query($accountId: ID!) { balanceHistory(accountId: $accountId) { at balance } }`,
        { accountId },
        token,
      );
      expect(res.data?.balanceHistory.map((p: { balance: number }) => p.balance)).toEqual([
        10_000, 6_000,
      ]);
    });

    it('con la misma idempotencyKey no duplica el movimiento', async () => {
      const first = await t.post('credit', token, {
        accountId,
        amount: 5_000,
        idempotencyKey: 'k1',
      });
      const retry = await t.post('credit', token, {
        accountId,
        amount: 5_000,
        idempotencyKey: 'k1',
      });

      expect(retry.data?.creditAccount.id).toBe(first.data?.creditAccount.id);
      expect(await t.balanceOf(accountId)).toBe(5_000);

      // La clave es única por cuenta: otra cuenta puede usar la misma.
      const other = await t.createAccount(token, 'Otra');
      await t.post('credit', token, { accountId: other, amount: 5_000, idempotencyKey: 'k1' });
      expect(await t.balanceOf(other)).toBe(5_000);
    });

    it('aísla los datos entre usuarios', async () => {
      await t.post('credit', token, { accountId, amount: 10_000 });
      const intruder = await t.registerUser('intruso@test.com');

      expect((await t.gql(`{ myAccounts { id } }`, {}, intruder)).data?.myAccounts).toEqual([]);
      expect(codeOf(await t.gql(ACCOUNT, { id: accountId }, intruder))).toBe('ACCOUNT_NOT_FOUND');
      expect(codeOf(await t.gql(TRANSACTIONS, { accountId }, intruder))).toBe('ACCOUNT_NOT_FOUND');
      expect(codeOf(await t.gql(SUMMARY, { accountId }, intruder))).toBe('ACCOUNT_NOT_FOUND');
      expect(codeOf(await t.post('debit', intruder, { accountId, amount: 1 }))).toBe(
        'ACCOUNT_NOT_FOUND',
      );
      expect(await t.balanceOf(accountId)).toBe(10_000);
    });
  });

  it('GET /health responde ok cuando PostgreSQL y Redis están arriba', async () => {
    const res = await request(t.app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok', database: 'up', redis: 'up' });
  });
});
