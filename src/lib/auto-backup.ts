import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { backup, type BackupMeta, setBackupInfo } from './backup';
import { getBusy, runBusy } from './busy';
import { configured, currentUser, onUser } from './firebase';
import { addDays, t, ymd } from './i18n';
import { type AutoBackupId, type CloudSync, cloudSync, getPrefs, installId } from './prefs';
import { isPro } from './pro';

const HOUR = 3_600_000;

/** How the Automatic backup row and page name each schedule. */
export const scheduleLabels: Record<AutoBackupId, string> = {
  '12h': t.every12h,
  day: t.daily,
  week: t.weekly,
  off: t.off,
};

/**
 * Whether a backup is due, given the last one this phone made for the account (null for none).
 * Daily and weekly count calendar days on this phone, so opening the app at about the same hour
 * each day never pushes the schedule back. A last backup in the future means the clock was set
 * back; it counts as due, or backups would stop until the clock caught up.
 */
export function isDue(freq: AutoBackupId, last: number | null, now: number) {
  if (freq === 'off') return false;
  if (last === null || last > now) return true;
  if (freq === '12h') return now - last >= 12 * HOUR;
  const today = ymd(new Date(now));
  if (freq === 'day') return ymd(new Date(last)) < today;
  return ymd(addDays(new Date(last), 7)) <= today;
}

type OverwriteCheck = {
  uid: string;
  /** The cloud backup this install last wrote or restored, for any account. */
  sync: CloudSync | null;
  /** The account's cloud backup, or null when the cloud holds none. */
  meta: Pick<BackupMeta, 'at' | 'device'> | null;
  installId: string;
};

/**
 * Whether an automatic backup may replace the account's cloud copy. It may only replace the copy
 * this install wrote or restored last, and fill an empty cloud only if this phone's data has not
 * been synced with another account.
 */
export function canOverwrite({ uid, sync, meta, installId: install }: OverwriteCheck) {
  if (sync !== null && sync.uid !== uid) return false;
  if (meta === null) return true;
  if (sync === null) return false;
  // The install id also covers a write that reached the server while its reply was lost.
  return meta.at === sync.at || meta.device === install;
}

/**
 * The account and sync record of the last run the guard turned down. Until either changes, a run would be
 * turned down again, so it is skipped for the rest of this JS session rather than read the cloud on every
 * open and close. A manual backup or restore, a sign-in, or the next launch lets runs check again.
 */
let refused: string | null = null;

/** Backs up if the schedule says so. Nobody asked for this run, so every skip and failure is silent. */
export async function runAutoBackup(db: SQLiteDatabase) {
  try {
    const freq = getPrefs().autoBackup;
    if (freq === 'off' || !configured || !isPro()) return;
    const uid = currentUser()?.uid;
    if (!uid) return;
    const sync = cloudSync();
    if (!isDue(freq, sync?.uid === uid ? sync.at : null, Date.now())) return;
    const key = `${uid} ${sync?.uid ?? ''} ${sync?.at ?? ''}`;
    if (refused === key) return;
    // Checked in the same tick that takes the lock, so a run never queues behind another task.
    if (getBusy() !== null) return;
    await runBusy('auto', (isCurrent) =>
      backup(db, {
        guard: ({ uid: owner, meta }) => {
          const ok = canOverwrite({ uid: owner, sync: cloudSync(), meta, installId: installId() });
          if (!ok) refused = key;
          return ok;
        },
        isCurrent,
      }),
    );
  } catch (e) {
    if (__DEV__) console.warn('Automatic backup failed', e);
  }
}

/** Whether this JS session has had its first account report. */
let heard = false;

/** Checks the schedule as the app is opened or left. Renders nothing; it needs SQLiteProvider above it. */
export function AutoBackup() {
  const db = useSQLiteContext();

  useEffect(() => {
    const offUser = onUser((uid) => {
      // Every sign-out, from Settings or a lost session, forgets the account's backup.
      if (!uid) setBackupInfo(null);
      if (heard) return;
      heard = true;
      // A launch with a saved session fires no AppState change, so this report stands in for it.
      // A sign-in later on is skipped: Pro is not known yet, and the person may be about to restore.
      if (uid) void runAutoBackup(db);
    });
    // 'inactive' is skipped: iOS also reports it for the app switcher and incoming calls.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' || state === 'background') void runAutoBackup(db);
    });
    return () => {
      offUser();
      subscription.remove();
    };
  }, [db]);

  return null;
}
