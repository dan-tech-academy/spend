import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/PressableScale';
import { t } from '@/lib/i18n';
import { spring, useTheme } from '@/lib/theme';

const BARS = [0.34, 0.58, 0.42, 0.8, 0.5, 0.66, 1];
const HEIGHT = 132;

/** An install that already holds expenses has a pinned currency. */
export function firstLaunch() {
  return !Storage.getItemSync('welcomed') && !Storage.getItemSync('currency');
}

/** Shown once, over the home screen, on the first launch. */
export function Welcome({ onDone }: { onDone: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Animated.View
      exiting={FadeOut.duration(320)}
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, styles.screen, { backgroundColor: theme.bg, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.center}>
        <View style={styles.bars}>
          {BARS.map((ratio, i) => (
            <Bar key={i} index={i} ratio={ratio} last={i === BARS.length - 1} />
          ))}
        </View>
        <Animated.Text entering={FadeInDown.delay(420).springify().damping(18)} style={[styles.title, { color: theme.text }]}>
          Spend
        </Animated.Text>
        <Animated.Text entering={FadeInDown.delay(520).springify().damping(18)} style={[styles.line, { color: theme.dim }]}>
          {t.tagline}
        </Animated.Text>
      </View>
      <Animated.View entering={FadeInDown.delay(700).springify().damping(18)}>
        <PressableScale
          haptic={false}
          style={[styles.button, { backgroundColor: theme.text }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            Storage.setItemSync('welcomed', '1');
            onDone();
          }}>
          <Text style={[styles.label, { color: theme.bg }]}>{t.start}</Text>
        </PressableScale>
      </Animated.View>
    </Animated.View>
  );
}

function Bar({ index, ratio, last }: { index: number; ratio: number; last: boolean }) {
  const theme = useTheme();
  const height = useSharedValue(0);

  useEffect(() => {
    height.value = withDelay(120 + index * 55, withSpring(ratio, spring));
  }, [ratio, index, height]);

  const style = useAnimatedStyle(() => ({ height: 10 + height.value * (HEIGHT - 10) }));

  return <Animated.View style={[styles.bar, { backgroundColor: theme.text, opacity: last ? 1 : 0.22 }, style]} />;
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bars: { height: HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 44 },
  bar: { width: 18, borderRadius: 9 },
  title: { fontSize: 48, fontWeight: '700', letterSpacing: -1.4 },
  line: { fontSize: 17, fontWeight: '500', marginTop: 8 },
  button: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600' },
});
