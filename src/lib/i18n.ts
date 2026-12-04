import { getLocales } from 'expo-localization';

const locale = getLocales()[0];
export const localeTag = locale?.languageTag ?? 'en-US';
const vi = locale?.languageCode === 'vi';

const strings = {
  today: vi ? 'Hôm nay' : 'Today',
  yesterday: vi ? 'Hôm qua' : 'Yesterday',
  days: vi ? 'Ngày' : 'Days',
  categories: vi ? 'Danh mục' : 'Categories',
  note: vi ? 'Ghi chú' : 'Note',
  save: vi ? 'Lưu' : 'Save',
  empty: vi ? 'Chưa có chi tiêu' : 'No expenses',
  backup: vi ? 'Sao lưu' : 'Back up',
  restore: vi ? 'Khôi phục' : 'Restore',
  signOut: vi ? 'Đăng xuất' : 'Sign out',
  google: vi ? 'Tiếp tục với Google' : 'Continue with Google',
  apple: vi ? 'Tiếp tục với Apple' : 'Continue with Apple',
  noBackup: vi ? 'Chưa có bản sao lưu' : 'No backup yet',
  restoreTitle: vi ? 'Thay dữ liệu trên máy?' : 'Replace data on this device?',
  cancel: vi ? 'Hủy' : 'Cancel',
  failed: vi ? 'Không thực hiện được' : 'Something went wrong',
  expenses: vi ? 'khoản chi' : 'expenses',
  tagline: vi ? 'Chỉ chi tiêu. Không gì khác.' : 'Just spending. Nothing else.',
  start: vi ? 'Bắt đầu' : 'Get started',
  proLine: vi ? 'Sao lưu trên cloud. Mua một lần.' : 'Cloud backup. Pay once.',
  restorePurchase: vi ? 'Khôi phục giao dịch mua' : 'Restore purchase',
  noPurchase: vi ? 'Không tìm thấy giao dịch mua' : 'No purchase found',
  unavailable: vi ? 'Chưa khả dụng' : 'Unavailable',
  vsLastMonth: vi ? 'so với tháng trước' : 'vs last month',
};

export const t = strings;

export function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function ymd(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseYmd(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function addMonths(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

export function daysInMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

const monthFmt = new Intl.DateTimeFormat(localeTag, { month: 'long' });
const dayFmt = new Intl.DateTimeFormat(localeTag, { weekday: 'short', day: 'numeric', month: 'short' });

export function monthLabel(d: Date) {
  const name = vi ? `Tháng ${d.getMonth() + 1}` : monthFmt.format(d);
  return d.getFullYear() === new Date().getFullYear() ? name : `${name} ${d.getFullYear()}`;
}

const stampFmt = new Intl.DateTimeFormat(localeTag, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function stampLabel(ms: number) {
  return stampFmt.format(new Date(ms));
}

export function dayLabel(date: string) {
  const now = new Date();
  if (date === ymd(now)) return t.today;
  if (date === ymd(addDays(now, -1))) return t.yesterday;
  return dayFmt.format(parseYmd(date));
}
