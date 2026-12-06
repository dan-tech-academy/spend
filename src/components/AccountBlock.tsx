import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, LayoutAnimationConfig } from 'react-native-reanimated';

import { scheduleLabels } from '@/lib/auto-backup';
import { backup, loadBackupInfo, restore, useBackupInfo } from '@/lib/backup';
import { type BusyKind, isBlocking, runBusy, useBusy } from '@/lib/busy';
import { countExpenses } from '@/lib/db';
import { hasClaim, signInWithApple, signInWithGoogle, type UserSnapshot } from '@/lib/firebase';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { usePrefs } from '@/lib/prefs';
import { PRO, usePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { PressableScale } from './PressableScale';
import { Card, Row, Section, SplitRow } from './Settings';

/**
 * Runs an account task under the shared lock. A task resolving to false was dismissed
 * by the person, so it ends quietly; a failure gets an error haptic and the alert.
 */
function run(kind: BusyKind, task: () => Promise<unknown>) {
  return runBusy(kind, async () => {
    try {
      const ok = await task();
      if (ok !== false) haptic.success();
    } catch {
      haptic.error();
      Alert.alert(t.failed);
    }
  });
}

/** Apple (iOS only) and Google sign-in: the running button spins and the other one dims. */
export function SignInButtons() {
  const theme = useTheme();
  const busy = useBusy();
  const blocking = isBlocking(busy);

  return (
    <View style={styles.buttons}>
      {Platform.OS === 'ios' && (
        <PressableScale
          to={0.97}
          accessibilityRole="button"
          accessibilityLabel={t.apple}
          disabled={blocking && busy !== 'apple'}
          onPress={() => run('apple', signInWithApple)}
          style={[styles.button, { backgroundColor: theme.text }]}>
          {busy === 'apple' ? (
            <ActivityIndicator color={theme.bg} />
          ) : (
            <>
              <Icon ios="apple.logo" android="account_circle" size={18} color={theme.bg} />
              <Text style={[styles.buttonLabel, { color: theme.bg }]}>{t.apple}</Text>
            </>
          )}
        </PressableScale>
      )}
      <PressableScale
        to={0.97}
        accessibilityRole="button"
        accessibilityLabel={t.google}
        disabled={blocking && busy !== 'google'}
        onPress={() => run('google', signInWithGoogle)}
        style={[styles.button, { backgroundColor: theme.fill }]}>
        {busy === 'google' ? (
          <ActivityIndicator color={theme.text} />
        ) : (
          <Text style={[styles.buttonLabel, { color: theme.text }]}>{t.google}</Text>
        )}
      </PressableScale>
    </View>
  );
}

/** The Account and backup group of Settings: sign-in, or the profile with backup and restore. */
export function AccountBlock({ user }: { user: UserSnapshot | null }) {
  return (
    <Section title={t.accountBackup}>
      {/* Fades only when the account changes, not when the sheet opens. */}
      <LayoutAnimationConfig skipEntering>
        <Animated.View key={user ? 'in' : 'out'} entering={FadeIn.duration(240)}>
          {user ? <SignedIn user={user} /> : <SignedOut />}
        </Animated.View>
      </LayoutAnimationConfig>
    </Section>
  );
}

function SignedOut() {
  const theme = useTheme();
  return (
    <View style={[styles.signIn, { backgroundColor: theme.card }]}>
      <Text style={[styles.pitch, { color: theme.dim }]}>{t.signInPitch}</Text>
      <SignInButtons />
    </View>
  );
}

function providerLabel(providerId: string | null) {
  if (providerId === 'apple.com') return t.signedInApple;
  if (providerId === 'google.com') return t.signedInGoogle;
  return null;
}

function SignedIn({ user }: { user: UserSnapshot }) {
  const theme = useTheme();
  const db = useSQLiteContext();
  const pro = usePro();
  const busy = useBusy();
  const { autoBackup } = usePrefs();
  const [local, setLocal] = useState(() => countExpenses(db));
  const { uid } = user;
  const info = useBackupInfo(uid);
  // An automatic backup is not blocking, yet the rows still dim while it runs.
  const running = busy !== null;

  useEffect(() => {
    if (!pro) return;
    // The backup is readable only once the account carries the Pro claim. Until it loads, Restore stays off.
    hasClaim(PRO)
      .then((ok) => (ok ? loadBackupInfo() : null))
      .catch(() => {});
  }, [uid, pro]);

  // Without a name the email leads; without either, the provider does and the second line goes.
  const provider = providerLabel(user.providerId);
  const name = user.displayName?.trim() || user.email?.trim() || null;

  const onBackup = () => {
    if (!pro) {
      router.push('/pro');
      return;
    }
    void run('backup', async () => {
      if (!(await hasClaim(PRO))) throw new Error('Pro claim missing');
      // null means the phone had nothing to back up, which the disabled tile normally rules out.
      return (await backup(db)) !== null;
    });
  };

  const onRestore = () => {
    if (!pro) {
      router.push('/pro');
      return;
    }
    Alert.alert(t.restoreTitle, undefined, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.restore,
        style: 'destructive',
        onPress: () =>
          void run('restore', async () => {
            await restore(db);
            setLocal(countExpenses(db));
          }),
      },
    ]);
  };

  return (
    <Card>
      <View style={styles.profile}>
        <Avatar user={user} size={40} />
        <View style={styles.profileText}>
          <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {name ?? provider ?? ''}
          </Text>
          {name && provider ? (
            <Text numberOfLines={1} style={[styles.provider, { color: theme.dim }]}>
              {provider}
            </Text>
          ) : null}
        </View>
      </View>
      <SplitRow
        tiles={[
          {
            icon: { ios: 'icloud.and.arrow.up.fill', android: 'cloud_upload' },
            label: t.backup,
            pro: !pro,
            // An automatic backup spins here too. A tap meanwhile queues a manual one behind it.
            busy: busy === 'backup' || busy === 'auto',
            // Without Pro both tiles stay tappable and open Spend Pro.
            disabled: (pro && local === 0) || (running && busy !== 'backup' && busy !== 'auto'),
            onPress: onBackup,
          },
          {
            icon: { ios: 'icloud.and.arrow.down.fill', android: 'cloud_download' },
            label: t.restore,
            pro: !pro,
            busy: busy === 'restore',
            disabled: (pro && !info) || (running && busy !== 'restore'),
            onPress: onRestore,
          },
        ]}
      />
      {/* Without Pro it shows Off and opens Spend Pro. */}
      <Row
        icon={{ ios: 'clock.arrow.circlepath', android: 'update' }}
        label={t.autoBackup}
        value={pro ? scheduleLabels[autoBackup] : t.off}
        pro={!pro}
        chevron
        disabled={running}
        onPress={() => router.push(pro ? '/settings/auto-backup' : '/pro')}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  signIn: { padding: 16, borderRadius: 22 },
  pitch: { fontSize: 15, lineHeight: 20, fontWeight: '500', marginBottom: 14 },
  buttons: { gap: 8 },
  button: {
    height: 56,
    borderRadius: 28,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 17, lineHeight: 20, fontWeight: '600' },
  profile: { height: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  profileText: { flex: 1, minWidth: 0, gap: 1 },
  name: { fontSize: 16, lineHeight: 20, fontWeight: '600' },
  provider: { fontSize: 13, lineHeight: 17, fontWeight: '500' },
});
