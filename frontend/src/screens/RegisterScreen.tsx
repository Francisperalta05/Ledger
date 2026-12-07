import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, StatusBar, TextField } from '../components/atoms';
import { InlineAlert, NavHeader } from '../components/molecules';
import { RegisterErrors, validateRegister } from '../domain/validation';
import { useRegister } from '../hooks/useAuth';
import { ScreenProps } from '../navigation/types';
import { colors } from '../theme';

export function RegisterScreen({ navigation }: ScreenProps<'Register'>) {
  const { register, loading, error } = useRegister();
  const [form, setForm] = useState({ email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [showPassword, setShowPassword] = useState(false);

  const update = (field: keyof typeof form) => (value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const submit = () => {
    const next = validateRegister(form);
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    void register({ email: form.email, password: form.password });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar />
      <NavHeader onBack={navigation.goBack} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.titles}>
            <Text accessibilityRole="header" style={styles.title}>
              Crea tu cuenta
            </Text>
            <Text style={styles.subtitle}>Solo necesitas un correo y una contraseña.</Text>
          </View>
          <View style={styles.fields}>
            {error ? <InlineAlert message={error.message} /> : null}
            <TextField
              testID="register-email-input"
              label="Correo electrónico"
              placeholder="nombre@correo.com"
              value={form.email}
              onChangeText={update('email')}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={errors.email}
              disabled={loading}
            />
            <TextField
              testID="register-password-input"
              label="Contraseña"
              placeholder="Crea una contraseña"
              value={form.password}
              onChangeText={update('password')}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              trailing={showPassword ? 'Ocultar' : 'Mostrar'}
              onTrailingPress={() => setShowPassword((v) => !v)}
              helper="Mínimo 8 caracteres, con al menos una letra y un número."
              error={errors.password}
              disabled={loading}
            />
            <TextField
              testID="register-confirm-input"
              label="Confirmar contraseña"
              placeholder="Repite la contraseña"
              value={form.confirmPassword}
              onChangeText={update('confirmPassword')}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              error={errors.confirmPassword}
              disabled={loading}
            />
          </View>
          <Button
            label={loading ? 'Creando cuenta…' : 'Crear cuenta'}
            loading={loading}
            onPress={submit}
          />
          <View style={styles.spacer} />
          <Text style={styles.footer}>
            ¿Ya tienes cuenta?{' '}
            <Text accessibilityRole="link" onPress={navigation.goBack} style={styles.link}>
              Inicia sesión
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
  content: { flexGrow: 1, paddingTop: 8, paddingHorizontal: 24, paddingBottom: 16, gap: 28 },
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
  link: { color: colors.primary, fontWeight: '600' },
});
