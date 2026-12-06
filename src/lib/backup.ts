import { reloadAppAsync } from 'expo';
import type { SQLiteDatabase } from 'expo-sqlite';
import { collection, doc, type DocumentData, getDoc, getDocs, getFirestore, writeBatch } from 'firebase/firestore/lite';
import { useSyncExternalStore } from 'react';

import { allExpenses, replaceExpenses } from './db';
import { currentUser, firebaseApp } from './firebase';
import { currency, setCurrency } from './money';
import { installId, setCloudSync } from './prefs';

/** Firestore documents are capped at 1 MiB, so the JSON is split into parts. */
const PART = 200_000;

export type BackupInfo = { at: number; count: number };

/** The users/{uid} document. device is the install that wrote it; backups made before it was added lack it. */
export type BackupMeta = BackupInfo & { parts: number; currency: string; device?: string };

function refs() {
  const user = currentUser();
  if (!user) throw new Error('Not signed in');
  const meta = doc(getFirestore(firebaseApp()), 'users', user.uid);
  return { user, meta, parts: collection(meta, 'backup') };
}

/** Another writer may share users/{uid}, so only a document with both fields counts as a backup. */
function readMeta(data: DocumentData | undefined): BackupMeta | null {
  if (typeof data?.at !== 'number' || !(data.parts >= 1)) return null;
  return { at: data.at, count: data.count, parts: data.parts, currency: data.currency, device: data.device };
}

/** What the cloud holds for one account; info is null when it holds no backup. */
export type CloudBackup = { uid: string; info: BackupInfo | null };

let known: CloudBackup | null = null;
const listeners = new Set<() => void>();

/**
 * The Restore tile and the Automatic backup page read this one copy, so they always agree.
 * null forgets it, as signing out does; a reply about an account no longer signed in is dropped.
 */
export function setBackupInfo(value: CloudBackup | null) {
  if (value && currentUser()?.uid !== value.uid) return;
  known = value;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The account's backup: undefined until loaded, null when the cloud holds none. */
export function useBackupInfo(uid: string | null) {
  const value = useSyncExternalStore(subscribe, () => known);
  return value !== null && value.uid === uid ? value.info : undefined;
}

export async function loadBackupInfo() {
  const { user, meta } = refs();
  const found = readMeta((await getDoc(meta)).data());
  const info = found && { at: found.at, count: found.count };
  setBackupInfo({ uid: user.uid, info });
  return info;
}

type BackupOptions = {
  /**
   * Reads the cloud copy first and writes only if this agrees. Manual backups pass none:
   * they are deliberate, and skip the extra read.
   */
  guard?: (cloud: { uid: string; meta: BackupMeta | null }) => boolean;
  /** Turns false once an automatic run has lost its lock; such a run neither writes nor records anything. */
  isCurrent?: () => boolean;
};

/** Resolves to null when nothing was written: the phone has no expenses, the guard said no, or the run timed out. */
export async function backup(
  db: SQLiteDatabase,
  { guard, isCurrent = () => true }: BackupOptions = {},
): Promise<BackupInfo | null> {
  const { user, meta, parts } = refs();
  const expenses = await allExpenses(db);
  // An empty phone never replaces a backup, so a new phone cannot wipe the cloud copy.
  if (expenses.length === 0) return null;
  // A token outlives an account deleted on another phone by up to an hour; refreshing it fails instead.
  await user.getIdToken(true);
  if (guard && !guard({ uid: user.uid, meta: readMeta((await getDoc(meta)).data()) })) return null;
  // Escaped to ASCII so a part boundary can never split a surrogate pair.
  const json = JSON.stringify(expenses.map((e) => [e.amount, e.category, e.note, e.date])).replace(
    /[\u0080-\uffff]/g,
    (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
  const chunks = Array.from({ length: Math.max(1, Math.ceil(json.length / PART)) }, (_, i) =>
    json.slice(i * PART, (i + 1) * PART),
  );
  const old = await getDocs(parts);
  const info = { at: Date.now(), count: expenses.length };
  const batch = writeBatch(meta.firestore);
  old.docs.filter((d) => Number(d.id) >= chunks.length).forEach((d) => batch.delete(d.ref));
  chunks.forEach((data, i) => batch.set(doc(parts, `${i}`), { data, at: info.at }));
  batch.set(meta, { ...info, parts: chunks.length, currency, device: installId() } satisfies BackupMeta);
  // A run that timed out leaves the cloud to the task holding the lock now.
  if (!isCurrent()) return null;
  await batch.commit();
  // The meta names this install, so a write left unrecorded here still passes the guard next time.
  if (!isCurrent()) return info;
  setCloudSync({ uid: user.uid, at: info.at });
  setBackupInfo({ uid: user.uid, info });
  return info;
}

/**
 * Deletes the account's cloud backup, which needs no Pro, so any account can be deleted.
 * Parts go by id because listing them needs Pro; backup() drops surplus parts in the batch
 * that writes the meta, so meta.parts names every part there is.
 */
export async function deleteBackup() {
  const { meta, parts } = refs();
  const snap = await getDoc(meta);
  // Parts are only ever written together with the meta, so without it there is nothing to delete.
  if (!snap.exists()) return;
  const found = readMeta(snap.data());
  const batch = writeBatch(meta.firestore);
  for (let i = 0; i < (found?.parts ?? 0); i++) batch.delete(doc(parts, `${i}`));
  batch.delete(meta);
  await batch.commit();
}

/** Replaces every local expense with the backup. Fails when the cloud holds none. */
export async function restore(db: SQLiteDatabase) {
  const { user, meta, parts } = refs();
  const info = readMeta((await getDoc(meta)).data());
  if (!info) {
    setBackupInfo({ uid: user.uid, info: null });
    throw new Error('No backup');
  }
  const docs = await getDocs(parts);
  const byId = new Map(docs.docs.map((d) => [d.id, d.data() as { data: string; at: number }]));
  const chunks = Array.from({ length: info.parts }, (_, i) => byId.get(`${i}`));
  // Parts from another backup mean one was written between the two reads.
  if (chunks.some((c) => c?.at !== info.at)) throw new Error('Backup changed while reading');
  const json = chunks.map((c) => c?.data).join('');
  const rows = JSON.parse(json) as [number, string, string, string][];
  if (rows.length !== info.count) throw new Error('Backup is incomplete');
  await replaceExpenses(db, rows.map(([amount, category, note, date]) => ({ amount, category, note, date })));
  // Recorded now: a currency change reloads the app, and nothing after the reload runs.
  setCloudSync({ uid: user.uid, at: info.at });
  setBackupInfo({ uid: user.uid, info: { at: info.at, count: info.count } });
  if (info.currency !== currency) {
    setCurrency(info.currency);
    await reloadAppAsync();
  }
}
