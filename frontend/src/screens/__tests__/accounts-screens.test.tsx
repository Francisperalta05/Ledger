import { useNetInfo } from '@react-native-community/netinfo';
import { fireEvent, screen, within } from '@testing-library/react-native';
import {
  ACCOUNT,
  ACCOUNT_SUMMARY,
  CREATE_ACCOUNT,
  MY_ACCOUNTS,
  TRANSACTIONS,
} from '../../data/graphql/operations';
import {
  account,
  anyVariables,
  renderWithProviders,
  screenProps,
  summary,
  transaction,
} from '../../test-utils/render';
import { AccountDetailScreen } from '../AccountDetailScreen';
import { AccountsScreen } from '../AccountsScreen';

const myAccounts = (accounts: object[]) => ({
  request: { query: MY_ACCOUNTS },
  result: { data: { myAccounts: accounts } },
});

afterEach(() => {
  jest
    .mocked(useNetInfo)
    .mockReturnValue({ isConnected: true, isInternetReachable: true } as never);
});

describe('AccountsScreen', () => {
  it('muestra skeletons y luego las cuentas con el saludo', async () => {
    await renderWithProviders(<AccountsScreen {...screenProps('Accounts', undefined)} />, {
      mocks: [
        {
          ...myAccounts([
            account(),
            account({ id: 'b', name: 'Ahorros', currency: 'USD', balance: 120_000 }),
          ]),
          delay: 20,
        },
      ],
    });

    expect(screen.getByTestId('accounts-loading')).toBeOnTheScreen();
    expect(await screen.findByText('2 cuentas')).toBeOnTheScreen();
    expect(screen.getByText('Hola, Ana')).toBeOnTheScreen();
    expect(screen.getByText('US$ 1,200.00')).toBeOnTheScreen();
  });

  it('muestra el estado vacío y abre la hoja de nueva cuenta', async () => {
    await renderWithProviders(<AccountsScreen {...screenProps('Accounts', undefined)} />, {
      mocks: [myAccounts([])],
    });

    expect(await screen.findByText('Aún no tienes cuentas')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Nueva cuenta' }));
    expect(screen.getByRole('header', { name: 'Nueva cuenta' })).toBeOnTheScreen();
  });

  it('muestra el error con reintento y recupera los datos', async () => {
    await renderWithProviders(<AccountsScreen {...screenProps('Accounts', undefined)} />, {
      mocks: [
        { request: { query: MY_ACCOUNTS }, error: new Error('Network') },
        myAccounts([account()]),
      ],
    });

    expect(await screen.findByText('No pudimos cargar tus cuentas')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('1 cuenta')).toBeOnTheScreen();
  });

  it('valida y crea una cuenta desde la hoja inferior', async () => {
    await renderWithProviders(<AccountsScreen {...screenProps('Accounts', undefined)} />, {
      mocks: [
        myAccounts([account()]),
        {
          request: { query: CREATE_ACCOUNT, variables: anyVariables },
          result: {
            data: {
              createAccount: account({ id: 'nueva', name: 'Fondo de emergencia', type: 'savings' }),
            },
          },
        },
      ],
    });
    await screen.findByText('1 cuenta');
    await fireEvent.press(screen.getByRole('button', { name: 'Nueva cuenta' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Crear' }));
    expect(screen.getByText('Ingresa un nombre para la cuenta.')).toBeOnTheScreen();
    expect(screen.getByText('Selecciona el tipo de cuenta.')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByTestId('account-name-input'), 'Fondo de emergencia');
    await fireEvent.press(screen.getByRole('radio', { name: 'Ahorros' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Crear' }));

    expect(await screen.findByText('2 cuentas')).toBeOnTheScreen();
    expect(screen.getByText('Fondo de emergencia')).toBeOnTheScreen();
  });

  it('sin conexión muestra el banner y bloquea crear cuentas', async () => {
    jest
      .mocked(useNetInfo)
      .mockReturnValue({ isConnected: false, isInternetReachable: false } as never);
    await renderWithProviders(<AccountsScreen {...screenProps('Accounts', undefined)} />, {
      mocks: [myAccounts([account()])],
    });

    expect(await screen.findByText('Sin conexión, mostrando datos guardados')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Nueva cuenta' })).toBeDisabled();
  });

  it('sin conexión sigue mostrando las cuentas guardadas en caché', async () => {
    jest
      .mocked(useNetInfo)
      .mockReturnValue({ isConnected: false, isInternetReachable: false } as never);
    await renderWithProviders(<AccountsScreen {...screenProps('Accounts', undefined)} />, {
      mocks: [{ request: { query: MY_ACCOUNTS }, error: new Error('Network request failed') }],
      prepare: (client) =>
        client.writeQuery({ query: MY_ACCOUNTS, data: { myAccounts: [account()] } }),
    });

    expect(await screen.findByText('Sin conexión, mostrando datos guardados')).toBeOnTheScreen();
    expect(screen.getByText('Cuenta de nómina')).toBeOnTheScreen();
    expect(screen.queryByText('No pudimos cargar tus cuentas')).toBeNull();
  });

  it('navega al detalle al tocar una cuenta', async () => {
    const props = screenProps('Accounts', undefined);
    await renderWithProviders(<AccountsScreen {...props} />, { mocks: [myAccounts([account()])] });

    await fireEvent.press(await screen.findByRole('button', { name: /Cuenta de nómina/ }));

    expect(props.navigation.navigate).toHaveBeenCalledWith('AccountDetail', {
      accountId: account().id,
      name: 'Cuenta de nómina',
    });
  });
});

describe('AccountDetailScreen', () => {
  const id = account().id;
  const mocks = (balance: number, items: object[]) => [
    {
      request: { query: ACCOUNT, variables: { id } },
      result: { data: { account: account({ balance }) } },
      delay: 20,
    },
    {
      request: { query: ACCOUNT_SUMMARY, variables: { accountId: id } },
      result: { data: { accountSummary: summary({ balance }) } },
    },
    {
      request: { query: TRANSACTIONS, variables: anyVariables },
      result: {
        data: {
          transactions: {
            __typename: 'TransactionPage',
            total: items.length,
            hasNextPage: false,
            items,
          },
        },
      },
    },
  ];

  it('muestra skeleton y luego saldo, resumen y movimientos recientes', async () => {
    const props = screenProps('AccountDetail', { accountId: id, name: 'Cuenta de nómina' });
    await renderWithProviders(<AccountDetailScreen {...props} />, {
      mocks: mocks(4_825_000, [transaction({ description: 'Pago de servicios', type: 'debit' })]),
    });

    expect(screen.getByTestId('account-detail-loading')).toBeOnTheScreen();
    expect(await screen.findByText('Pago de servicios')).toBeOnTheScreen();
    expect(screen.getAllByText('RD$ 48,250.00').length).toBeGreaterThan(0);
    expect(screen.getByText('RD$ 95,000.00')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Retirar' }));
    expect(props.navigation.navigate).toHaveBeenCalledWith('NewTransaction', {
      accountId: id,
      type: 'debit',
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Ver todos los movimientos' }));
    expect(props.navigation.navigate).toHaveBeenCalledWith('Transactions', {
      accountId: id,
      name: 'Cuenta de nómina',
    });
  });

  it('sin movimientos muestra el estado vacío y deshabilita "Retirar"', async () => {
    await renderWithProviders(
      <AccountDetailScreen
        {...screenProps('AccountDetail', { accountId: id, name: 'Cuenta de nómina' })}
      />,
      { mocks: mocks(0, []) },
    );

    expect(await screen.findByText('Aún no hay movimientos')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Retirar' })).toBeDisabled();
  });

  it('muestra el error de carga con reintento', async () => {
    await renderWithProviders(
      <AccountDetailScreen
        {...screenProps('AccountDetail', { accountId: id, name: 'Cuenta de nómina' })}
      />,
      { mocks: [{ request: { query: ACCOUNT, variables: { id } }, error: new Error('Network') }] },
    );

    const error = await screen.findByText('No pudimos cargar la cuenta');
    expect(error).toBeOnTheScreen();
    expect(
      within(screen.getByRole('button', { name: 'Reintentar' })).getByText('Reintentar'),
    ).toBeOnTheScreen();
  });
});
