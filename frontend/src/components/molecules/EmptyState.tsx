import { StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../../theme';
import { Button, ButtonVariant } from '../atoms';

type Tone = 'primary' | 'neutral' | 'error';

export interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  tone?: Tone;
  action?: { label: string; onPress: () => void; variant?: ButtonVariant; disabled?: boolean };
  variant?: 'screen' | 'card';
}

const TONES: Record<Tone, { bg: string; fg: string }> = {
  primary: { bg: colors.primarySoft, fg: colors.primary },
  neutral: { bg: colors.divider, fg: colors.textSecondary },
  error: { bg: colors.debitSoft, fg: colors.debit },
};

export function EmptyState({
  icon,
  title,
  description,
  tone = 'primary',
  action,
  variant = 'screen',
}: EmptyStateProps) {
  const card = variant === 'card';
  const palette = TONES[tone];
  const iconSize = card ? 56 : 64;
  return (
    <View style={card ? styles.card : styles.screen}>
      <View
        style={[
          styles.icon,
          {
            width: iconSize,
            height: iconSize,
            borderRadius: iconSize / 2,
            backgroundColor: palette.bg,
            marginBottom: card ? 8 : 12,
          },
        ]}
      >
        <Text
          style={{
            color: palette.fg,
            fontSize: card ? 24 : 28,
            fontWeight: tone === 'error' ? '700' : '400',
          }}
        >
          {icon}
        </Text>
      </View>
      <Text style={card ? styles.cardTitle : styles.screenTitle}>{title}</Text>
      <Text style={card ? styles.cardDescription : styles.screenDescription}>{description}</Text>
      {action ? (
        <View style={{ marginTop: card ? 12 : 20 }}>
          <Button
            label={action.label}
            onPress={action.onPress}
            variant={action.variant}
            disabled={action.disabled}
            fullWidth={false}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 40,
    paddingBottom: 120,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    paddingVertical: 40,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  icon: { alignItems: 'center', justifyContent: 'center' },
  screenTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  screenDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cardTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
