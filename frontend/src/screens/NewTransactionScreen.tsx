import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Spinner, StatusBar, TypeBadge } from '../components/atoms';
import { ErrorState, NavHeader, OfflineBanner } from '../components/molecules';
import { TransactionForm } from '../components/organisms';
import { formatMoney } from '../domain/money';
import { Account, Transaction, TransactionType } from '../domain/types';
import { useAccount } from '../hooks/useAccounts';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useCredit, useDebit } from '../hooks/useTransactions';
import { ScreenProps } from '../navigation/types';
import { colors, radii, tabularNums } from '../theme';

export function NewTransactionScreen({ navigation, route }: ScreenProps<'NewTransaction'>) {
  const { accountId } = route.params;
  const [type, setType] = useState<TransactionType>(route.params.type);
  const [result, setResult] = useState<Transaction | null>(null);
  const { account, loading, error, refetch } = useAccount(accountId);
  const credit = useCredit(accountId);
  const debit = useDebit(accountId);
  const active = type === 'credit' ? credit : debit;
  const { isOnline, lastSyncedAt } = useNetworkStatus();

  if (result && account) {
    return <SuccessView transaction={result} account={account} onDone={navigation.goBack} />;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar />
      <NavHeader title="Nueva transacción" subtitle={account?.name} onBack={navigation.goBack} />
      {!isOnline && <OfflineBanner lastUpdated={lastSyncedAt} />}
      {loading ? (
        <View style={styles.center}>
          <Spinner />
        </View>
      ) : error || !account ? (
        <ErrorState title="No pudimos cargar la cuenta" onRetry={() => void refetch()} />
      ) : (
        <TransactionForm
          account={account}
          type={type}
          onTypeChange={setType}
          loading={active.loading}
          error={active.error}
          onClearError={active.resetError}
          offline={!isOnline}
          onSubmit={async (amount, description) => {
            const transaction = await active.submit(amount, description);
            if (transaction) setResult(transaction);
          }}
        />
      )}
    </SafeAreaView>
  );
}

function SuccessView({
  transaction,
  account,
  onDone,
}: {
  transaction: Transaction;
  account: Account;
  onDone: () => void;
}) {
  const insets = useSafeAreaInsets();
  const isCredit = transaction.type === 'credit';
  const money = (cents: number) => formatMoney(cents, account.currency);
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar />
      <View style={styles.success}>
        <View style={[styles.check, !isCredit && styles.checkDebit]}>
          <Text style={[styles.checkText, !isCredit && styles.debitText]}>✓</Text>
        </View>
        <View style={styles.successTitles}>
          <Text accessibilityRole="header" style={styles.successTitle}>
            {isCredit ? 'Depósito realizado' : 'Retiro realizado'}
          </Text>
          <Text style={[styles.successAmount, !isCredit && styles.debitText]}>
            {isCredit ? '+' : '−'}
            {money(transaction.amount)}
          </Text>
        </View>
        <View style={styles.details}>
          <DetailRow label="Tipo" value={<TypeBadge type={transaction.type} />} />
          <DetailRow label="Cuenta" value={account.name} />
          {transaction.description ? (
            <DetailRow label="Descripción" value={transaction.description} />
          ) : null}
          <DetailRow label="Nuevo saldo" value={money(transaction.balanceAfter)} strong last />
        </View>
      </View>
      <View style={[styles.successFooter, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <Button label="Volver a la cuenta" onPress={onDone} />
      </View>
    </SafeAreaView>
  );
}

function DetailRow({
  label,
  value,
  strong,
  last,
}: {
  label: string;
  value: React.ReactNode;
  strong?: boolean;
  last?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !last && styles.detailDivider]}>
      <Text style={styles.detailLabel}>{label}</Text>
      {typeof value === 'string' ? (
        <Text numberOfLines={1} style={[styles.detailValue, strong && styles.detailStrong]}>
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  success: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingHorizontal: 24,
  },
  check: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.creditSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDebit: { backgroundColor: colors.debitSoft },
  checkText: { fontSize: 34, fontWeight: '700', color: colors.credit },
  debitText: { color: colors.debit },
  successTitles: { alignItems: 'center', gap: 6 },
  successTitle: { fontSize: 20, lineHeight: 26, fontWeight: '600', color: colors.textPrimary },
  successAmount: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '600',
    letterSpacing: -0.5,
    color: colors.credit,
    ...tabularNums,
  },
  details: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  detailDivider: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  detailLabel: { fontSize: 14, color: colors.textSecondary },
  detailValue: { fontSize: 14, fontWeight: '500', color: colors.textPrimary, flexShrink: 1 },
  detailStrong: { fontWeight: '600', ...tabularNums },
  successFooter: { paddingTop: 16, paddingHorizontal: 16 },
});
