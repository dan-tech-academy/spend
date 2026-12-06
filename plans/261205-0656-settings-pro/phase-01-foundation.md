---
phase: 1
title: "Nền tảng: cài đặt trên máy, rung, giảm chuyển động, chuỗi"
status: in-progress
priority: P1
effort: "6h"
dependencies: []
---

# Phase 1: Nền tảng

## Goal

Thêm kho cài đặt trên máy, công tắc rung, chế độ giảm chuyển động áp dụng cho cả app, toàn bộ chuỗi mới và ba token màu. Các phase sau chỉ cần dùng lại những phần này.

Dựng luôn đường build: `eas.json` với profile `development` và `preview`, để từ phase 2 trở đi kiểm được trên máy ngay khi làm xong từng phase.

## Context

- Canvas: board `DSSpacing` (chuyển động, rung), `DSColors` (HAIRLINE, MONOGRAM), `StringsSettings`, cột "Dữ liệu và dịch vụ" trên board `Features`. Màu thanh kéo lấy từ board `Settings`.
- Báo cáo API, mục 2 (Reduce motion) và mục 3 (Haptics): [261205-0619-research-settings-pro-implementation.md](../reports/261205-0619-research-settings-pro-implementation.md).
- Mẫu có sẵn: `src/lib/pro.ts` đọc `expo-sqlite/kv-store` đồng bộ và phát thay đổi qua `useSyncExternalStore`. `src/lib/money.ts` cũng dùng kho này.

## Key insights

- `useReducedMotion()` của Reanimated 4.7.1 chỉ cho giá trị lúc app khởi động và không render lại khi cài đặt đổi. `ReduceMotion.System` cũng vậy. Vì thế app phải tự tính giá trị hiệu lực, rồi truyền vào `<ReducedMotionConfig>` dưới dạng `Always` hoặc `Never`.
- `AnimatedNumber` chạy bằng `requestAnimationFrame` chứ không qua Reanimated, nên phải tự đọc cờ.
- Với rung, phase này chỉ thêm công tắc. Loại rung ở từng chỗ giữ nguyên, không đổi sang `performAndroidHapticsAsync`, vì yêu cầu không nhắc tới.

## Requirements

Cài đặt trên máy lưu trong `expo-sqlite/kv-store` và được đọc đồng bộ khi nạp module:

| Key | Giá trị lưu | Mặc định (khi chưa có hoặc gặp giá trị lạ) |
|---|---|---|
| `iconSet` | `def`, `viet`, `soft`, `emoji` | `def` |
| `autoBackup` | `12h`, `day`, `week`, `off` | `day` |
| `haptics` | `0` khi tắt; xoá key khi bật | bật |
| `reduceMotion` | `1` hoặc `0`; không có key nghĩa là theo máy | theo máy |
| `installId` | chuỗi UUID, tạo một lần cho mỗi lượt cài | tạo mới bằng `Crypto.randomUUID()` của `expo-crypto` (đã cài) |
| `cloudSync` | JSON `{ uid, at }`: bản trên cloud mà máy này ghi hoặc khôi phục lần gần nhất, với bất kỳ tài khoản nào | không có |

- Khi tắt rung, không thao tác nào được rung.
- Giảm chuyển động: nếu người dùng đã chọn thì dùng lựa chọn đó; nếu chưa thì theo máy và đổi ngay khi máy đổi, không cần mở lại app. Khi bật:
  - số tiền hiện ngay;
  - spring, timing, entering, exiting và layout animation của Reanimated nhảy thẳng tới trạng thái cuối;
  - hiệu ứng co khi nhấn của `PressableScale` vẫn giữ.
- Chuỗi: thêm toàn bộ bảng ở cuối file này; đổi `proLine`; thêm hàm điền tham số `{time}`.
- Theme: thêm `hairline`, `monogram` và `grabber`. Không đổi `dim` (xem câu hỏi mở trong [plan.md](./plan.md)).

## Architecture

