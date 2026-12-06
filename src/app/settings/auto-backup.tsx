import { router } from 'expo-router';
import { Fragment } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressableScale } from '@/components/PressableScale';
import { Grabber, Note, PageHeader, Radio } from '@/components/Settings';
import { scheduleLabels } from '@/lib/auto-backup';
import { useBackupInfo } from '@/lib/backup';
import { useUser } from '@/lib/firebase';
import { interpolate, stampLabel, t } from '@/lib/i18n';
import { type AutoBackupId, setPref, usePrefs } from '@/lib/prefs';
import { useTheme } from '@/lib/theme';

const order: readonly AutoBackupId[] = ['12h', 'day', 'week', 'off'];

/** Picks the schedule; a pick saves it and goes back to Settings. */
export default function AutoBackupPage() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useUser();
  const { autoBackup } = usePrefs();
  // The time of the cloud copy, which is what the person cares about, rather than this phone's last run.
  const info = useBackupInfo(user?.uid ?? null);
  const last =
    info === undefined ? null : info ? interpolate(t.lastBackup, { time: stampLabel(info.at) }) : `${t.noBackup}.`;

  const pick = (id: AutoBackupId) => {
    setPref('autoBackup', id);
    router.back();
  };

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
        <PageHeader title={t.autoBackup} />
        <View accessibilityRole="radiogroup" style={[styles.card, { backgroundColor: theme.card }]}>
          {order.map((id, i) => (
            <Fragment key={id}>
              {i > 0 && <View style={[styles.separator, { backgroundColor: theme.hairline }]} />}
              {/* PressableScale plays the tap haptic. */}
              <PressableScale
                to={0.98}
                accessibilityRole="radio"
                accessibilityState={{ checked: id === autoBackup }}
                onPress={() => pick(id)}
                style={styles.row}>
                <Text numberOfLines={1} style={[styles.label, { color: theme.text }]}>
                  {scheduleLabels[id]}
                </Text>
                <Radio selected={id === autoBackup} />
              </PressableScale>
            </Fragment>
          ))}
        </View>
        <Note>{last ? `${last} ${t.autoNote}` : t.autoNote}</Note>
        <Note>{t.autoSkip}</Note>
      </ScrollView>
      {Platform.OS === 'ios' && <Grabber />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  card: { borderRadius: 22, overflow: 'hidden' },
  separator: { height: 0.5, marginLeft: 16 },
  row: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  label: { flex: 1, minWidth: 0, fontSize: 16, lineHeight: 20, fontWeight: '500' },
});
