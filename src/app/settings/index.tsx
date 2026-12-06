import { router, usePreventRemove } from 'expo-router';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountBlock } from '@/components/AccountBlock';
import { useIconSet } from '@/components/CategoryIcon';
import { PressableScale } from '@/components/PressableScale';
import { ProMark } from '@/components/ProMark';
import { Card, Chevron, Grabber, Note, Row, Section } from '@/components/Settings';
import { isBlocking, runBusy, useBusy } from '@/lib/busy';
import { iconSets } from '@/lib/category-sets';
import { deleteAccount } from '@/lib/delete-account';
import { signOut, useUser } from '@/lib/firebase';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { useReduceMotion, useSystemReduceMotion } from '@/lib/motion';
import { setPref, usePrefs } from '@/lib/prefs';
import { usePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

export default function Settings() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useUser();
  const busy = useBusy();
  const blocking = isBlocking(busy);
  const prefs = usePrefs();
  const pro = usePro();
  const iconSet = useIconSet();
  const reduce = useReduceMotion();
  const phoneReduce = useSystemReduceMotion();

  // A sign-in, backup, restore or account deletion keeps the sheet up until it lands.
  usePreventRemove(blocking, () => {});

  const onSignOut = () => {
    signOut().catch(() => {
      haptic.error();
      Alert.alert(t.failed);
    });
  };

  // Dismissing the sign-in dialog ends quietly; any failure leaves the account and gets the alert.
  const onDelete = () => {
    Alert.alert(t.deleteTitle, t.deleteBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () =>
          void runBusy('delete', () =>
            deleteAccount().catch(() => {
              haptic.error();
              Alert.alert(t.failed);
            }),
          ),
      },
    ]);
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          // The iOS page sheet sits below the status bar; the Android modal covers the whole screen.
          paddingTop: (Platform.OS === 'ios' ? 0 : insets.top) + 24,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 34,
        }}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>
          {t.settings}
        </Text>
        <ProCard />
        <AccountBlock user={user} />
        <Section title={t.appearance}>
          <Card>
            {/* Opens without Pro too, so every set can be previewed. */}
            <Row
              icon={{ ios: 'square.grid.2x2.fill', android: 'grid_view' }}
              label={t.iconSet}
              value={iconSets[iconSet].name}
              pro={!pro}
              chevron
              onPress={() => router.push('/settings/icons')}
            />
            {/* Opens without Pro too, so the widget can be previewed. */}
            <Row
              icon={{ ios: 'widget.small', android: 'widgets' }}
              label={t.widget}
              pro={!pro}
              chevron
              onPress={() => router.push('/settings/widget')}
            />
          </Card>
        </Section>
        <Section title={t.hapticsMotion}>
          <Card>
            <Row
              icon={{ ios: 'iphone.radiowaves.left.and.right', android: 'vibration' }}
              label={t.haptics}
              toggle={{ value: prefs.haptics, onChange: (on) => setPref('haptics', on) }}
            />
            <Row
              icon={{ ios: 'figure.run', android: 'directions_run' }}
              label={t.reduceMotion}
              toggle={{
                value: reduce,
                // A choice equal to the phone's setting is cleared, so the app keeps following the phone.
                onChange: (on) => setPref('reduceMotion', on === phoneReduce ? null : on),
              }}
            />
          </Card>
          <Note>{t.motionNote}</Note>
        </Section>
        {user && (
          <Card style={styles.last}>
            <Row
              icon={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout' }}
              label={t.signOut}
              danger
              // Dims during an automatic backup too, like the account rows, though that one does not block.
              disabled={busy !== null}
              onPress={onSignOut}
            />
            <Row
              icon={{ ios: 'person.fill.badge.minus', android: 'person_remove' }}
              label={t.deleteAccount}
              danger
              busy={busy === 'delete'}
              disabled={busy !== null}
              onPress={onDelete}
            />
          </Card>
        )}
      </ScrollView>
      {Platform.OS === 'ios' && <Grabber />}
    </View>
  );
}

/** Opens Spend Pro until it is bought, then only says everything is unlocked. */
function ProCard() {
  const theme = useTheme();
  const pro = usePro();
  const content = (
    <>
      <ProMark size={44} />
      <View style={styles.proText}>
        <Text style={[styles.proTitle, { color: theme.text }]}>Spend Pro</Text>
        <Text style={[styles.proSub, { color: theme.dim }]}>{pro ? t.proUnlocked : t.proPitch}</Text>
      </View>
      {!pro && <Chevron />}
    </>
  );

  if (pro) return <View style={[styles.proCard, { backgroundColor: theme.card }]}>{content}</View>;
  return (
    <PressableScale
      to={0.98}
      accessibilityRole="button"
      onPress={() => router.push('/pro')}
      style={[styles.proCard, { backgroundColor: theme.card }]}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.5, marginHorizontal: 6, marginBottom: 12 },
  proCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  proText: { flex: 1, minWidth: 0, gap: 2 },
  proTitle: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  proSub: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  last: { marginTop: 24 },
});
