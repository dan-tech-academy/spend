import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring, useTheme } from '@/lib/theme';

type Props = { options: string[]; index: number; onChange: (i: number) => void };

export function Segmented({ options, index, onChange }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const item = (width - 6) / options.length;
  const x = useSharedValue(index);

  useEffect(() => {
    x.value = withSpring(index, spring);
  }, [index, x]);

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * item }] }));

  return (
    <View
      style={[styles.track, { backgroundColor: theme.fill }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Animated.View style={[styles.pill, { width: item, backgroundColor: theme.pill }, pill]} />
      )}
      {options.map((label, i) => (
        <Pressable
          key={label}
          style={styles.option}
          onPress={() => {
            if (i === index) return;
            Haptics.selectionAsync();
            onChange(i);
          }}>
          <Text style={[styles.label, { color: i === index ? theme.text : theme.dim }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: 14, padding: 3, height: 40 },
  pill: {
    position: 'absolute',
    top: 3,
    bottom: 3,
    left: 3,
    borderRadius: 11,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  option: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600' },
});
