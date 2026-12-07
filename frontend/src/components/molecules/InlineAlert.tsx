import { StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../../theme';

export function InlineAlert({ message }: { message: string }) {
  return (
    <View accessibilityRole="alert" style={styles.alert}>
      <View style={styles.icon}>
        <Text style={styles.iconText}>!</Text>
      </View>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    backgroundColor: colors.debitSoft,
    borderRadius: radii.md,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  icon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.debit,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  iconText: { color: colors.surface, fontSize: 12, fontWeight: '700' },
  text: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.debitText },
});
