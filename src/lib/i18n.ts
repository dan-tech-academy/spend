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
  tagline: vi ? 'Chỉ chi tiêu. Không gì khác.' : 'Just spending. Nothing else.',
  start: vi ? 'Bắt đầu' : 'Get started',
  proLine: vi ? 'Mua một lần, dùng mãi.' : 'Pay once, keep it forever.',
  restorePurchase: vi ? 'Khôi phục giao dịch mua' : 'Restore purchase',
  noPurchase: vi ? 'Không tìm thấy giao dịch mua' : 'No purchase found',
  unavailable: vi ? 'Chưa khả dụng' : 'Unavailable',
  vsLastMonth: vi ? 'so với tháng trước' : 'vs last month',
  settings: vi ? 'Cài đặt' : 'Settings',
  proPitch: vi ? 'Widget, đổi bộ icon, sao lưu cloud.' : 'Widgets, icon sets, cloud backup.',
  proUnlocked: vi ? 'Đã mở khoá mọi quyền lợi.' : 'Everything is unlocked.',
  accountBackup: vi ? 'Tài khoản và sao lưu' : 'Account and backup',
  signInPitch: vi ? 'Đăng nhập để sao lưu dữ liệu lên cloud và khôi phục khi đổi máy.' : 'Sign in to back up to the cloud and restore on a new phone.',
  signedInApple: vi ? 'Đăng nhập bằng Apple' : 'Signed in with Apple',
  signedInGoogle: vi ? 'Đăng nhập bằng Google' : 'Signed in with Google',
  autoBackup: vi ? 'Tự động sao lưu' : 'Automatic backup',
  every12h: vi ? 'Mỗi 12 giờ' : 'Every 12 hours',
  daily: vi ? 'Hằng ngày' : 'Daily',
  weekly: vi ? 'Hằng tuần' : 'Weekly',
  off: vi ? 'Tắt' : 'Off',
  lastBackup: vi ? 'Lần gần nhất: {time}.' : 'Last backup: {time}.',
  autoNote: vi ? 'Spend sao lưu khi có mạng, lúc bạn mở hoặc rời app nếu đã đến lịch.' : 'When a backup is due, Spend backs up as you open or leave the app, if you are online.',
  autoSkip: vi ? 'Máy chưa có khoản chi nào thì không tự sao lưu, để bản sao lưu cũ trên cloud không bị ghi đè khi đổi máy.' : 'Nothing is backed up while this phone has no expenses, so a new phone never overwrites your cloud backup.',
  appearance: vi ? 'Giao diện' : 'Appearance',
  iconSet: vi ? 'Bộ icon danh mục' : 'Category icons',
  widget: vi ? 'Widget màn hình chính' : 'Home Screen widget',
  hapticsMotion: vi ? 'Rung và chuyển động' : 'Haptics and motion',
  haptics: vi ? 'Rung khi nhấn' : 'Haptic feedback',
  reduceMotion: vi ? 'Giảm chuyển động' : 'Reduce motion',
  motionNote: vi ? 'Mặc định theo cài đặt của máy. Khi bật, số tiền hiện ngay, biểu đồ và danh sách không nảy, không trượt.' : 'Follows your phone by default. When on, amounts show at once and charts and lists don’t bounce or slide.',
  deleteAccount: vi ? 'Xóa tài khoản' : 'Delete account',
  deleteTitle: vi ? 'Xóa tài khoản?' : 'Delete account?',
  deleteBody: vi ? 'Tài khoản và bản sao lưu trên cloud sẽ bị xóa vĩnh viễn. Dữ liệu trên máy này vẫn giữ.' : 'Your account and cloud backup will be deleted for good. Data on this phone stays.',
  delete: vi ? 'Xóa' : 'Delete',
  benefitBackup: vi ? 'Sao lưu trên cloud' : 'Cloud backup',
  benefitBackupSub: vi ? 'Khôi phục dữ liệu khi đổi máy' : 'Get your data back on a new phone',
  benefitWidget: vi ? 'Widget màn hình chính' : 'Home Screen widget',
  benefitWidgetSub: vi ? 'Xem chi tiêu ngay trên màn hình chính' : 'See your spending on the Home Screen',
  benefitIcons: vi ? 'Đổi bộ icon danh mục' : 'Category icon sets',
  benefitIconsSub: vi ? 'Ba bộ icon và màu mới' : 'Three new sets of icons and colors',
  proSignIn: vi ? 'Đăng nhập để mua Spend Pro và dùng trên mọi máy của bạn.' : 'Sign in to buy Spend Pro and use it on all your devices.',
  iconSetLead: vi ? 'Đổi icon và màu danh mục ở mọi màn hình.' : 'Change category icons and colors everywhere.',
  iconSetNote: vi ? 'Chỉ đổi icon và màu của danh mục. Dữ liệu chi tiêu giữ nguyên.' : 'Only category icons and colors change. Your expenses stay as they are.',
  iconSetLocked: vi ? 'Bộ icon là quyền lợi của Spend Pro. Bạn vẫn xem trước được các bộ.' : 'Icon sets come with Spend Pro. You can still preview them.',
  unlockPro: vi ? 'Mở khoá với Spend Pro' : 'Unlock with Spend Pro',
  setDefault: vi ? 'Mặc định' : 'Default',
  setDefaultSub: vi ? 'Biểu tượng hệ thống, nền màu nhạt.' : 'System icons on soft color.',
  setViet: vi ? 'Chất liệu Việt' : 'Viet Craft',
  setVietSub: vi ? 'Chip màu đặc, màu gợi từ chất liệu Việt.' : 'Solid chips in colors from Vietnamese crafts.',
  setSoft: vi ? 'Nhẹ nhàng' : 'Soft',
  setSoftSub: vi ? 'Nền màu nhạt, icon hai tông.' : 'Soft color, two-tone icons.',
  setEmoji: vi ? 'Emoji' : 'Emoji',
  setEmojiSub: vi ? 'Emoji vui mắt trên nền xám.' : 'Playful emoji on gray.',
  widgetSizes: vi ? 'Nhỏ: tổng tháng này và hôm nay. Vừa: thêm 7 ngày gần nhất và nút + để ghi nhanh.' : 'Small: this month and today. Medium: adds the last 7 days and a + button.',
  widgetHowTo: vi ? 'Cách thêm trên iPhone' : 'Add it on iPhone',
  widgetStep1: vi ? 'Chạm và giữ chỗ trống trên màn hình chính.' : 'Touch and hold an empty area of the Home Screen.',
  widgetStep2: vi ? 'Chạm Sửa, rồi chọn Thêm tiện ích.' : 'Tap Edit, then Add Widget.',
  widgetStep3: vi ? 'Tìm Spend, chọn cỡ, chạm Thêm tiện ích.' : 'Find Spend, pick a size, tap Add Widget.',
  widgetAndroid: vi ? 'Chạm và giữ màn hình chính, chọn Tiện ích, tìm Spend rồi kéo ra.' : 'Touch and hold the Home Screen, tap Widgets, find Spend and drag it out.',
  widgetAdd: vi ? 'Thêm vào màn hình chính' : 'Add to Home Screen',
  widgetLocked: vi ? 'Widget là quyền lợi của Spend Pro.' : 'Widgets come with Spend Pro.',
  widgetUnlock: vi ? 'Mở app để mở khoá widget.' : 'Open Spend to unlock this widget.',
  back: vi ? 'Quay lại' : 'Back',
};

export const t = strings;

/** Fills each {name} in a string; a placeholder without a value stays as it is. */
export function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : match,
  );
}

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

/** The year shows unless it is that of `now`; a label made ahead for a later date passes that date. */
export function monthLabel(d: Date, now = new Date()) {
  const name = vi ? `Tháng ${d.getMonth() + 1}` : monthFmt.format(d);
  return d.getFullYear() === now.getFullYear() ? name : `${name} ${d.getFullYear()}`;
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
