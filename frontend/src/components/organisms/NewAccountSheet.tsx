import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppError } from '../../domain/errors';
import { AccountType, Currency } from '../../domain/types';
import { colors, radii } from '../../theme';
import { Button, FieldError, SegmentedControl, TextField } from '../atoms';
import { InlineAlert } from '../molecules';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: { name: string; type: AccountType; currency: Currency }) => void;
  loading: boolean;
  error: AppError | null;
  offline?: boolean;
}

export function NewAccountSheet(props: Props) {
  return (
    <Modal visible={props.visible} transparent animationType="slide" onRequestClose={props.onClose}>
      {props.visible ? <SheetContent {...props} /> : null}
    </Modal>
  );
}

/** Se monta en cada apertura: el formulario empieza siempre vacío. */
function SheetContent({ onClose, onSubmit, loading, error, offline }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType | null>(null);
  const [currency, setCurrency] = useState<Currency>('DOP');
  const [errors, setErrors] = useState<{ name?: string; type?: string }>({});

  const submit = () => {
    const next = {
      name: name.trim() ? undefined : 'Ingresa un nombre para la cuenta.',
      type: type ? undefined : 'Selecciona el tipo de cuenta.',
    };
    setErrors(next);
    if (next.name || next.type || !type) return;
    onSubmit({ name: name.trim(), type, currency });
  };

  return (
    <View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Cerrar" onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
          <View style={styles.handle} />
          <View style={styles.titleRow}>
            <Text accessibilityRole="header" style={styles.title}>
              Nueva cuenta
            </Text>
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={8}>
              <Text style={styles.cancel}>Cancelar</Text>
            </Pressable>
          </View>
          {error ? <InlineAlert message={error.message} /> : null}
          <TextField
            testID="account-name-input"
            label="Nombre de la cuenta"
            placeholder="Ej. Fondo de emergencia"
            value={name}
            maxLength={60}
            onChangeText={(text) => {
              setName(text);
              setErrors((e) => ({ ...e, name: undefined }));
            }}
            error={errors.name}
            disabled={loading}
          />
          <View style={styles.group}>
            <Text style={styles.label}>Tipo de cuenta</Text>
            <SegmentedControl
              accessibilityLabel="Tipo de cuenta"
              segments={[
                { label: 'Corriente', value: 'checking' },
                { label: 'Ahorros', value: 'savings' },
              ]}
              selected={type}
              invalid={Boolean(errors.type)}
              disabled={loading}
              onChange={(value) => {
                setType(value);
                setErrors((e) => ({ ...e, type: undefined }));
              }}
            />
            {errors.type ? <FieldError message={errors.type} /> : null}
          </View>
          <View style={styles.group}>
            <Text style={styles.label}>Moneda</Text>
            <SegmentedControl
              accessibilityLabel="Moneda"
              segments={[
                { label: 'DOP', value: 'DOP' },
                { label: 'USD', value: 'USD' },
              ]}
              selected={currency}
              disabled={loading}
              onChange={setCurrency}
            />
          </View>
          <Button label="Crear" loading={loading} disabled={offline} onPress={submit} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingTop: 8,
    paddingHorizontal: 20,
    gap: 20,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.borderStrong,
    alignSelf: 'center',
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, lineHeight: 26, fontWeight: '600', color: colors.textPrimary },
  cancel: { fontSize: 15, fontWeight: '600', color: colors.primary },
  group: { gap: 6 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500', color: colors.textStrong },
});
