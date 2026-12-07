import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, StatusBar, TextField } from '../components/atoms';
import { InlineAlert } from '../components/molecules';
import { validateLogin } from '../domain/validation';
import { useLogin } from '../hooks/useAuth';
import { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function LoginScreen({ navigation }: ScreenProps<'Login'>) {
  const { login, loading, error, resetError } = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const submit = () => {
    const errors = validateLogin({ email, password });
    setFieldErrors(errors);
    if (errors.email || errors.password) return;
    void login({ email, password });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Text style={styles.logoText}>L</Text>
            </View>
            <Text style={styles.brandName}>Ledger</Text>
          </View>
          <View style={styles.titles}>
            <Text accessibilityRole="header" style={styles.title}>
              Inicia sesión
            </Text>
            <Text style={styles.subtitle}>Consulta tus cuentas y registra movimientos.</Text>
          </View>
          <View style={styles.fields}>
            {error ? <InlineAlert message={error.message} /> : null}
            <TextField
              testID="email-input"
              label="Correo electrónico"
              placeholder="nombre@correo.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                resetError();
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              invalid={error?.code === 'UNAUTHENTICATED'}
              error={fieldErrors.email}
              disabled={loading}
            />
            <TextField
              testID="password-input"
              label="Contraseña"
              placeholder="Tu contraseña"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                resetError();
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="password"
              trailing={loading ? undefined : showPassword ? 'Ocultar' : 'Mostrar'}
              onTrailingPress={() => setShowPassword((v) => !v)}
              invalid={error?.code === 'UNAUTHENTICATED'}
              error={fieldErrors.password}
              disabled={loading}
            />
          </View>
          <Button
            label={loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
            loading={loading}
            onPress={submit}
          />
          <View style={styles.spacer} />
          <Text style={[styles.footer, loading && styles.footerDisabled]}>
            ¿No tienes cuenta?{' '}
            <Text
              accessibilityRole="link"
              disabled={loading}
              onPress={() => navigation.navigate('Register')}
              style={!loading && styles.link}
            >
              Crear cuenta
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingTop: 40, paddingHorizontal: 24, paddingBottom: 16, gap: 32 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: colors.surface, fontSize: 18, fontWeight: '700' },
  brandName: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3, color: colors.textPrimary },
  titles: { gap: 8 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    letterSpacing: -0.4,
    color: colors.textPrimary,
  },
  subtitle: { fontSize: 15, lineHeight: 22, color: colors.textSecondary },
  fields: { gap: 16 },
  spacer: { flex: 1 },
  footer: { textAlign: 'center', fontSize: 15, color: colors.textSecondary },
  footerDisabled: { color: colors.textPlaceholder, fontWeight: '600' },
  link: { color: colors.primary, fontWeight: '600' },
});
