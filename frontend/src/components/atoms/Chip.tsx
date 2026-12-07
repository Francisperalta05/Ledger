import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radii } from '../../theme';

interface Props {
  label: string;
  active?: boolean;
  onPress?: () => void;
  disabled?: boolean;
}

export function Chip({ label, active = false, onPress, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.chip,
        active
          ? { backgroundColor: colors.primary, borderColor: colors.primary }
          : { backgroundColor: colors.surface, borderColor: colors.borderStrong },
      ]}
    >
      <Text style={[styles.label, { color: active ? colors.surface : colors.textStrong }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 14, fontWeight: '600' },
});
