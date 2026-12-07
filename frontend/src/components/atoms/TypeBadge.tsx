import { StyleSheet, Text } from 'react-native';
import { TRANSACTION_TYPE_LABEL } from '../../domain/account';
import { TransactionType } from '../../domain/types';
import { colors, radii } from '../../theme';

export function TypeBadge({ type }: { type: TransactionType }) {
  const credit = type === 'credit';
  return (
    <Text
      style={[
        styles.badge,
        {
          color: credit ? colors.credit : colors.debit,
          backgroundColor: credit ? colors.creditSoft : colors.debitSoft,
        },
      ]}
    >
      {TRANSACTION_TYPE_LABEL[type]}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    overflow: 'hidden',
  },
});
