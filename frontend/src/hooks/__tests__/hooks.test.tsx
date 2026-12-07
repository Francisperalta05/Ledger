import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ReactNode } from 'react';
import { sessionStorage } from '../../data/session-storage';
import {
  ACCOUNT,
  CREATE_ACCOUNT,
  DEBIT_ACCOUNT,
  LOGIN,
  MY_ACCOUNTS,
  TRANSACTIONS,
} from '../../data/graphql/operations';
import {
  account,
  anyVariables,
  graphqlError,
  mockClient,
  Providers,
  SESSION,
  transaction,
} from '../../test-utils/render';
import { useCreateAccount, useAccounts } from '../useAccounts';
import { useLogin } from '../useAuth';
import { useSession } from '../useSession';
import { useDebit, useTransactions } from '../useTransactions';
import { MockLink } from '@apollo/client/testing';

function setup(mocks: MockLink.MockedResponse[]) {
  const client = mockClient(mocks);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Providers client={client}>{children}</Providers>
  );
  return { client, wrapper };
}

beforeEach(() => sessionStorage.clear());

describe('useLogin', () => {
  const loginMock = (result: object) => ({
    request: { query: LOGIN, variables: anyVariables },
    result,
  });

  it('inicia sesión y guarda el token en el almacenamiento seguro', async () => {
    const { wrapper } = setup([
      loginMock({
        data: {
          login: {
            accessToken: 'jwt',
            user: { __typename: 'User', id: 'u1', email: 'ana@correo.com' },
          },
        },
      }),
    ]);
    const { result } = await renderHook(() => ({ login: useLogin(), session: useSession() }), {
      wrapper,
    });

    let ok = false;
    await act(async () => {
      ok = await result.current.login.login({ email: ' ana@correo.com ', password: 'secret123' });
    });

    expect(ok).toBe(true);
    expect(result.current.session.status).toBe('signedIn');
    expect(await sessionStorage.load()).toEqual({ token: 'jwt', email: 'ana@correo.com' });
  });

  it('muestra "Correo o contraseña incorrectos" ante UNAUTHENTICATED', async () => {
    const { wrapper } = setup([loginMock(graphqlError('UNAUTHENTICATED'))]);
    const { result } = await renderHook(() => useLogin(), { wrapper });

    await act(async () => {
      await result.current.login({ email: 'ana@correo.com', password: 'mala' });
    });

    expect(result.current.error).toEqual({
      code: 'UNAUTHENTICATED',
      message: 'Correo o contraseña incorrectos. Inténtalo de nuevo.',
    });
  });
});

describe('useAccounts y useCreateAccount', () => {
  it('lista las cuentas y agrega la nueva a la caché', async () => {
    await sessionStorage.save(SESSION);
    const created = account({ id: 'nueva', name: 'Ahorros', type: 'savings' });
    const { wrapper } = setup([
      { request: { query: MY_ACCOUNTS }, result: { data: { myAccounts: [account()] } } },
      {
        request: { query: CREATE_ACCOUNT, variables: anyVariables },
        result: { data: { createAccount: created } },
      },
    ]);
    const { result } = await renderHook(
      () => ({ list: useAccounts(), create: useCreateAccount() }),
      {
        wrapper,
      },
    );

    await waitFor(() => expect(result.current.list.accounts).toHaveLength(1));
    await act(async () => {
      await result.current.create.createAccount({
        name: ' Ahorros ',
        type: 'savings',
        currency: 'DOP',
      });
    });

    expect(result.current.list.accounts?.map((a) => a.name)).toEqual([
      'Cuenta de nómina',
      'Ahorros',
    ]);
  });

  it('expone el error cuando no hay datos que mostrar', async () => {
    const { wrapper } = setup([{ request: { query: MY_ACCOUNTS }, error: new Error('offline') }]);
    const { result } = await renderHook(() => useAccounts(), { wrapper });

    await waitFor(() => expect(result.current.error?.code).toBe('NETWORK_ERROR'));
    expect(result.current.loading).toBe(false);
  });
});

describe('useTransactions', () => {
  it('pagina con "Cargar más"', async () => {
    const accountId = account().id;
    const page = (offset: number, ids: string[], hasNextPage: boolean) => ({
      request: {
        query: TRANSACTIONS,
        variables: (v: { page?: { offset?: number } }) => v.page?.offset === offset,
      },
      result: {
        data: {
          transactions: {
            __typename: 'TransactionPage',
            total: 3,
            hasNextPage,
            items: ids.map((id) => transaction({ id })),
          },
        },
      },
    });
    const { wrapper } = setup([page(0, ['t1', 't2'], true), page(2, ['t3'], false)]);
    const { result } = await renderHook(() => useTransactions(accountId, {}, 2), { wrapper });

    await waitFor(() => expect(result.current.transactions).toHaveLength(2));
    expect(result.current.hasNextPage).toBe(true);

    await act(async () => result.current.loadMore());

    await waitFor(() => expect(result.current.transactions).toHaveLength(3));
    expect(result.current.hasNextPage).toBe(false);
  });
});

describe('useDebit', () => {
  const accountId = account().id;

  it('traduce INSUFFICIENT_FUNDS al mensaje del diseño', async () => {
    const { wrapper } = setup([
      {
        request: { query: DEBIT_ACCOUNT, variables: anyVariables },
        result: graphqlError('INSUFFICIENT_FUNDS'),
      },
    ]);
    const { result } = await renderHook(() => useDebit(accountId), { wrapper });

    let tx: unknown;
    await act(async () => {
      tx = await result.current.submit(5_000_000);
    });

    expect(tx).toBeNull();
    expect(result.current.error).toEqual({
      code: 'INSUFFICIENT_FUNDS',
      message: 'Saldo insuficiente. El monto supera tu saldo disponible.',
    });
  });

  it('envía la clave de idempotencia y actualiza el saldo en caché', async () => {
    const sentInputs: { idempotencyKey?: string }[] = [];
    const debit = transaction({ id: 'd1', type: 'debit', amount: 1_000, balanceAfter: 4_824_000 });
    const { wrapper, client } = setup([
      {
        request: {
          query: DEBIT_ACCOUNT,
          variables: (v: { input: { idempotencyKey?: string } }) => {
            sentInputs.push(v.input);
            return true;
          },
        },
        result: { data: { debitAccount: debit } },
      },
    ]);
    client.writeQuery({
      query: ACCOUNT,
      variables: { id: accountId },
      data: { account: account() },
    });
    const { result } = await renderHook(() => useDebit(accountId), { wrapper });

    await act(async () => {
      await result.current.submit(1_000, ' Café ');
    });

    expect(sentInputs[0]).toMatchObject({ amount: 1_000, description: 'Café' });
    expect(sentInputs[0].idempotencyKey).toEqual(expect.any(String));
    expect(
      client.readQuery({ query: ACCOUNT, variables: { id: accountId } })?.account.balance,
    ).toBe(4_824_000);
  });
});
