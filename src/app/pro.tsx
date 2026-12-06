import { router, usePreventRemove } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SignInButtons } from '@/components/AccountBlock';
import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { ProMark } from '@/components/ProMark';
import type { Glyph } from '@/components/Settings';
import { isBlocking, runBusy, useBusy } from '@/lib/busy';
import { useUser } from '@/lib/firebase';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { buyPro, proPrice, restorePro, usePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

/** What Spend Pro unlocks; a new benefit is one more entry. */
const benefits: { icon: Glyph; title: string; sub: string }[] = [
  { icon: { ios: 'icloud.and.arrow.up.fill', android: 'cloud_upload' }, title: t.benefitBackup, sub: t.benefitBackupSub },
  { icon: { ios: 'widget.small', android: 'widgets' }, title: t.benefitWidget, sub: t.benefitWidgetSub },
  { icon: { ios: 'square.grid.2x2.fill', android: 'grid_view' }, title: t.benefitIcons, sub: t.benefitIconsSub },
];

export default function Pro() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useUser();
  const pro = usePro();
  const busy = useBusy();
  const blocking = isBlocking(busy);
  const uid = user?.uid ?? null;
  const [loaded, setLoaded] = useState<{ uid: string; price: string | null }>();
  const closed = useRef(false);

  usePreventRemove(blocking, () => {});

  // The price belongs to an account, so it loads again after signing in here.
  useEffect(() => {
    if (!uid) return;
    let live = true;
    proPrice()
      .then((p) => live && setLoaded({ uid, price: p }))
      .catch(() => live && setLoaded({ uid, price: null }));
    return () => {
      live = false;
    };
  }, [uid]);
  // undefined while loading, null when nothing is on offer.
  const price = loaded && loaded.uid === uid ? loaded.price : undefined;

  // Covers an account that already has Pro, a finished purchase or restore, and a stale widget link.
  // Buying and restoring turn Pro on while they still hold the lock, so this waits for it.
  useEffect(() => {
    if (!pro || blocking || closed.current) return;
    closed.current = true;
    // Let usePreventRemove release before the sheet closes.
    requestAnimationFrame(() => (router.canGoBack() ? router.back() : router.replace('/')));
  }, [pro, blocking]);

  const run = (kind: 'buy' | 'restorePurchase', task: () => Promise<boolean>, missing?: string) =>
    runBusy(kind, async () => {
      try {
        if (await task()) haptic.success();
        else if (missing) Alert.alert(missing);
      } catch {
        haptic.error();
        Alert.alert(t.failed);
      }
    });

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
      <Animated.View entering={FadeInDown.springify().damping(18)} style={styles.mark}>
        <ProMark size={64} />
      </Animated.View>
      <Text style={[styles.title, { color: theme.text }]}>Spend Pro</Text>
      <Text style={[styles.line, { color: theme.dim }]}>{t.proLine}</Text>

      <View style={styles.benefits}>
        {benefits.map((b) => (
          <View key={b.title} style={styles.benefit}>
            <View style={[styles.benefitIcon, { backgroundColor: theme.card }]}>
              <Icon ios={b.icon.ios} android={b.icon.android} size={22} color={theme.text} />
            </View>
            <View style={styles.benefitText}>
              <Text style={[styles.benefitTitle, { color: theme.text }]}>{b.title}</Text>
              <Text style={[styles.benefitSub, { color: theme.dim }]}>{b.sub}</Text>
            </View>
          </View>
        ))}
      </View>

      {user ? (
        <>
          <PressableScale
            to={0.97}
            disabled={!price || blocking}
            onPress={() => run('buy', buyPro)}
            style={[styles.button, styles.buy, { backgroundColor: theme.text }]}>
            {busy === 'buy' || price === undefined ? (
              <ActivityIndicator color={theme.bg} />
            ) : (
              <Animated.Text entering={FadeIn.duration(240)} style={[styles.label, { color: theme.bg }]}>
                {price ?? t.unavailable}
              </Animated.Text>
            )}
          </PressableScale>
          <PressableScale
            disabled={blocking}
            onPress={() => run('restorePurchase', restorePro, t.noPurchase)}
            style={styles.plain}>
            {busy === 'restorePurchase' ? (
              <ActivityIndicator color={theme.dim} />
            ) : (
              <Text style={[styles.label, { color: theme.dim }]}>{t.restorePurchase}</Text>
            )}
          </PressableScale>
        </>
      ) : (
        // Pro belongs to an account, so a signed-out person signs in here first.
        <>
          <Text style={[styles.lead, { color: theme.dim }]}>{t.proSignIn}</Text>
          <SignInButtons />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingTop: 40, paddingHorizontal: 20 },
  mark: { alignSelf: 'center' },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.5, textAlign: 'center', marginTop: 16 },
  line: { fontSize: 16, lineHeight: 19, fontWeight: '500', textAlign: 'center', marginTop: 4, marginBottom: 24 },
  benefits: { gap: 14, paddingHorizontal: 4 },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  benefitIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  benefitText: { flex: 1, minWidth: 0, gap: 1 },
  benefitTitle: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
  benefitSub: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  button: { height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  buy: { marginTop: 24 },
  plain: { height: 48, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, lineHeight: 20, fontWeight: '600' },
  lead: { fontSize: 15, lineHeight: 20, fontWeight: '500', textAlign: 'center', marginTop: 24, marginBottom: 14 },
});
