import * as Crypto from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

export type IconSetId = 'def' | 'viet' | 'soft' | 'emoji';
export type AutoBackupId = '12h' | 'day' | 'week' | 'off';

export type Prefs = {
  iconSet: IconSetId;
  autoBackup: AutoBackupId;
  haptics: boolean;
  /** null follows the phone's setting. */
  reduceMotion: boolean | null;
};

const iconSets: readonly IconSetId[] = ['def', 'viet', 'soft', 'emoji'];
const autoBackups: readonly AutoBackupId[] = ['12h', 'day', 'week', 'off'];

/** A stored value outside the known options falls back to the default. */
function oneOf<T extends string>(raw: string | null, options: readonly T[], fallback: T): T {
  return options.find((o) => o === raw) ?? fallback;
}

function load(): Prefs {
  const motion = Storage.getItemSync('reduceMotion');
  return {
    iconSet: oneOf(Storage.getItemSync('iconSet'), iconSets, 'def'),
    autoBackup: oneOf(Storage.getItemSync('autoBackup'), autoBackups, 'day'),
    haptics: Storage.getItemSync('haptics') !== '0',
    reduceMotion: motion === '1' ? true : motion === '0' ? false : null,
  };
}

/** How each pref is stored; null removes the key so the default applies. */
const encode: { [K in keyof Prefs]: (value: Prefs[K]) => string | null } = {
  iconSet: (v) => v,
  autoBackup: (v) => v,
  haptics: (v) => (v ? null : '0'),
  reduceMotion: (v) => (v === null ? null : v ? '1' : '0'),
};

let prefs = load();
const listeners = new Set<() => void>();

export function getPrefs() {
  return prefs;
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  if (prefs[key] === value) return;
  const stored = encode[key](value);
  if (stored === null) Storage.removeItemSync(key);
  else Storage.setItemSync(key, stored);
  prefs = { ...prefs, [key]: value };
  listeners.forEach((l) => l());
}

export function usePrefs() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => prefs,
  );
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Created once per install, so a reinstall counts as a new phone. */
export function installId() {
  const stored = Storage.getItemSync('installId');
  if (stored && UUID.test(stored)) return stored;
  const id = Crypto.randomUUID();
  Storage.setItemSync('installId', id);
  return id;
}

/** The cloud backup this install last wrote or restored, for any account. */
export type CloudSync = { uid: string; at: number };

export function cloudSync(): CloudSync | null {
  const raw = Storage.getItemSync('cloudSync');
  if (!raw) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null || !('uid' in value) || !('at' in value)) return null;
  const { uid, at } = value;
  return typeof uid === 'string' && uid !== '' && typeof at === 'number' && Number.isFinite(at) ? { uid, at } : null;
}

/** It describes the data on this phone, so signing out keeps it. */
export function setCloudSync(sync: CloudSync | null) {
  if (sync) Storage.setItemSync('cloudSync', JSON.stringify({ uid: sync.uid, at: sync.at }));
  else Storage.removeItemSync('cloudSync');
}
