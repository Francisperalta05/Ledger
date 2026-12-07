import { StyleSheet, Text, View } from 'react-native';
import { formatMoney } from '../../domain/money';
import { AccountSummary } from '../../domain/types';
import { colors, radii, tabularNums } from '../../theme';
import { Skeleton } from '../atoms';

export function SummaryCard({ summary }: { summary?: AccountSummary }) {
  if (!summary) return <SummaryCardSkeleton />;
  const money = (cents: number) => formatMoney(cents, summary.currency);
  return (
    <View style={styles.card}>
      <Column label="Balance actual" value={money(summary.balance)} />
      <Column label="Créditos" value={money(summary.totalCredits)} color={colors.credit} divided />
      <Column label="Débitos" value={money(summary.totalDebits)} color={colors.debit} divided />
    </View>
  );
}

function Column({
  label,
  value,
  color,
  divided,
}: {
  label: string;
  value: string;
  color?: string;
  divided?: boolean;
}) {
  return (
    <View
      style={[styles.column, divided && styles.divided]}
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={styles.labelRow}>
        {color ? <View style={[styles.dot, { backgroundColor: color }]} /> : null}
        <Text style={styles.label}>{label}</Text>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.value, { color: color ?? colors.textPrimary }]}
      >
        {value}
      </Text>
    </View>
  );
}

export function SummaryCardSkeleton() {
  return (
    <View style={[styles.card, styles.skeleton]}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.skeletonColumn}>
          <Skeleton width="70%" height={10} tone="soft" />
          <Skeleton width="90%" height={12} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: 14,
    paddingHorizontal: 4,
    flexDirection: 'row',
  },
  column: { flex: 1, minWidth: 0, gap: 4, paddingHorizontal: 10 },
  divided: { borderLeftWidth: 1, borderLeftColor: colors.divider },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  value: { fontSize: 13, lineHeight: 18, fontWeight: '600', ...tabularNums },
  skeleton: { height: 76, alignItems: 'center', gap: 16, paddingHorizontal: 14 },
  skeletonColumn: { flex: 1, gap: 8 },
});
