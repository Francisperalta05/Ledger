import { StyleSheet, View } from 'react-native';
import { colors, radii } from '../../theme';
import { Skeleton } from '../atoms';

export function TransactionRowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <View style={styles.card} testID="transactions-skeleton">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.row}>
          <Skeleton width={36} height={36} />
          <View style={styles.texts}>
            <Skeleton width="60%" height={12} />
            <Skeleton width="35%" height={10} tone="soft" />
          </View>
          <Skeleton width={72} height={12} />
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
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    height: 64,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  texts: { flex: 1, gap: 8 },
});
