import { getLocales } from 'expo-localization';
import Storage from 'expo-sqlite/kv-store';

import { localeTag } from './i18n';

export const currency = Storage.getItemSync('currency') ?? getLocales()[0]?.currencyCode ?? 'USD';

/** Stored amounts are in this currency's minor unit, so it is fixed once an expense exists. */
export function pinCurrency() {
  Storage.setItemSync('currency', currency);
}

/** Takes effect on the next launch. */
export function setCurrency(code: string) {
  Storage.setItemSync('currency', code);
}
const fmt = new Intl.NumberFormat(localeTag, { style: 'currency', currency });
const group = new Intl.NumberFormat(localeTag, { maximumFractionDigits: 0 });

export const decimals = fmt.resolvedOptions().maximumFractionDigits ?? 2;
const unit = 10 ** decimals;
export const decimalMark = /[^.,]*([.,])/.exec(new Intl.NumberFormat(localeTag).format(1.5))?.[1] ?? '.';

/** Amounts are stored as integers in the currency's minor unit. */
export function formatMoney(minor: number) {
  return fmt.format(minor / unit);
}

export const currencySymbol = fmt.format(0).replace(/[\d\u0660-\u0669\u06f0-\u06f9.,\u066b\u066c\s\u00a0]/g, '') || currency;

/** Keypad entry is a plain string such as "12500" or "12.5". */
export function entryToMinor(entry: string) {
  return Math.round(Number(entry || '0') * unit);
}

export function minorToEntry(minor: number) {
  return decimals === 0 ? `${minor}` : `${Number((minor / unit).toFixed(decimals))}`;
}

export function formatEntry(entry: string) {
  const [int, frac] = entry.split('.');
  const head = group.format(Number(int || '0'));
  return frac === undefined ? head : `${head}${decimalMark}${frac}`;
}

export function pressKey(entry: string, key: string) {
  if (key === 'back') return entry.slice(0, -1);
  if (key === '.') return entry.includes('.') ? entry : `${entry || '0'}.`;
  const [int, frac] = entry.split('.');
  if (frac !== undefined) return frac.length + key.length > decimals ? entry : entry + key;
  if (int === '' || int === '0') return key === '000' ? entry : key;
  return int.length + key.length > 11 ? entry : entry + key;
}
