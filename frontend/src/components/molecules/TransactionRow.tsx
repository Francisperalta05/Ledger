import { StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../../domain/money';
import { Currency, Transaction } from '../../domain/types';
import { colors, tabularNums } from '../../theme';

interface Props {
  transaction: Transaction;
  currency: Currency;
  dateLabel: string;
  divider?: boolean;
}

const DEFAULT_DESCRIPTION = { credit: 'Depósito', debit: 'Retiro' } as const;

export function TransactionRow({ transaction, currency, dateLabel, divider }: Props) {
  const credit = transaction.type === 'credit';
  const tone = credit ? colors.credit : colors.debit;
  const description = transaction.description ?? DEFAULT_DESCRIPTION[transaction.type];
  const amount = `${credit ? '+' : '−'}${formatMoney(transaction.amount, currency)}`;

  return (
    <View
      accessibilityLabel={`${description}, ${amount}`}
      style={[styles.row, divider && styles.divider]}
    >
      <View
        style={[styles.icon, { backgroundColor: credit ? colors.creditSoft : colors.debitSoft }]}
      >
        <Text style={[styles.arrow, { color: tone }]}>{credit ? '↓' : '↑'}</Text>
      </View>
      <View style={styles.texts}>
        <Text numberOfLines={1} style={styles.description}>
          {description}
        </Text>
        <Text style={styles.date}>{dateLabel}</Text>
      </View>
      <View style={styles.amounts}>
        <Text style={[styles.amount, { color: tone }]}>{amount}</Text>
        <Text style={styles.balance}>Saldo {formatMoney(transaction.balanceAfter, currency)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 64,
    backgroundColor: colors.surface,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  arrow: { fontSize: 16, fontWeight: '700' },
  texts: { flex: 1, minWidth: 0, gap: 2 },
  description: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.textPrimary },
  date: { fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  amounts: { alignItems: 'flex-end', gap: 2 },
  amount: { fontSize: 15, lineHeight: 20, fontWeight: '600', ...tabularNums },
  balance: { fontSize: 12, lineHeight: 16, color: colors.textTertiary, ...tabularNums },
});
