import { FlatList, StyleSheet, Text, View } from 'react-native';
import { AppError } from '../../domain/errors';
import { Account } from '../../domain/types';
import { colors, radii } from '../../theme';
import { Skeleton } from '../atoms';
import { AccountCard, EmptyState, ErrorState } from '../molecules';

interface Props {
  accounts?: Account[];
  loading: boolean;
  error: AppError | null;
  onRetry: () => void;
  onSelect: (account: Account) => void;
  onCreate: () => void;
  createDisabled?: boolean;
}

export function AccountList({
  accounts,
  loading,
  error,
  onRetry,
  onSelect,
  onCreate,
  createDisabled,
}: Props) {
  if (loading) {
    return (
      <View style={styles.content} testID="accounts-loading">
        <Text style={styles.heading}>Mis cuentas</Text>
        {[0, 1, 2].map((i) => (
          <AccountCardSkeleton key={i} />
        ))}
      </View>
    );
  }
  if (error) return <ErrorState title="No pudimos cargar tus cuentas" onRetry={onRetry} />;
  if (!accounts?.length) {
    return (
      <EmptyState
        icon="+"
        title="Aún no tienes cuentas"
        description="Crea tu primera cuenta para empezar a registrar movimientos."
        action={{ label: 'Nueva cuenta', onPress: onCreate, disabled: createDisabled }}
      />
    );
  }

  return (
    <FlatList
      data={accounts}
      keyExtractor={(account) => account.id}
      contentContainerStyle={[styles.content, styles.listPadding]}
      ListHeaderComponent={
        <View style={styles.headerRow}>
          <Text style={styles.heading}>Mis cuentas</Text>
          <Text style={styles.count}>
            {accounts.length} {accounts.length === 1 ? 'cuenta' : 'cuentas'}
          </Text>
        </View>
      }
      renderItem={({ item }) => <AccountCard account={item} onPress={() => onSelect(item)} />}
    />
  );
}

function AccountCardSkeleton() {
  return (
    <View style={styles.skeletonCard}>
      <View style={styles.skeletonTop}>
        <View style={styles.skeletonTexts}>
          <Skeleton width={150} height={14} />
          <Skeleton width={100} height={11} tone="soft" />
        </View>
        <Skeleton width={40} height={22} radius={6} tone="soft" />
      </View>
      <View style={styles.skeletonTexts}>
        <Skeleton width={90} height={10} tone="soft" />
        <Skeleton width={170} height={22} radius={8} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 12 },
  listPadding: { paddingBottom: 120 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.textPrimary },
  count: { fontSize: 13, color: colors.textSecondary },
  skeletonCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: 16,
    gap: 22,
  },
  skeletonTop: { flexDirection: 'row', justifyContent: 'space-between' },
  skeletonTexts: { gap: 8 },
});
