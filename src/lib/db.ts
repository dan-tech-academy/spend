import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { addDays, addMonths, pad, ymd } from './i18n';
import { decimals, pinCurrency } from './money';

export type Expense = {
  id: number;
  amount: number;
  category: string;
  note: string;
  date: string;
};

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount INTEGER NOT NULL,
      category TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS expenses_date ON expenses (date);
  `);
}

let version = 0;
const listeners = new Set<() => void>();
function changed() {
  version += 1;
  listeners.forEach((l) => l());
}
/** Calls the listener after every write to the expenses table. */
export function subscribeExpenses(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export async function saveExpense(db: SQLiteDatabase, e: Omit<Expense, 'id'> & { id?: number }) {
  pinCurrency();
  if (e.id) {
    await db.runAsync(
      'UPDATE expenses SET amount = ?, category = ?, note = ?, date = ? WHERE id = ?',
      e.amount, e.category, e.note, e.date, e.id,
    );
  } else {
    await db.runAsync(
      'INSERT INTO expenses (amount, category, note, date) VALUES (?, ?, ?, ?)',
      e.amount, e.category, e.note, e.date,
    );
  }
  changed();
}

export async function deleteExpense(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
  changed();
}

export function countExpenses(db: SQLiteDatabase) {
  return db.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM expenses')?.n ?? 0;
}

export function allExpenses(db: SQLiteDatabase) {
  return db.getAllAsync<Expense>('SELECT * FROM expenses ORDER BY date, id');
}

export async function replaceExpenses(db: SQLiteDatabase, rows: Omit<Expense, 'id'>[]) {
  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync('DELETE FROM expenses');
    const insert = await tx.prepareAsync('INSERT INTO expenses (amount, category, note, date) VALUES (?, ?, ?, ?)');
    try {
      for (const e of rows) await insert.executeAsync(e.amount, e.category, e.note, e.date);
    } finally {
      await insert.finalizeAsync();
    }
  });
  pinCurrency();
  changed();
}

export function getExpense(db: SQLiteDatabase, id: number) {
  return db.getFirstSync<Expense>('SELECT * FROM expenses WHERE id = ?', id);
}

export type MonthData = { expenses: Expense[]; previous: number };

/** Expenses of a month, plus last month's total over the same span of days. */
export function useMonth(month: Date): MonthData | null {
  const db = useSQLiteContext();
  const v = useSyncExternalStore(subscribeExpenses, () => version);
  const [data, setData] = useState<MonthData | null>(null);
  const key = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`;

  useEffect(() => {
    let live = true;
    const now = new Date();
    const current = key === ymd(now).slice(0, 7);
    const prev = ymd(addMonths(month, -1)).slice(0, 7);
    const until = `${prev}-${current ? pad(now.getDate()) : '31'}`;
    Promise.all([
      db.getAllAsync<Expense>(
        'SELECT * FROM expenses WHERE date LIKE ? ORDER BY date DESC, id DESC',
        `${key}-%`,
      ),
      db.getFirstAsync<{ total: number | null }>(
        'SELECT SUM(amount) AS total FROM expenses WHERE date >= ? AND date <= ?',
        `${prev}-01`, until,
      ),
    ]).then(([expenses, row]) => {
      if (live) setData({ expenses, previous: row?.total ?? 0 });
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, key, v]);

  return data;
}

/** Development only: fills the last three months with sample expenses. */
export async function seed(db: SQLiteDatabase) {
  const unit = decimals === 0 ? 1000 : 100;
  const range: Record<string, [number, number]> = {
    food: [35, 180], coffee: [25, 65], transport: [15, 120], shopping: [150, 900], home: [200, 600],
    bills: [120, 700], health: [80, 400], fun: [60, 300], learn: [100, 500], other: [20, 150],
  };
  const weights = ['food', 'food', 'food', 'coffee', 'coffee', 'transport', 'transport', 'shopping', 'fun', 'bills', 'home', 'health', 'learn', 'other'];
  const today = new Date();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM expenses');
    for (let i = 75; i >= 0; i--) {
      const date = ymd(addDays(today, -i));
      const count = Math.floor(Math.random() * 4);
      for (let j = 0; j < count; j++) {
        const id = weights[Math.floor(Math.random() * weights.length)];
        const [lo, hi] = range[id];
        const amount = Math.round(lo + Math.random() * (hi - lo)) * unit;
        await db.runAsync(
          'INSERT INTO expenses (amount, category, note, date) VALUES (?, ?, ?, ?)',
          decimals === 0 ? amount : Math.round(amount / 25), id, '', date,
        );
      }
    }
  });
  changed();
}
