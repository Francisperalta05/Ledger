import { StyleSheet, View } from 'react-native';
import { DateField } from '../atoms';

interface Props {
  from?: Date;
  to?: Date;
  onChange: (range: { from?: Date; to?: Date }) => void;
}

export function DateRangePicker({ from, to, onChange }: Props) {
  return (
    <View style={styles.row}>
      <DateField
        label="Desde"
        value={from}
        maximumDate={to ?? new Date()}
        onChange={(date) => onChange({ from: date, to })}
      />
      <DateField
        label="Hasta"
        value={to}
        minimumDate={from}
        maximumDate={new Date()}
        onChange={(date) => onChange({ from, to: date })}
      />
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 8 } });
