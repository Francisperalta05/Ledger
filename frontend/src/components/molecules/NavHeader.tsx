import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme';

interface Props {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
}

export function NavHeader({ title, subtitle, onBack }: Props) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={onBack}
          hitSlop={8}
          style={styles.side}
        >
          <Text style={styles.back}>‹</Text>
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}
      <View style={styles.titles}>
        {title ? (
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.side} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4 },
  side: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  back: { fontSize: 34, lineHeight: 38, color: colors.textPrimary, marginTop: -4 },
  titles: { flex: 1, minWidth: 0, alignItems: 'center', gap: 1 },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '600', color: colors.textPrimary },
  subtitle: { fontSize: 12, lineHeight: 16, color: colors.textSecondary },
});
