import { MockLink } from '@apollo/client/testing';
import { useNetInfo } from '@react-native-community/netinfo';
import { fireEvent, screen } from '@testing-library/react-native';
import {
  ACCOUNT,
  CREDIT_ACCOUNT,
  DEBIT_ACCOUNT,
  TRANSACTIONS,
} from '../../data/graphql/operations';
import {
  account,
  anyVariables,
  graphqlError,
  renderWithProviders,
  screenProps,
  transaction,
} from '../../test-utils/render';
import { NewTransactionScreen } from '../NewTransactionScreen';
import { TransactionsScreen } from '../TransactionsScreen';

const id = account().id;
const accountMock = {
  request: { query: ACCOUNT, variables: { id } },
  result: { data: { account: account() } },
  maxUsageCount: 5,
};

afterEach(() => {
  jest
    .mocked(useNetInfo)
    .mockReturnValue({ isConnected: true, isInternetReachable: true } as never);
});

describe('NewTransactionScreen', () => {
  const render = (type: 'credit' | 'debit', extra: MockLink.MockedResponse[] = []) =>
    renderWithProviders(
      <NewTransactionScreen {...screenProps('NewTransaction', { accountId: id, type })} />,
      { mocks: [accountMock, ...extra] },
    );

  it('registra un depósito y muestra la pantalla de éxito', async () => {
    await render('credit', [
      {
        request: { query: CREDIT_ACCOUNT, variables: anyVariables },
        result: {
          data: {
            creditAccount: transaction({ amount: 500_000, balanceAfter: 5_325_000 }),
          },
        },
        delay: 300,
      },
    ]);

    await fireEvent.changeText(await screen.findByTestId('amount-input'), '5000');
    await fireEvent.changeText(screen.getByTestId('description-input'), 'Transferencia recibida');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByRole('button', { name: 'Procesando…' })).toBeDisabled();
    expect(await screen.findByText('Depósito realizado')).toBeOnTheScreen();
    expect(screen.getByText('+RD$ 5,000.00')).toBeOnTheScreen();
    expect(screen.getByText('RD$ 53,250.00')).toBeOnTheScreen();
  });

  it('avisa "Saldo insuficiente" antes de enviar si el débito supera el saldo', async () => {
    await render('debit');

    await fireEvent.changeText(await screen.findByTestId('amount-input'), '50000');

    expect(
      screen.getByText('Saldo insuficiente. El monto supera tu saldo disponible.'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
  });

  it('muestra INSUFFICIENT_FUNDS del servidor (el saldo cambió en otro dispositivo)', async () => {
    await render('debit', [
      {
        request: { query: DEBIT_ACCOUNT, variables: anyVariables },
        result: graphqlError('INSUFFICIENT_FUNDS'),
      },
    ]);

    await fireEvent.changeText(await screen.findByTestId('amount-input'), '100');
    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(
      await screen.findByText('Saldo insuficiente. El monto supera tu saldo disponible.'),
    ).toBeOnTheScreen();
  });

  it('valida el monto vacío', async () => {
    await render('credit');

    await fireEvent.press(await screen.findByRole('button', { name: 'Confirmar' }));

    expect(screen.getByText('Ingresa un monto mayor que cero.')).toBeOnTheScreen();
  });

  it('sin conexión usa la cuenta en caché y bloquea la confirmación', async () => {
    jest
      .mocked(useNetInfo)
      .mockReturnValue({ isConnected: false, isInternetReachable: false } as never);
    await renderWithProviders(
      <NewTransactionScreen {...screenProps('NewTransaction', { accountId: id, type: 'debit' })} />,
      {
        prepare: (client) =>
          client.writeQuery({ query: ACCOUNT, variables: { id }, data: { account: account() } }),
      },
    );

    expect(
      await screen.findByText('Necesitas conexión para confirmar transacciones.'),
    ).toBeOnTheScreen();
    expect(screen.getByText('Sin conexión, mostrando datos guardados')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
  });
});

describe('TransactionsScreen', () => {
  const page = (items: object[], matcher: (v: { filter?: { type?: string } }) => boolean) => ({
    request: { query: TRANSACTIONS, variables: matcher },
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
  });

  it('lista movimientos y muestra "sin resultados" al filtrar, con opción de limpiar', async () => {
    await renderWithProviders(
      <TransactionsScreen
        {...screenProps('Transactions', { accountId: id, name: 'Cuenta de nómina' })}
      />,
      {
        mocks: [
          accountMock,
          page([transaction({ description: 'Depósito de nómina' })], (v) => !v.filter?.type),
          page([], (v) => v.filter?.type === 'debit'),
          page([transaction({ description: 'Depósito de nómina' })], (v) => !v.filter?.type),
        ],
      },
    );

    expect(await screen.findByText('Depósito de nómina')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Débitos' }));
    expect(await screen.findByText('Sin movimientos con estos filtros')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(await screen.findByText('Depósito de nómina')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Todos' })).toBeSelected();
  });

  it('muestra el error con reintento', async () => {
    await renderWithProviders(
      <TransactionsScreen
        {...screenProps('Transactions', { accountId: id, name: 'Cuenta de nómina' })}
      />,
      {
        mocks: [
          accountMock,
          {
            request: { query: TRANSACTIONS, variables: anyVariables },
            error: new Error('Network'),
          },
        ],
      },
    );

    expect(await screen.findByText('No pudimos cargar los movimientos')).toBeOnTheScreen();
  });
});
