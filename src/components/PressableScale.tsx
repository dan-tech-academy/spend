import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { spring } from '@/lib/theme';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  to?: number;
  haptic?: boolean;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// The press feedback stays even with reduced motion: it is small and follows the finger.
const press = { ...spring, reduceMotion: ReduceMotion.Never };

export function PressableScale({ style, children, to = 0.94, haptic: tap = true, onPress, disabled, ...rest }: Props) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * (1 - to) }],
    opacity: (disabled ? 0.3 : 1) * (1 - pressed.value * 0.15),
  }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={() => {
        pressed.value = withSpring(1, press);
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, press);
      }}
      onPress={(e) => {
        if (tap) haptic.tap();
        onPress?.(e);
      }}
      style={[style, animated]}>
      {children}
    </AnimatedPressable>
  );
}
