import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../../theme';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'disabled' | 'loading' | 'text';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  testID?: string;
}

const PALETTE: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.surface, border: colors.primary },
  secondary: { bg: colors.surface, fg: colors.primary, border: colors.primaryBorder },
  disabled: { bg: colors.disabled, fg: colors.textDisabled, border: colors.disabled },
  loading: { bg: colors.primaryLoading, fg: colors.surface, border: colors.primaryLoading },
  text: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = true,
  testID,
}: Props) {
  const state: ButtonVariant = loading ? 'loading' : disabled ? 'disabled' : variant;
  const inactive = state === 'loading' || state === 'disabled';
  const palette = PALETTE[state];
  const small = size === 'sm';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: state === 'loading' }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          height: small ? 36 : 48,
          paddingHorizontal: small ? 14 : 20,
          backgroundColor: pressed && state === 'primary' ? colors.primaryPressed : palette.bg,
          borderColor: pressed && state === 'primary' ? colors.primaryPressed : palette.border,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: pressed && state !== 'primary' ? 0.7 : 1,
        },
      ]}
    >
      {state === 'loading' && (
        <View style={styles.spinner}>
          <Spinner size={18} color={colors.surface} trackColor="rgba(255,255,255,0.35)" />
        </View>
      )}
      <Text
        numberOfLines={1}
        style={[styles.label, { color: palette.fg, fontSize: small ? 14 : 16 }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: { marginRight: 8 },
  label: { fontWeight: '600', letterSpacing: -0.1 },
});
