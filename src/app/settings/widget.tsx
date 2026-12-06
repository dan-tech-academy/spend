import { router } from 'expo-router';
import { Fragment, useEffect, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/PressableScale';
import { Grabber, Note, PageHeader } from '@/components/Settings';
import { WidgetPreview } from '@/components/WidgetPreview';
import { t } from '@/lib/i18n';
import { usePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

import { isSupported } from '../../../modules/widget-pin';

const steps = [t.widgetStep1, t.widgetStep2, t.widgetStep3];

/** Opens without Pro too, so the widget can be previewed; the end of the page depends on Pro. */
export default function WidgetPage() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const pro = usePro();

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          // Same frame as the Settings page this one is pushed from.
          paddingTop: (Platform.OS === 'ios' ? 0 : insets.top) + 24,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 34,
        }}>
        <PageHeader title={t.widget} />
        <WidgetPreview />
        <Note>{t.widgetSizes}</Note>
        {!pro ? (
          <>
            <Text style={[styles.locked, { color: theme.text }]}>{t.widgetLocked}</Text>
            <PressableScale
              to={0.97}
              accessibilityRole="button"
              onPress={() => router.push('/pro')}
              style={[styles.unlock, { backgroundColor: theme.text }]}>
              <Text style={[styles.unlockLabel, { color: theme.bg }]}>{t.unlockPro}</Text>
            </PressableScale>
          </>
        ) : Platform.OS === 'ios' ? (
          <>
            <Text accessibilityRole="header" style={[styles.howTo, { color: theme.dim }]}>
              {t.widgetHowTo}
            </Text>
            <View style={[styles.card, { backgroundColor: theme.card }]}>
              {steps.map((step, i) => (
                <Fragment key={step}>
                  {i > 0 && <View style={[styles.separator, { backgroundColor: theme.hairline }]} />}
                  <View style={styles.step}>
                    <View style={[styles.number, { backgroundColor: theme.fill }]}>
                      <Text style={[styles.numberLabel, { color: theme.text }]}>{i + 1}</Text>
                    </View>
                    <Text style={[styles.stepLabel, { color: theme.text }]}>{step}</Text>
                  </View>
                </Fragment>
              ))}
            </View>
          </>
        ) : Platform.OS === 'android' ? (
          <AddOnAndroid />
        ) : null}
      </ScrollView>
      {Platform.OS === 'ios' && <Grabber />}
    </View>
  );
}

/** Laid out like the ending without Pro: the steps, then the big button where the launcher can add widgets. */
function AddOnAndroid() {
  const theme = useTheme();
  const supported = usePinSupported();
  return (
    <>
      <Text style={[styles.locked, { color: theme.text }]}>{t.widgetAndroid}</Text>
      {supported && (
        <PressableScale
          to={0.97}
          accessibilityRole="button"
          onPress={pinWidget}
          style={[styles.unlock, { backgroundColor: theme.text }]}>
          <Text style={[styles.unlockLabel, { color: theme.bg }]}>{t.widgetAdd}</Text>
        </PressableScale>
      )}
    </>
  );
}

/** Checked as the page opens and again each time the app comes back, since the launcher may have changed. */
function usePinSupported() {
  const [supported, setSupported] = useState(isSupported);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setSupported(isSupported());
    });
    return () => subscription.remove();
  }, []);
  return supported;
}

/** A launcher that declines answers false; the steps above the button already say what to do instead. */
function pinWidget() {
  // Required in a branch the iOS production build drops, so the Android-only library stays out of it.
  if (Platform.OS === 'android') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requestPinWidget } = require('react-native-android-widget') as typeof import('react-native-android-widget');
    requestPinWidget({ widgetName: 'SpendMedium' }).catch((e: unknown) => {
      if (__DEV__) console.warn('Widget pin request failed', e);
    });
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  locked: { fontSize: 15, lineHeight: 20, fontWeight: '500', marginTop: 20, marginHorizontal: 6 },
  unlock: { height: 56, marginTop: 16, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  unlockLabel: { fontSize: 17, lineHeight: 20, fontWeight: '600' },
  howTo: { fontSize: 14, lineHeight: 17, fontWeight: '600', marginTop: 20, marginBottom: 8, paddingHorizontal: 6 },
  card: { borderRadius: 22, overflow: 'hidden' },
  separator: { height: 0.5, marginLeft: 54 },
  step: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 16 },
  number: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  numberLabel: { fontSize: 14, lineHeight: 17, fontWeight: '700' },
  stepLabel: { flex: 1, minWidth: 0, fontSize: 15, lineHeight: 20, fontWeight: '500' },
});
