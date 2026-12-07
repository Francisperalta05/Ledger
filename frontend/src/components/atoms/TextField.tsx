import { useState } from 'react';
import { KeyboardTypeOptions, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii, tabularNums } from '../../theme';
import { FieldError } from './FieldError';

interface Props {
  label?: string;
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  helper?: string;
  error?: string;
  invalid?: boolean;
  disabled?: boolean;
  prefix?: string;
  trailing?: string;
  onTrailingPress?: () => void;
  size?: 'md' | 'lg';
  secureTextEntry?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  autoComplete?: 'email' | 'password' | 'new-password' | 'off';
  maxLength?: number;
  autoFocus?: boolean;
  testID?: string;
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  helper,
  error,
  invalid,
  disabled,
  prefix,
  trailing,
  onTrailingPress,
  size = 'md',
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'sentences',
  autoComplete,
  maxLength,
  autoFocus,
  testID,
}: Props) {
  const [focused, setFocused] = useState(false);
  const hasError = Boolean(error) || invalid;
  const accent = hasError ? colors.debit : focused ? colors.primary : colors.borderStrong;
  const large = size === 'lg';

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.box,
          {
            height: large ? 64 : 48,
            borderColor: accent,
            borderWidth: hasError || focused ? 2 : 1,
            paddingHorizontal: hasError || focused ? 13 : 14,
            backgroundColor: disabled ? colors.background : colors.surface,
          },
        ]}
      >
        {prefix ? (
          <Text style={[styles.prefix, { fontSize: large ? 20 : 16 }]}>{prefix}</Text>
        ) : null}
        <TextInput
          testID={testID}
          accessibilityLabel={label}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textPlaceholder}
          editable={!disabled}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          maxLength={maxLength}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            large ? styles.inputLarge : styles.inputMedium,
            { color: disabled ? colors.textPlaceholder : colors.textPrimary },
          ]}
        />
        {trailing ? (
          <Pressable accessibilityRole="button" onPress={onTrailingPress} hitSlop={8}>
            <Text style={styles.trailing}>{trailing}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <FieldError message={error} /> : null}
      {helper && !error ? <Text style={styles.helper}>{helper}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 6, width: '100%' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500', color: colors.textStrong },
  box: { borderRadius: radii.md, flexDirection: 'row', alignItems: 'center', gap: 8 },
  prefix: { fontWeight: '500', color: colors.textSecondary },
  input: { flex: 1, minWidth: 0, padding: 0, ...tabularNums },
  inputMedium: { fontSize: 16, fontWeight: '400' },
  inputLarge: { fontSize: 28, fontWeight: '600', letterSpacing: -0.4 },
  trailing: { fontSize: 14, fontWeight: '600', color: colors.primary },
  helper: { fontSize: 13, lineHeight: 18, color: colors.textSecondary },
});
