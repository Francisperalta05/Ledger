import { StyleSheet, Text, View } from 'react-native';
import { formatLastUpdated } from '../../domain/dates';
import { colors } from '../../theme';

interface Props {
  lastUpdated?: Date | null;
}

export function OfflineBanner({ lastUpdated }: Props) {
  return (
    <View accessibilityRole="alert" style={styles.banner}>
      <View style={styles.dot} />
      <View style={styles.texts}>
        <Text style={styles.title}>Sin conexión, mostrando datos guardados</Text>
        {lastUpdated ? (
          <Text style={styles.subtitle}>
            Última actualización: {formatLastUpdated(lastUpdated)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.warningSoft,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.warningBorder,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.warningDot, marginTop: 6 },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.warning },
  subtitle: { fontSize: 12, lineHeight: 16, color: colors.warning },
});
