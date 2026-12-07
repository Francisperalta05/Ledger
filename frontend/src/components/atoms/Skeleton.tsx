import { DimensionValue, View, ViewStyle } from 'react-native';
import { colors } from '../../theme';

interface Props {
  width: DimensionValue;
  height: number;
  radius?: number;
  tone?: 'base' | 'soft';
  style?: ViewStyle;
}

export function Skeleton({ width, height, radius, tone = 'base', style }: Props) {
  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: radius ?? height / 2,
          backgroundColor: tone === 'base' ? colors.disabled : colors.divider,
        },
        style,
      ]}
    />
  );
}
