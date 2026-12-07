import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { ACCOUNT_TYPE_LABEL, maskedAccountNumber } from '../../domain/account';
import { formatMoney } from '../../domain/money';
import { Account } from '../../domain/types';
import { colors, radii, tabularNums } from '../../theme';

export function BalanceCard({ account }: { account: Account }) {
  const [opacity] = useState(() => new Animated.Value(1));
  const previous = useRef(account.balance);

  useEffect(() => {
    if (previous.current === account.balance) return;
    previous.current = account.balance;
    opacity.setValue(0.2);
    Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [account.balance, opacity]);

  return (
    <View style={styles.card}>
      <Text style={styles.caption}>Saldo disponible</Text>
      <Animated.Text style={[styles.balance, { opacity }]}>
        {formatMoney(account.balance, account.currency)}
      </Animated.Text>
      <View style={styles.meta}>
        <Text style={styles.caption}>
          {ACCOUNT_TYPE_LABEL[account.type]} · {account.currency}
        </Text>
        <Text style={styles.caption}>{maskedAccountNumber(account)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.primary, borderRadius: radii.lg, padding: 20, gap: 4 },
  caption: { fontSize: 13, lineHeight: 18, color: colors.onPrimaryMuted },
  balance: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '600',
    letterSpacing: -0.5,
    color: colors.surface,
    ...tabularNums,
  },
  meta: { flexDirection: 'row', gap: 8, marginTop: 10 },
});
