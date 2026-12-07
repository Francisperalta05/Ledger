import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii, shadows } from '../../theme';

export interface Segment<T extends string> {
  label: string;
  value: T;
}

interface Props<T extends string> {
  segments: [Segment<T>, Segment<T>];
  selected: T | null;
  onChange: (value: T) => void;
  tone?: 'transaction' | 'neutral';
  invalid?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function SegmentedControl<T extends string>({
  segments,
  selected,
  onChange,
  tone = 'neutral',
  invalid,
  disabled,
  accessibilityLabel,
}: Props<T>) {
  const activeColor = (index: number) =>
    tone === 'transaction' ? (index === 0 ? colors.credit : colors.debit) : colors.textPrimary;

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.track,
        { borderColor: invalid ? colors.debit : colors.divider, opacity: disabled ? 0.55 : 1 },
      ]}
    >
      {segments.map((segment, index) => {
        const isSelected = segment.value === selected;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="radio"
            accessibilityLabel={segment.label}
            accessibilityState={{ selected: isSelected, disabled }}
            disabled={disabled}
            onPress={() => onChange(segment.value)}
            style={[styles.segment, isSelected && styles.selected]}
          >
            <Text
              style={[
                styles.label,
                { color: isSelected ? activeColor(index) : colors.textSecondary },
              ]}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 44,
    padding: 3,
    borderRadius: radii.md,
    backgroundColor: colors.divider,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
  },
  segment: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.surface, ...shadows.segment },
  label: { fontSize: 15, fontWeight: '600' },
});
