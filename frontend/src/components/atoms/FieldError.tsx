import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme';

export function FieldError({ message }: { message: string }) {
  return (
    <View style={styles.row} accessibilityRole="alert">
      <View style={styles.icon}>
        <Text style={styles.iconText}>!</Text>
      </View>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  icon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.debit,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  iconText: { color: colors.surface, fontSize: 11, fontWeight: '700' },
  text: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.debit },
});
