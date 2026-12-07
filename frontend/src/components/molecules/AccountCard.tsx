import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ACCOUNT_TYPE_LABEL, maskedAccountNumber } from '../../domain/account';
import { formatMoney } from '../../domain/money';
import { Account } from '../../domain/types';
import { colors, radii, tabularNums } from '../../theme';

interface Props {
  account: Account;
  onPress?: () => void;
}

export function AccountCard({ account, onPress }: Props) {
  const balance = formatMoney(account.balance, account.currency);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${account.name}, saldo disponible ${balance}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <View style={styles.titles}>
          <Text numberOfLines={1} style={styles.name}>
            {account.name}
          </Text>
          <Text style={styles.meta}>
            {ACCOUNT_TYPE_LABEL[account.type]} · {maskedAccountNumber(account)}
          </Text>
        </View>
        <Text style={styles.currency}>{account.currency}</Text>
      </View>
      <View style={styles.bottom}>
        <View style={styles.titles}>
          <Text style={styles.caption}>Saldo disponible</Text>
          <Text style={styles.balance}>{balance}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: 16,
    gap: 16,
  },
  pressed: { backgroundColor: colors.background },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
  },
  titles: { gap: 2, minWidth: 0, flexShrink: 1 },
  name: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: colors.textPrimary },
  meta: { fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  currency: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: colors.textStrong,
    backgroundColor: colors.neutralSoft,
    borderRadius: radii.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    letterSpacing: 0.3,
    overflow: 'hidden',
  },
  caption: { fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  balance: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: -0.3,
    color: colors.textPrimary,
    ...tabularNums,
  },
  chevron: { fontSize: 28, lineHeight: 30, color: colors.textPlaceholder },
});
