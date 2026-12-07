import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DESCRIPTION_MAX_LENGTH } from '../../domain/account';
import { AppError } from '../../domain/errors';
import {
  currencySymbol,
  formatAmountInput,
  formatMoney,
  parseAmountToCents,
} from '../../domain/money';
import { Account, TransactionType } from '../../domain/types';
import { colors, radii, tabularNums } from '../../theme';
import { Button, SegmentedControl, TextField } from '../atoms';

const INSUFFICIENT = 'Saldo insuficiente. El monto supera tu saldo disponible.';

interface Props {
  account: Account;
  type: TransactionType;
  onTypeChange: (type: TransactionType) => void;
  onSubmit: (amountCents: number, description: string) => void;
  loading: boolean;
  error: AppError | null;
  onClearError: () => void;
  offline: boolean;
}

export function TransactionForm({
  account,
  type,
  onTypeChange,
  onSubmit,
  loading,
  error,
  onClearError,
  offline,
}: Props) {
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [amountError, setAmountError] = useState<string | null>(null);

  const cents = parseAmountToCents(amount);
  const insufficient =
    (type === 'debit' && cents !== null && cents > account.balance) ||
    error?.code === 'INSUFFICIENT_FUNDS';
  const fieldError = insufficient
    ? INSUFFICIENT
    : (amountError ?? (error?.code === 'INVALID_AMOUNT' ? error.message : undefined));
  const generalError =
    error && !['INSUFFICIENT_FUNDS', 'INVALID_AMOUNT'].includes(error.code) ? error : null;

  const change = (update: () => void) => {
    update();
    setAmountError(null);
    if (error) onClearError();
  };

  const submit = () => {
    if (cents === null || cents <= 0) {
      setAmountError('Ingresa un monto mayor que cero.');
      return;
    }
    onSubmit(cents, description);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <SegmentedControl
          accessibilityLabel="Tipo de movimiento"
          tone="transaction"
          segments={[
            { label: 'Crédito', value: 'credit' },
            { label: 'Débito', value: 'debit' },
          ]}
          selected={type}
          onChange={(value) => change(() => onTypeChange(value))}
          disabled={loading}
        />
        <TextField
          testID="amount-input"
          label="Monto"
          prefix={currencySymbol(account.currency)}
          size="lg"
          value={amount}
          placeholder="0.00"
          keyboardType="decimal-pad"
          onChangeText={(text) => change(() => setAmount(formatAmountInput(text)))}
          error={fieldError}
          disabled={loading}
        />
        <View style={[styles.balanceBox, insufficient && styles.balanceBoxError]}>
          <Text style={[styles.balanceLabel, insufficient && styles.errorText]}>
            Saldo disponible
          </Text>
          <Text style={[styles.balanceValue, insufficient && styles.errorText]}>
            {formatMoney(account.balance, account.currency)}
          </Text>
        </View>
        <TextField
          testID="description-input"
          label="Descripción (opcional)"
          value={description}
          placeholder="Ej. Transferencia recibida"
          helper={`Máximo ${DESCRIPTION_MAX_LENGTH} caracteres.`}
          maxLength={DESCRIPTION_MAX_LENGTH}
          onChangeText={(text) => change(() => setDescription(text))}
          disabled={loading}
        />
        {generalError ? <Text style={styles.generalError}>{generalError.message}</Text> : null}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        {offline ? (
          <Text style={styles.offlineNote}>Necesitas conexión para confirmar transacciones.</Text>
        ) : null}
        <Button
          label={loading ? 'Procesando…' : 'Confirmar'}
          loading={loading}
          disabled={offline || insufficient}
          onPress={submit}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 16, gap: 20 },
  balanceBox: {
    backgroundColor: colors.background,
    borderRadius: radii.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceBoxError: { backgroundColor: colors.debitSoft },
  balanceLabel: { fontSize: 14, color: colors.textSecondary },
  balanceValue: { fontSize: 15, fontWeight: '600', color: colors.textPrimary, ...tabularNums },
  errorText: { color: colors.debitText },
  generalError: { fontSize: 14, lineHeight: 20, color: colors.debitText },
  footer: {
    paddingTop: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 10,
    backgroundColor: colors.surface,
  },
  offlineNote: { fontSize: 13, lineHeight: 18, color: colors.textSecondary, textAlign: 'center' },
});
