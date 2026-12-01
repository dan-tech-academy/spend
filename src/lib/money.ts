import { getLocales } from 'expo-localization';

import { localeTag } from './i18n';

const currency = getLocales()[0]?.currencyCode ?? 'USD';
const fmt = new Intl.NumberFormat(localeTag, { style: 'currency', currency });
const group = new Intl.NumberFormat(localeTag, { maximumFractionDigits: 0 });

export const decimals = fmt.resolvedOptions().maximumFractionDigits ?? 2;
const unit = 10 ** decimals;
export const decimalMark = group.format(1000).includes('.') ? ',' : '.';

/** Amounts are stored as integers in the currency's minor unit. */
export function formatMoney(minor: number) {
  return fmt.format(minor / unit);
}

export const currencySymbol = fmt.format(0).replace(/[\d.,\s\u00a0]/g, '') || currency;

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
