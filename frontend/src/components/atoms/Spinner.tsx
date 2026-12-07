import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { colors } from '../../theme';

interface Props {
  size?: 24 | 18;
  color?: string;
  trackColor?: string;
}

export function Spinner({
  size = 24,
  color = colors.primary,
  trackColor = colors.primarySoft,
}: Props) {
  const [rotation] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 800,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [rotation]);

  const rotate = rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: size === 24 ? 3 : 2,
        borderColor: trackColor,
        borderTopColor: color,
        transform: [{ rotate }],
      }}
    />
  );
}