- **`src/lib/prefs.ts`**
  - Biến module `prefs` đọc một lần từ kho.
  - `getPrefs()`.
  - `setPref(key, value)`: ghi đồng bộ, rồi báo cho listener.
  - `usePrefs()`, dựa trên `useSyncExternalStore`.
  - Kiểu `IconSetId` = `'def' | 'viet' | 'soft' | 'emoji'` cho key `iconSet`; phase 3 dùng lại.
  <!-- Updated: Red team 2026-12-05 - mốc đồng bộ thay cho lastBackup:<uid> -->
  - `installId()`: đọc key; chưa có thì tạo và lưu.
  - `cloudSync()` và `setCloudSync({ uid, at } | null)`. Phase 4 dùng cho lịch và cho việc chặn ghi đè; phase 5 xoá khi xoá tài khoản. Đăng xuất không xoá, vì key này mô tả dữ liệu đang nằm trên máy. Thời điểm hiển thị cho người dùng lấy từ cloud, không lấy từ key này.
- **`src/lib/haptics.ts`**
  - Xuất `haptic.tap`, `haptic.success`, `haptic.warning`, `haptic.error` và `haptic.impact`.
  - Mỗi hàm kiểm `getPrefs().haptics`, gọi đúng hàm `expo-haptics` đang dùng ở chỗ đó, và nuốt lỗi bằng `.catch(() => {})`.
- **`src/lib/motion.ts`**
  - `useReduceMotion()` trả giá trị hiệu lực.
  - Giá trị máy ban đầu lấy từ `useReducedMotion()` của Reanimated, hàm này đọc đồng bộ lúc khởi động.
  - Sau đó giá trị được cập nhật bằng `AccessibilityInfo.isReduceMotionEnabled()` và sự kiện `reduceMotionChanged`. Đăng ký sự kiện một lần ở cấp module rồi phát cho các hook qua `useSyncExternalStore`, không đăng ký riêng trong mỗi hook.
- **`src/app/_layout.tsx`**: render `<ReducedMotionConfig mode={reduce ? ReduceMotion.Always : ReduceMotion.Never} />` một lần ở gốc.

<!-- Updated: Red team 2026-12-05 - dựng đường build từ phase 1 -->
### Build

- Repo chưa có `eas.json`. Chạy `npx eas-cli@latest build:configure`, rồi khai báo hai profile:
  - `development`: `developmentClient: true`, `distribution: internal`;
  - `preview`: `distribution: internal`, cấu hình Release. Bản này không cần Metro, nên dùng để thử các kịch bản "app tắt hẳn": widget qua nửa đêm, JS headless của widget Android, và deep link khi app đang tắt.
- Kiểm EAS environment đã có đủ biến mà `app.config.js` đọc: `GOOGLE_SERVICE_INFO_PLIST` và `GOOGLE_SERVICES_JSON` (dạng file), `REVENUECAT_IOS_KEY` và `REVENUECAT_ANDROID_KEY`. Chỉ kiểm tên biến, không in giá trị. Thiếu file Firebase thì `app.config.js` tắt Firebase, và thiếu key thì RevenueCat không chạy, nên mọi kịch bản đăng nhập và Pro đều không thử được.
- iOS cài bản `internal` cần đăng ký máy thử bằng `npx eas-cli@latest device:create`.
- Build `development` cho cả hai nền tảng. Bản `preview` build khi phase 6 và phase 7 cần.

## Files

- Tạo: `src/lib/prefs.ts`, `src/lib/haptics.ts`, `src/lib/motion.ts`, `eas.json`.
- Sửa: `src/lib/i18n.ts`, `src/lib/theme.ts`, `src/app/_layout.tsx`, `src/components/AnimatedNumber.tsx`, `src/components/PressableScale.tsx`.
- Đổi 12 lời gọi rung trong 8 file:

| File:dòng | Hiện tại | Đổi thành |
|---|---|---|
| `src/components/PressableScale.tsx:35` | `selectionAsync` | `haptic.tap()` |
| `src/components/BarChart.tsx:30`, `:37` | `selectionAsync` | `haptic.tap()` |
| `src/components/Segmented.tsx:35` | `selectionAsync` | `haptic.tap()` |
| `src/components/ExpenseRow.tsx:29` | `notificationAsync(Warning)` | `haptic.warning()` |
| `src/components/Welcome.tsx:55` | `impactAsync(Medium)` | `haptic.impact()` |
| `src/app/expense.tsx:38` | `notificationAsync(Warning)` | `haptic.warning()` |
| `src/app/expense.tsx:47` | `notificationAsync(Success)` | `haptic.success()` |
| `src/app/pro.tsx:40`, `:45` | `Error`, `Success` | `haptic.error()`, `haptic.success()` |
| `src/app/account.tsx:53`, `:55` | `Success`, `Error` | `haptic.success()`, `haptic.error()`; file này bị xoá ở phase 2 |

