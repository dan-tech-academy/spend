import * as Haptics from 'expo-haptics';
import { router, usePreventRemove } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { PressableScale } from '@/components/PressableScale';
import { countExpenses } from '@/lib/db';
import { backup, type BackupInfo, backupInfo, restore } from '@/lib/backup';
import { hasClaim, signInWithApple, signInWithGoogle, signOut, useUser } from '@/lib/firebase';
import { stampLabel, t } from '@/lib/i18n';
import { PRO, usePro } from '@/lib/pro';
import { useTheme } from '@/lib/theme';

type Busy = 'apple' | 'google' | 'backup' | 'restore' | null;

export default function Account() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const user = useUser();
  const pro = usePro();
  const [busy, setBusy] = useState<Busy>(null);
  const [loaded, setLoaded] = useState<{ uid: string; info: BackupInfo | null } | null>(null);
  const [local, setLocal] = useState(() => countExpenses(db));
  const uid = user?.uid;

  // A restore replaces every expense, so the sheet stays up until it lands.
  usePreventRemove(busy === 'backup' || busy === 'restore', () => {});
  const info = loaded && loaded.uid === uid ? loaded.info : undefined;

  useEffect(() => {
    if (!uid) return;
    let live = true;
    // The backup is readable only once the account carries the Pro claim.
    (pro ? hasClaim(PRO) : Promise.resolve(false))
      .then((ok) => (ok ? backupInfo() : null))
      .then((i) => live && setLoaded({ uid, info: i }))
      .catch(() => live && setLoaded({ uid, info: null }));
    return () => {
      live = false;
    };
  }, [uid, pro]);

  const run = async (kind: Exclude<Busy, null>, task: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(kind);
    try {
      const ok = await task();
      if (ok !== false) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t.failed);
    } finally {
      setBusy(null);
    }
  };

  const confirmRestore = () =>
    Alert.alert(t.restoreTitle, undefined, [
      { text: t.cancel, style: 'cancel' },
      { text: t.restore, style: 'destructive', onPress: () =>
          run('restore', async () => {
            const ok = await restore(db);
            setLocal(countExpenses(db));
            return ok;
          }),
      },
    ]);

  const spinner = (kind: Busy, color: string) => (busy === kind ? <ActivityIndicator color={color} /> : null);

  return (
    <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
      {user ? (
        <Animated.View key="in" entering={FadeIn.duration(240)} exiting={FadeOut.duration(160)} layout={LinearTransition}>
          <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
            {user.displayName ?? user.email ?? ''}
          </Text>
          <Animated.Text
            key={info === undefined ? 'loading' : (info?.at ?? 'none')}
            entering={FadeIn.duration(240)}
            style={[styles.status, { color: theme.dim }]}>
            {info === undefined ? ' ' : info ? `${stampLabel(info.at)}   ${info.count} ${t.expenses}` : t.noBackup}
          </Animated.Text>

          <PressableScale
            to={0.97}
            disabled={local === 0 || (busy !== null && busy !== 'backup')}
            onPress={() =>
              pro ? run('backup', async () => {
                    if (!uid) return;
                    if (!(await hasClaim(PRO))) throw new Error('Pro claim missing');
                    setLoaded({ uid, info: await backup(db) });
                  }) : router.push('/pro')
            }
            style={[styles.button, { backgroundColor: theme.text }]}>
            {spinner('backup', theme.bg) ?? <Text style={[styles.label, { color: theme.bg }]}>{t.backup}</Text>}
          </PressableScale>
          <PressableScale
            to={0.97}
            disabled={!info || (busy !== null && busy !== 'restore')}
            onPress={pro ? confirmRestore : () => router.push('/pro')}
            style={[styles.button, { backgroundColor: theme.fill }]}>
            {spinner('restore', theme.text) ?? <Text style={[styles.label, { color: theme.text }]}>{t.restore}</Text>}
          </PressableScale>
          <PressableScale disabled={busy !== null} onPress={() => signOut()} style={styles.plain}>
            <Text style={[styles.label, { color: theme.dim }]}>{t.signOut}</Text>
          </PressableScale>
        </Animated.View>
      ) : (
        <Animated.View key="out" entering={FadeIn.duration(240)} exiting={FadeOut.duration(160)} layout={LinearTransition}>
          {Platform.OS === 'ios' && (
            <PressableScale
              to={0.97}
              disabled={busy !== null && busy !== 'apple'}
              onPress={() => run('apple', signInWithApple)}
              style={[styles.button, { backgroundColor: theme.text }]}>
              {spinner('apple', theme.bg) ?? (
                <>
                  <Icon ios="apple.logo" android="account_circle" size={18} color={theme.bg} />
                  <Text style={[styles.label, { color: theme.bg }]}>{t.apple}</Text>
                </>
              )}
            </PressableScale>
          )}
          <PressableScale
            to={0.97}
            disabled={busy !== null && busy !== 'google'}
            onPress={() => run('google', signInWithGoogle)}
            style={[styles.button, { backgroundColor: theme.fill }]}>
            {spinner('google', theme.text) ?? <Text style={[styles.label, { color: theme.text }]}>{t.google}</Text>}
          </PressableScale>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingTop: 40, paddingHorizontal: 20 },
  name: { fontSize: 24, fontWeight: '700', letterSpacing: -0.4, textAlign: 'center' },
  status: { fontSize: 15, fontWeight: '500', textAlign: 'center', marginTop: 6, marginBottom: 20, height: 20 },
  button: {
    height: 56,
    borderRadius: 28,
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plain: { height: 48, marginTop: 6, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 17, fontWeight: '600' },
});
