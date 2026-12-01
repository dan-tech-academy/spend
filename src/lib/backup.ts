import { reloadAppAsync } from 'expo';
import type { SQLiteDatabase } from 'expo-sqlite';
import { collection, doc, getDoc, getDocs, getFirestore, writeBatch } from 'firebase/firestore/lite';

import { allExpenses, replaceExpenses } from './db';
import { currentUser, firebaseApp } from './firebase';
import { currency, setCurrency } from './money';

/** Firestore documents are capped at 1 MiB, so the JSON is split into parts. */
const PART = 200_000;

export type BackupInfo = { at: number; count: number };

type Meta = BackupInfo & { parts: number; currency: string };

function refs() {
  const user = currentUser();
  if (!user) throw new Error('Not signed in');
  const meta = doc(getFirestore(firebaseApp()), 'users', user.uid);
  return { meta, parts: collection(meta, 'backup') };
}

export async function backupInfo(): Promise<BackupInfo | null> {
  const snap = await getDoc(refs().meta);
  const meta = snap.data() as Meta | undefined;
  return meta ? { at: meta.at, count: meta.count } : null;
}

export async function backup(db: SQLiteDatabase): Promise<BackupInfo> {
  const { meta, parts } = refs();
  const expenses = await allExpenses(db);
  const json = JSON.stringify(expenses.map((e) => [e.amount, e.category, e.note, e.date]));
  const chunks = Array.from({ length: Math.max(1, Math.ceil(json.length / PART)) }, (_, i) =>
    json.slice(i * PART, (i + 1) * PART),
  );
  const old = await getDocs(parts);
  const info = { at: Date.now(), count: expenses.length };
  const batch = writeBatch(meta.firestore);
  old.docs.slice(chunks.length).forEach((d) => batch.delete(d.ref));
  chunks.forEach((data, i) => batch.set(doc(parts, `${i}`), { data }));
  batch.set(meta, { ...info, parts: chunks.length, currency } satisfies Meta);
  await batch.commit();
  return info;
}

/** Replaces every local expense with the backup. Resolves to false when there is none. */
export async function restore(db: SQLiteDatabase) {
  const { meta, parts } = refs();
  const snap = await getDoc(meta);
  const info = snap.data() as Meta | undefined;
  if (!info) return false;
  const docs = await getDocs(parts);
  const byId = new Map(docs.docs.map((d) => [d.id, d.data().data as string]));
  const json = Array.from({ length: info.parts }, (_, i) => byId.get(`${i}`) ?? '').join('');
  const rows = JSON.parse(json) as [number, string, string, string][];
  if (rows.length !== info.count) throw new Error('Backup is incomplete');
  await replaceExpenses(db, rows.map(([amount, category, note, date]) => ({ amount, category, note, date })));
  if (info.currency !== currency) {
    setCurrency(info.currency);
    await reloadAppAsync();
  }
  return true;
}