## Steps

1. Dựng build như mục Build. Đây là bước duy nhất cần quyền vào tài khoản Expo; nếu chưa có quyền thì làm các bước sau trước và báo người dùng.
2. Viết `prefs.ts` theo bảng key. Hàm đọc phải kiểm giá trị hợp lệ; gặp giá trị sai thì dùng mặc định.
3. Viết `haptics.ts` rồi đổi 12 lời gọi trong bảng. Sau bước này, chỉ còn `src/lib/haptics.ts` import `expo-haptics`.
4. Viết `motion.ts` và gắn `ReducedMotionConfig` trong `_layout.tsx`.
5. Sửa `AnimatedNumber`: khi `useReduceMotion()` là true, gán thẳng `shown = value` và `from.current = value`, không chạy rAF.
6. Sửa `PressableScale`: thêm `reduceMotion: ReduceMotion.Never` vào hai lời gọi `withSpring`, để giữ hiệu ứng co khi nhấn.
7. Sửa `i18n.ts`:
   - thêm bảng chuỗi;
   - đổi `proLine` thành `'Mua một lần, dùng mãi.'` / `'Pay once, keep it forever.'`;
   - thêm `interpolate(template, values)`, hàm thay `{tên}` bằng giá trị tương ứng.
8. Sửa `theme.ts`:
   - thêm `hairline`: sáng `rgba(60, 60, 67, 0.16)`, tối `rgba(84, 84, 88, 0.5)`;
   - thêm `monogram`: sáng `#8E9199`, tối `#636366`;
   - thêm `grabber` (thanh kéo của sheet Cài đặt): sáng `rgba(60, 60, 67, 0.3)`, tối `rgba(235, 235, 245, 0.3)`.

## Todo

- [x] `eas.json` có profile `development` và `preview`
- [ ] Biến EAS đủ tên; development build chạy trên iOS và Android
- [x] `src/lib/prefs.ts` có đủ key, mặc định và xử lý giá trị lạ
- [x] `src/lib/haptics.ts` xong, 12 lời gọi đã đổi
- [x] `src/lib/motion.ts` xong, `ReducedMotionConfig` gắn ở gốc
- [x] `AnimatedNumber` không đếm khi giảm chuyển động
- [x] `PressableScale` giữ hiệu ứng co khi nhấn
- [x] Đã thêm chuỗi mới, `proLine` mới và hàm `interpolate`
- [x] Đã thêm token `hairline`, `monogram` và `grabber`
- [x] `npx tsc --noEmit` và `npx expo lint` sạch

## Success criteria

- `grep -rn "expo-haptics" src` chỉ trả về `src/lib/haptics.ts`.
- Khi key `haptics` bằng `0` (từ phase 2 sẽ đặt bằng công tắc), không thao tác nào rung.
- Bật Reduce Motion trong cài đặt máy lúc app đang mở: biểu đồ, danh sách và số tiền ngừng hiệu ứng ngay, không cần mở lại app.
- Typecheck và lint sạch.
- Development build mở được app trên máy thật iOS và Android, đăng nhập được, và sheet Spend Pro tải được giá.

## Risks

- Ở chế độ dev, `ReducedMotionConfig` in một cảnh báo mỗi lần mount. Đây là hành vi của thư viện, không phải lỗi.
- Animation mở sheet của `react-native-screens` không bị cờ này chi phối. Chấp nhận.

## Verification

```bash
ak host gate -- npx tsc --noEmit
```

```bash
npx expo lint
```

## Chuỗi mới

Thêm vào object `strings` trong `src/lib/i18n.ts`. Bảng gốc là board `StringsSettings` trên canvas (53 chuỗi), thêm `back` làm nhãn trợ năng cho nút quay lại (canvas ghi nhãn "Quay lại").

```ts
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
```
