import { getLocales } from 'expo-localization';
import type { SQLiteDatabase } from 'expo-sqlite';

import { addDays, addMonths, localeTag, monthLabel, t, ymd } from './i18n';
import { currencySymbol, formatMoney } from './money';
import { isPro } from './pro';

/** What the app reads once per update; propsAt turns it into what the widget shows on any later day. */
export type WidgetSource = {
  pro: boolean;
  /** 'YYYY-MM' when it was read. */
  month: string;
  /** In the currency's minor unit. */
  monthTotal: number;
  /** The last 7 days, keyed 'YYYY-MM-DD'. */
  perDay: Record<string, number>;
};

/** A formatted amount split around the currency symbol, so the widget draws the symbol smaller. */
export type Amount = { lead: string; num: string; trail: string };

/** Everything the widget draws; it can format nothing itself. */
export type WidgetProps = {
  pro: boolean;
  /** monthLabel of the entry's own date. */
  month: string;
  total: Amount;
  today: Amount;
  /** The month total is 0. */
  empty: boolean;
  /** 7 heights from 4 to 62, today last. */
  bars: number[];
  /** 7 weekday labels, today last. */
  days: string[];
  todayLabel: string;
  unlock: string;
};

/** One signature for every platform's widget module, so callers import it without a platform check. */
export type UpdateWidgets = (db: SQLiteDatabase) => Promise<void>;

const BAR_MIN = 4;
const BAR_RANGE = 58;

/** Shapes for the locked widget; they stand for no data. SpendWidget.tsx repeats them in its initial props. */
const lockedBars = [62, 45.8, 56.1, 4, 43.3, 12.3, 29.3];
const noAmount: Amount = { lead: '', num: '', trail: '' };

// Same language test as i18n.ts.
const vi = getLocales()[0]?.languageCode === 'vi';
const weekdayFmt = new Intl.DateTimeFormat(localeTag, { weekday: 'narrow' });

function weekday(d: Date) {
  if (vi) return d.getDay() === 0 ? 'CN' : `T${d.getDay() + 1}`;
  return weekdayFmt.format(d);
}

/** lead + num + trail always gives back the formatted string; the spacing goes with the symbol. */
function amount(minor: number): Amount {
  const text = formatMoney(minor);
  const at = text.indexOf(currencySymbol);
  if (at < 0) return { lead: '', num: text, trail: '' };
  const end = at + currencySymbol.length;
  if (text.slice(0, at).trim() === '') {
    const start = text.length - text.slice(end).trimStart().length;
    return { lead: text.slice(0, start), num: text.slice(start), trail: '' };
  }
  const num = text.slice(0, at).trimEnd();
  return { lead: '', num, trail: text.slice(num.length) };
}

/**
 * Reads what the widget needs. Without Pro nothing is read, so the snapshot the widget keeps in the
 * shared App Group holds no amounts.
 */
export async function loadWidgetSource(db: SQLiteDatabase): Promise<WidgetSource> {
  const now = new Date();
  const month = ymd(now).slice(0, 7);
  if (!isPro()) return { pro: false, month, monthTotal: 0, perDay: {} };
  // Date ranges rather than LIKE, so both queries use the expenses_date index.
  const [days, row] = await Promise.all([
    db.getAllAsync<{ date: string; total: number }>(
      'SELECT date, SUM(amount) AS total FROM expenses WHERE date >= ? GROUP BY date',
      ymd(addDays(now, -6)),
    ),
    db.getFirstAsync<{ total: number | null }>(
      'SELECT SUM(amount) AS total FROM expenses WHERE date >= ? AND date < ?',
      `${month}-01`,
      ymd(addMonths(now, 1)),
    ),
  ]);
  return {
    pro: true,
    month,
    monthTotal: row?.total ?? 0,
    perDay: Object.fromEntries(days.map((d) => [d.date, d.total])),
  };
}

/**
 * The widget as it should look on `date`, any day from the read onwards: days after the read have no
 * expenses yet, and a new month starts from 0. Every date-dependent string uses `date` itself.
 */
export function propsAt(source: WidgetSource, date: Date): WidgetProps {
  const week = Array.from({ length: 7 }, (_, i) => addDays(date, i - 6));
  const shared = {
    pro: source.pro,
    month: monthLabel(date, date),
    days: week.map(weekday),
    todayLabel: t.today,
    unlock: t.widgetUnlock,
  };
  if (!source.pro) return { ...shared, total: noAmount, today: noAmount, empty: true, bars: lockedBars };

  const values = week.map((d) => source.perDay[ymd(d)] ?? 0);
  const max = Math.max(1, ...values);
  const total = ymd(date).slice(0, 7) === source.month ? source.monthTotal : 0;
  return {
    ...shared,
    total: amount(total),
    today: amount(values[6]),
    empty: total === 0,
    bars: values.map((v) => Math.round((BAR_MIN + (v / max) * BAR_RANGE) * 10) / 10),
  };
}
