import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Skeleton, StatusBar } from '../components/atoms';
import {
  BalanceCard,
  EmptyState,
  ErrorState,
  NavHeader,
  OfflineBanner,
  TransactionRow,
} from '../components/molecules';
import { SummaryCard, SummaryCardSkeleton, TransactionRowsSkeleton } from '../components/organisms';
import { formatRelativeDateTime } from '../domain/dates';
import { useAccount, useAccountSummary } from '../hooks/useAccounts';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { RECENT_SIZE, useTransactions } from '../hooks/useTransactions';
import { ScreenProps } from '../navigation/types';
import { colors, radii } from '../theme';

export function AccountDetailScreen({ navigation, route }: ScreenProps<'AccountDetail'>) {
  const { accountId, name } = route.params;
  const { account, loading, error, refetch } = useAccount(accountId);
  const { summary, refetch: refetchSummary } = useAccountSummary(accountId);
  const recent = useTransactions(accountId, {}, RECENT_SIZE);
  const { isOnline, lastSyncedAt } = useNetworkStatus();

  const retry = () => {
    void refetch();
    void refetchSummary();
    void recent.refetch();
  };

  const goToForm = (type: 'credit' | 'debit') =>
    navigation.navigate('NewTransaction', { accountId, type });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar />
      <NavHeader title={account?.name ?? name} onBack={navigation.goBack} />
      {!isOnline && <OfflineBanner lastUpdated={lastSyncedAt} />}
      {loading ? (
        <DetailSkeleton />
      ) : error || !account ? (
        <ErrorState title="No pudimos cargar la cuenta" onRetry={retry} />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <BalanceCard account={account} />
          <View style={styles.actions}>
            <View style={styles.action}>
              <Button label="Depositar" onPress={() => goToForm('credit')} />
            </View>
            <View style={styles.action}>
              <Button
                label="Retirar"
                variant="secondary"
                disabled={account.balance === 0}
                onPress={() => goToForm('debit')}
              />
            </View>
          </View>
          {summary ? <SummaryCard summary={summary} /> : <SummaryCardSkeleton />}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Movimientos recientes</Text>
            {recent.loading ? (
              <TransactionRowsSkeleton />
            ) : recent.transactions?.length ? (
              <View style={styles.card}>
                {recent.transactions.map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    currency={account.currency}
                    dateLabel={formatRelativeDateTime(new Date(transaction.createdAt))}
                    divider
                  />
                ))}
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('Transactions', { accountId, name: account.name })
                  }
                  style={styles.seeAll}
                >
                  <Text style={styles.seeAllText}>Ver todos los movimientos</Text>
                </Pressable>
              </View>
            ) : recent.error ? (
              <ErrorState
                title="No pudimos cargar los movimientos"
                onRetry={() => void recent.refetch()}
              />
            ) : (
              <EmptyState
                variant="card"
                icon="↓"
                title="Aún no hay movimientos"
                description="Haz tu primer depósito para empezar a usar esta cuenta."
              />
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function DetailSkeleton() {
  return (
    <View style={styles.content} testID="account-detail-loading">
      <Skeleton
        width="100%"
        height={128}
        radius={radii.lg}
        style={{ backgroundColor: colors.border }}
      />
      <View style={styles.actions}>
        <Skeleton width="48%" height={48} radius={radii.md} />
        <Skeleton width="48%" height={48} radius={radii.md} />
      </View>
      <SummaryCardSkeleton />
      <View style={styles.section}>
        <Skeleton width={180} height={14} style={{ marginVertical: 4 }} />
        <TransactionRowsSkeleton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 4, paddingHorizontal: 16, paddingBottom: 32, gap: 16 },
  actions: { flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  action: { flex: 1, minWidth: 0 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.textPrimary },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  seeAll: { height: 44, alignItems: 'center', justifyContent: 'center' },
  seeAllText: { fontSize: 15, fontWeight: '600', color: colors.primary },
});
