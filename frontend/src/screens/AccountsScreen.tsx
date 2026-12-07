import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, StatusBar } from '../components/atoms';
import { OfflineBanner } from '../components/molecules';
import { AccountList, NewAccountSheet } from '../components/organisms';
import { greetingName } from '../domain/account';
import { formatLongDate } from '../domain/dates';
import { useAccounts, useCreateAccount } from '../hooks/useAccounts';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { useSession } from '../hooks/useSession';
import { ScreenProps } from '../navigation/types';
import { colors, shadows } from '../theme';

export function AccountsScreen({ navigation }: ScreenProps<'Accounts'>) {
  const { session, signOut } = useSession();
  const { accounts, loading, error, refetch } = useAccounts();
  const { createAccount, loading: creating, error: createError, resetError } = useCreateAccount();
  const { isOnline, lastSyncedAt } = useNetworkStatus();
  const [sheetOpen, setSheetOpen] = useState(false);

  const openSheet = () => {
    resetError();
    setSheetOpen(true);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar />
      {!isOnline && <OfflineBanner lastUpdated={lastSyncedAt} />}
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text style={styles.date}>{formatLongDate(new Date())}</Text>
          <Text accessibilityRole="header" style={styles.hello}>
            Hola, {session ? greetingName(session.email) : ''}
          </Text>
        </View>
        <Button
          label="Cerrar sesión"
          variant="secondary"
          size="sm"
          fullWidth={false}
          onPress={signOut}
        />
      </View>
      <AccountList
        accounts={accounts}
        loading={loading}
        error={error}
        onRetry={() => void refetch()}
        onCreate={openSheet}
        createDisabled={!isOnline}
        onSelect={(account) =>
          navigation.navigate('AccountDetail', { accountId: account.id, name: account.name })
        }
      />
      {accounts && accounts.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nueva cuenta"
          accessibilityState={{ disabled: !isOnline }}
          disabled={!isOnline}
          onPress={openSheet}
          style={({ pressed }) => [
            styles.fab,
            isOnline ? styles.fabEnabled : styles.fabDisabled,
            pressed && { backgroundColor: colors.primaryPressed },
          ]}
        >
          <Text style={[styles.fabPlus, !isOnline && styles.fabTextDisabled]}>+</Text>
          <Text style={[styles.fabLabel, !isOnline && styles.fabTextDisabled]}>Nueva cuenta</Text>
        </Pressable>
      )}
      <NewAccountSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        loading={creating}
        error={createError}
        offline={!isOnline}
        onSubmit={async (input) => {
          if (await createAccount(input)) setSheetOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greeting: { gap: 2, flexShrink: 1 },
  date: { fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  hello: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: -0.3,
    color: colors.textPrimary,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 42,
    height: 56,
    borderRadius: 28,
    paddingLeft: 18,
    paddingRight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fabEnabled: { backgroundColor: colors.primary, ...shadows.fab },
  fabDisabled: { backgroundColor: colors.disabled },
  fabPlus: { fontSize: 24, lineHeight: 26, color: colors.surface },
  fabLabel: { fontSize: 16, fontWeight: '600', color: colors.surface },
  fabTextDisabled: { color: colors.textDisabled },
});
