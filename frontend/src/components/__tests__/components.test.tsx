import { fireEvent, render, screen } from '@testing-library/react-native';
import { account, summary, transaction } from '../../test-utils/render';
import { colors } from '../../theme';
import { Button, Chip, DateField, SegmentedControl, TextField } from '../atoms';
import { AccountCard, ErrorState, OfflineBanner, TransactionRow, EmptyState } from '../molecules';
import { SummaryCard, TransactionList } from '../organisms';

const flatStyle = (style: unknown) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('Button', () => {
  it('llama a onPress en su variante primaria', async () => {
    const onPress = jest.fn();
    await render(<Button label="Confirmar" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['disabled', { disabled: true }],
    ['loading', { loading: true }],
  ])('no responde en estado %s', async (_state, props) => {
    const onPress = jest.fn();
    await render(<Button label="Confirmar" onPress={onPress} {...props} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled();
  });

  it('se marca como ocupado mientras carga', async () => {
    await render(<Button label="Procesando…" loading />);
    expect(screen.getByRole('button', { name: 'Procesando…', busy: true })).toBeOnTheScreen();
  });
});

describe('TextField', () => {
  it('muestra el error en lugar del texto de ayuda', async () => {
    await render(
      <TextField
        label="Correo electrónico"
        value=""
        helper="Ayuda"
        error="Ingresa un correo válido."
      />,
    );
    expect(screen.getByText('Ingresa un correo válido.')).toBeOnTheScreen();
    expect(screen.queryByText('Ayuda')).toBeNull();
  });

  it('propaga el texto escrito', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Monto" value="" onChangeText={onChangeText} testID="amount" />);

    await fireEvent.changeText(screen.getByTestId('amount'), '5000');

    expect(onChangeText).toHaveBeenCalledWith('5000');
  });
});

describe('Chip y SegmentedControl', () => {
  it('marca el chip activo', async () => {
    await render(<Chip label="Todos" active />);
    expect(screen.getByRole('button', { name: 'Todos' })).toBeSelected();
  });

  it('cambia de segmento', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        tone="transaction"
        segments={[
          { label: 'Crédito', value: 'credit' },
          { label: 'Débito', value: 'debit' },
        ]}
        selected="credit"
        onChange={onChange}
      />,
    );

    await fireEvent.press(screen.getByRole('radio', { name: 'Débito' }));

    expect(onChange).toHaveBeenCalledWith('debit');
    expect(screen.getByRole('radio', { name: 'Crédito' })).toBeSelected();
  });
});

describe('AccountCard', () => {
  it('muestra nombre, tipo, número enmascarado, moneda y saldo formateado', async () => {
    const onPress = jest.fn();
    await render(<AccountCard account={account()} onPress={onPress} />);

    expect(screen.getByText('Cuenta de nómina')).toBeOnTheScreen();
    expect(screen.getByText('Corriente · •••• 4821')).toBeOnTheScreen();
    expect(screen.getByText('DOP')).toBeOnTheScreen();
    expect(screen.getByText('RD$ 48,250.00')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('TransactionRow', () => {
  it.each([
    ['credit', '+RD$ 5,000.00', colors.credit],
    ['debit', '−RD$ 5,000.00', colors.debit],
  ] as const)('pinta un %s con signo y color', async (type, text, color) => {
    await render(
      <TransactionRow transaction={transaction({ type })} currency="DOP" dateLabel="Hoy · 08:15" />,
    );
    expect(flatStyle(screen.getByText(text).props.style).color).toBe(color);
    expect(screen.getByText('Saldo RD$ 48,250.00')).toBeOnTheScreen();
  });
});

describe('SummaryCard', () => {
  it('muestra balance, créditos y débitos', async () => {
    await render(<SummaryCard summary={summary()} />);
    expect(screen.getByText('RD$ 48,250.00')).toBeOnTheScreen();
    expect(screen.getByText('RD$ 95,000.00')).toBeOnTheScreen();
    expect(screen.getByText('RD$ 46,750.00')).toBeOnTheScreen();
  });
});

describe('estados', () => {
  it('ErrorState permite reintentar', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState title="No pudimos cargar tus cuentas" onRetry={onRetry} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));

    expect(onRetry).toHaveBeenCalled();
  });

  it('OfflineBanner informa la última actualización', async () => {
    await render(<OfflineBanner lastUpdated={new Date()} />);
    expect(screen.getByText('Sin conexión, mostrando datos guardados')).toBeOnTheScreen();
    expect(screen.getByText(/Última actualización: hoy/)).toBeOnTheScreen();
  });
});

describe('TransactionList', () => {
  const base = {
    currency: 'DOP' as const,
    loading: false,
    loadingMore: false,
    error: null,
    hasNextPage: false,
    onLoadMore: jest.fn(),
    onRetry: jest.fn(),
    emptyState: <EmptyState icon="∅" title="Sin movimientos con estos filtros" description="..." />,
  };

  it('agrupa por día y ofrece "Cargar más"', async () => {
    const onLoadMore = jest.fn();
    const yesterday = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    await render(
      <TransactionList
        {...base}
        hasNextPage
        onLoadMore={onLoadMore}
        transactions={[transaction({ id: 'a' }), transaction({ id: 'b', createdAt: yesterday })]}
      />,
    );

    expect(screen.getByText('Hoy')).toBeOnTheScreen();
    expect(screen.getByText('Ayer')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Cargar más' }));
    expect(onLoadMore).toHaveBeenCalled();
  });

  it('muestra skeleton al cargar y el estado vacío sin resultados', async () => {
    const { rerender } = await render(<TransactionList {...base} loading />);
    expect(screen.getByText('Cargando movimientos…')).toBeOnTheScreen();

    await rerender(<TransactionList {...base} transactions={[]} />);
    expect(screen.getByText('Sin movimientos con estos filtros')).toBeOnTheScreen();
  });
});

describe('DateField', () => {
  it('en iOS "Listo" confirma la fecha mostrada aunque no se toque un día', async () => {
    const onChange = jest.fn();
    await render(<DateField label="Desde" onChange={onChange} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Desde: sin fecha' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));

    expect(onChange).toHaveBeenCalledWith(expect.any(Date));
  });
});
