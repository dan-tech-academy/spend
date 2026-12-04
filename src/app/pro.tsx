import * as Haptics from 'expo-haptics';
import { router, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { t } from '@/lib/i18n';
import { buyPro, proPrice, restorePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

export default function Pro() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [price, setPrice] = useState<string | null>();
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);

  usePreventRemove(busy !== null, () => {});

  useEffect(() => {
    let live = true;
    proPrice()
      .then((p) => live && setPrice(p))
      .catch(() => live && setPrice(null));
    return () => {
      live = false;
    };
  }, []);

  const run = async (kind: 'buy' | 'restore', task: () => Promise<boolean>, missing?: string) => {
    if (busy) return;
    setBusy(kind);
    let ok = false;
    try {
      ok = await task();
      if (!ok && missing) Alert.alert(missing);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t.failed);
    }
    setBusy(null);
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Let usePreventRemove release before the sheet closes.
      requestAnimationFrame(() => (router.canGoBack() ? router.back() : router.replace('/')));
    }
  };

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
      <Animated.View
        entering={FadeInDown.springify().damping(18)}
        style={[styles.badge, { backgroundColor: theme.fill }]}>
        <Icon ios="icloud.fill" android="cloud" size={30} color={theme.text} />
      </Animated.View>
      <Text style={[styles.title, { color: theme.text }]}>Spend Pro</Text>
      <Text style={[styles.line, { color: theme.dim }]}>{t.proLine}</Text>

      <PressableScale
        to={0.97}
        disabled={!price || busy !== null}
        onPress={() => run('buy', buyPro)}
        style={[styles.button, { backgroundColor: theme.text, opacity: price === null ? 0.35 : 1 }]}>
        {busy === 'buy' || price === undefined ? (
          <ActivityIndicator color={theme.bg} />
        ) : (
          <Animated.Text entering={FadeIn.duration(240)} style={[styles.label, { color: theme.bg }]}>
            {price ?? t.unavailable}
          </Animated.Text>
        )}
      </PressableScale>
      <PressableScale disabled={busy !== null} onPress={() => run('restore', restorePro, t.noPurchase)} style={styles.plain}>
        {busy === 'restore' ? (
          <ActivityIndicator color={theme.dim} />
        ) : (
          <Text style={[styles.label, { color: theme.dim }]}>{t.restorePurchase}</Text>
        )}
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingTop: 44, paddingHorizontal: 20 },
  badge: { width: 72, height: 72, borderRadius: 24, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.5, textAlign: 'center', marginTop: 20 },
  line: { fontSize: 16, fontWeight: '500', textAlign: 'center', marginTop: 6, marginBottom: 22 },
  button: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  plain: { height: 48, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600' },
});
