import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatShortDate } from '../../domain/dates';
import { colors, radii, tabularNums } from '../../theme';

interface Props {
  label: string;
  value?: Date;
  onChange: (date: Date) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
}

export function DateField({
  label,
  value,
  onChange,
  placeholder = 'dd/mm/aaaa',
  minimumDate,
  maximumDate,
}: Props) {
  const [open, setOpen] = useState(false);
  // En iOS el calendario es inline: la fecha elegida se confirma con "Listo".
  const [draft, setDraft] = useState<Date>(new Date());

  const openPicker = () => {
    const today = new Date();
    setDraft(value ?? (maximumDate && maximumDate < today ? maximumDate : today));
    setOpen(true);
  };

  const handleValueChange = (_event: unknown, date: Date) => {
    if (Platform.OS === 'ios') {
      setDraft(date);
      return;
    }
    setOpen(false);
    onChange(date);
  };

  const confirm = () => {
    onChange(draft);
    setOpen(false);
  };

  const picker = (
    <DateTimePicker
      testID={`${label}-picker`}
      value={Platform.OS === 'ios' ? draft : (value ?? new Date())}
      mode="date"
      display={Platform.OS === 'ios' ? 'inline' : 'default'}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onValueChange={handleValueChange}
      onDismiss={() => setOpen(false)}
      locale="es-DO"
    />
  );

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatShortDate(value) : 'sin fecha'}`}
        onPress={openPicker}
        style={styles.field}
      >
        <View style={styles.texts}>
          <Text style={styles.label}>{label}</Text>
          <Text
            style={[styles.value, { color: value ? colors.textPrimary : colors.textPlaceholder }]}
          >
            {value ? formatShortDate(value) : placeholder}
          </Text>
        </View>
        <View style={styles.calendarIcon} />
      </Pressable>
      {open && Platform.OS !== 'ios' && picker}
      {Platform.OS === 'ios' && (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          onRequestClose={() => setOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <Pressable style={styles.sheet} onPress={() => undefined}>
              {picker}
              <Pressable accessibilityRole="button" onPress={confirm} style={styles.done}>
                <Text style={styles.doneText}>Listo</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flex: 1,
    minWidth: 0,
    height: 52,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  texts: { flex: 1, minWidth: 0, gap: 1 },
  label: { fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  value: { fontSize: 15, lineHeight: 20, fontWeight: '500', ...tabularNums },
  calendarIcon: {
    width: 16,
    height: 16,
    borderWidth: 1.5,
    borderTopWidth: 4,
    borderColor: colors.textSecondary,
    borderRadius: 3,
  },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', padding: 16 },
  sheet: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 12 },
  done: { alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 8 },
  doneText: { fontSize: 15, fontWeight: '600', color: colors.primary },
});
