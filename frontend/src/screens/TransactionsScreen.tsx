import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, StatusBar } from '../components/atoms';
import { DateRangePicker, EmptyState, NavHeader, OfflineBanner } from '../components/molecules';
import { TransactionList } from '../components/organisms';
import { TransactionFilter, TransactionType } from '../domain/types';
import { useAccount } from '../hooks/useAccounts';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useTransactions } from '../hooks/useTransactions';
import { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

const TYPE_CHIPS: { label: string; value?: TransactionType }[] = [
  { label: 'Todos' },
  { label: 'Créditos', value: 'credit' },
  { label: 'Débitos', value: 'debit' },
];

export function TransactionsScreen({ navigation, route }: ScreenProps<'Transactions'>) {
  const { accountId, name } = route.params;
  const [filter, setFilter] = useState<TransactionFilter>({});
  const { account } = useAccount(accountId);
  const list = useTransactions(accountId, filter);
  const { isOnline, lastSyncedAt } = useNetworkStatus();
  const insets = useSafeAreaInsets();
  const hasFilters = Boolean(filter.type || filter.from || filter.to);

  return (
    <SafeAreaView style={styles.screen} edges={[]}>
      <StatusBar />
      {/* El fondo blanco del encabezado cubre también la barra de estado, como en el diseño. */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <NavHeader
          title="Movimientos"
          subtitle={account?.name ?? name}
          onBack={navigation.goBack}
        />
        <View style={styles.filters}>
          <View style={styles.chips}>
            {TYPE_CHIPS.map((chip) => (
              <Chip
                key={chip.label}
                label={chip.label}
                active={filter.type === chip.value}
                onPress={() => setFilter((f) => ({ ...f, type: chip.value }))}
              />
            ))}
          </View>
          <DateRangePicker
            from={filter.from}
            to={filter.to}
            onChange={(range) => setFilter((f) => ({ ...f, ...range }))}
          />
        </View>
      </View>
      {!isOnline && <OfflineBanner lastUpdated={lastSyncedAt} />}
      <TransactionList
        transactions={list.transactions}
        currency={account?.currency ?? 'DOP'}
        loading={list.loading}
        loadingMore={list.loadingMore}
        error={list.error}
        hasNextPage={list.hasNextPage}
        onLoadMore={list.loadMore}
        onRetry={() => void list.refetch()}
        emptyState={
          hasFilters ? (
            <EmptyState
              icon="∅"
              tone="neutral"
              title="Sin movimientos con estos filtros"
              description="Prueba con otro rango de fechas o tipo de movimiento."
              action={{
                label: 'Limpiar filtros',
                variant: 'secondary',
                onPress: () => setFilter({}),
              }}
            />
          ) : (
            <EmptyState
              icon="↓"
              title="Aún no hay movimientos"
              description="Haz tu primer depósito para empezar a usar esta cuenta."
            />
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filters: { paddingTop: 4, paddingHorizontal: 16, paddingBottom: 16, gap: 12 },
  chips: { flexDirection: 'row', gap: 8 },
});
