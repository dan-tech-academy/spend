import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spring, useTheme } from '@/lib/theme';

const HEIGHT = 96;

type Props = {
  /** Total per day, index 0 is the 1st. */
  values: number[];
  today: number | null;
  /** Last selectable day. */
  last: number;
  selected: number | null;
  onSelect: (day: number | null) => void;
};

export function BarChart({ values, today, last, selected, onSelect }: Props) {
  const [width, setWidth] = useState(0);
  const max = Math.max(1, ...values);
  const count = values.length;

  const pick = (x: number) => {
    const day = Math.max(1, Math.min(count, Math.floor((x / width) * count) + 1));
    if (day <= last && day !== selected) {
      Haptics.selectionAsync();
      onSelect(day);
    }
  };
  const toggle = (x: number) => {
    const day = Math.max(1, Math.min(count, Math.floor((x / width) * count) + 1));
    if (day > last) return;
    Haptics.selectionAsync();
    onSelect(day === selected ? null : day);
  };

  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      scheduleOnRN(pick, e.x);
    });
  const tap = Gesture.Tap().onEnd((e) => {
    scheduleOnRN(toggle, e.x);
  });

  return (
    <GestureDetector gesture={Gesture.Race(pan, tap)}>
      <View style={styles.chart} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {values.map((v, i) => (
          <Bar
            key={i}
            index={i}
            ratio={v / max}
            state={selected === null ? (today === i + 1 ? 2 : 1) : selected === i + 1 ? 2 : 0}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

/** state: 0 dimmed, 1 normal, 2 highlighted */
function Bar({ index, ratio, state }: { index: number; ratio: number; state: 0 | 1 | 2 }) {
  const theme = useTheme();
  const height = useSharedValue(0);
  const opacity = useSharedValue(0.22);

  useEffect(() => {
    height.value = withDelay(index * 10, withSpring(ratio, spring));
  }, [ratio, index, height]);
  useEffect(() => {
    opacity.value = withTiming(state === 2 ? 1 : state === 1 ? 0.22 : 0.1, { duration: 180 });
  }, [state, opacity]);

  const style = useAnimatedStyle(() => ({
    height: 4 + height.value * (HEIGHT - 4),
    opacity: opacity.value,
  }));

  return (
    <View style={styles.slot}>
      <Animated.View style={[styles.bar, { backgroundColor: theme.text }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: HEIGHT },
  bar: { width: '62%', borderRadius: 4 },
});
