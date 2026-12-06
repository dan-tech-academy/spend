---
phase: 2
title: "Sheet Cài đặt, avatar và Spend Pro"
status: in-progress
priority: P1
effort: "14h"
dependencies: [1]
---

# Phase 2: Sheet Cài đặt, avatar và Spend Pro

## Goal

- Thay sheet tài khoản (`src/app/account.tsx`) bằng sheet Cài đặt có trang con.
- Đổi nút góc phải ở Home thành avatar.
- Thêm danh sách quyền lợi vào sheet Spend Pro.

Đăng nhập, sao lưu, khôi phục và đăng xuất chuyển sang các hàng mới. Hành vi giữ nguyên, trừ những chỗ thiết kế đổi.

## Context

- Canvas, trang "Màn hình và trạng thái":
  - nhóm Cài đặt: `Settings`, `SettingsSignedIn`, `SettingsPro`, `SettingsSigningIn`, `SettingsBackingUp`, `SettingsError`, `SettingsDark`, `RestoreConfirm`;
  - nhóm Pro: `Pro`, `ProLoading`, `ProUnavailable`, `ProNoPurchase`, `ProDark`, `ProSignedOut` và `ProSignedOutDark` (chưa đăng nhập, xem mục Sheet Spend Pro);
  - Home: `HomeSignedIn`.
- Canvas, trang "Design system": `DSComponents` (Dòng Cài đặt, Dòng hai ô, Thẻ Spend Pro, Nhãn PRO, công tắc, nút chọn, Avatar), `DSType`, `DSSpacing`.
- Canvas, trang "Tính năng và quy tắc": cột "Cài đặt và tài khoản" và cột "Spend Pro".
- Docs Expo Router v58, trang Modals (<https://docs.expo.dev/router/advanced/modals.md>):
  - trên Android, formSheet không hỗ trợ stack lồng;
  - `presentation: 'modal'` thì cho phép stack lồng;
  - modal cần `anchor` để deep link giữ được màn phía dưới.
- Phần do phase trước tạo (phase 1): `eas.json` và development build; `prefs.ts` (`usePrefs`, `setPref`) cho hai công tắc rung và giảm chuyển động; `haptic`; `useReduceMotion()`; màu `hairline`, `monogram` và `grabber`; các chuỗi mới.
- Code hiện tại: `src/app/account.tsx` (toàn bộ), `src/app/pro.tsx`, `src/app/_layout.tsx:40-58`, `src/app/index.tsx:116-120`, `src/lib/firebase.ts:93-108` (`signInWithApple`).

## Key insights

- **Kiểu trình bày.** Cài đặt có trang con (Tự động sao lưu, Bộ icon, Widget) nên cần stack lồng. Vì vậy route `settings` dùng `presentation: 'modal'`.
  - iOS: sheet kiểu pageSheet, vuốt xuống để đóng. Góc bo là của hệ thống chứ không phải 36 như canvas. Thanh kéo được vẽ thêm cho giống canvas.
  - Android: màn trượt lên, bấm back để đóng.
- **Sheet Spend Pro** vẫn là formSheet ở stack gốc và mở chồng lên modal Cài đặt.
- **Khôi phục khi chưa có Pro.** Code hiện tại tắt nút Khôi phục vì không đọc được bản sao lưu (`account.tsx:105`). Theo thiết kế mới, khi chưa có Pro thì cả Sao lưu lẫn Khôi phục đều chạm được và mở Spend Pro.
<!-- Updated: Red team 2026-12-05 - chỉ xin FULL_NAME; useUser nghe onIdTokenChanged -->
- **Tên người dùng Apple.** `signInWithApple` hiện không xin `FULL_NAME` hay `EMAIL`, nên tài khoản Apple không có tên. Hàng hồ sơ trên canvas cần tên. Apple chỉ trả tên ở lần cấp quyền đầu tiên, nên phải lưu bằng `updateProfile` ngay lúc đó.
  - Chỉ xin `FULL_NAME`. Board chỉ cần tên, và hàng hồ sơ đã có cách hiển thị khi thiếu email, nên không thu thêm email (Apple guideline 5.1.1).
  - `updateProfile` không phát `onAuthStateChanged`, vì sự kiện này chỉ phát khi uid đổi. `useUser()` hiện nghe `onAuthStateChanged` và giữ chính object `User` (`src/lib/firebase.ts:52-56`), nên tên mới không hiện cho tới khi mở lại app. Phải đổi `useUser()` sang nghe `onIdTokenChanged` (sự kiện này có phát sau `updateProfile`) và lưu một bản chụp thuần `{ uid, displayName, email, photoURL, providerId }`, để mỗi lần đổi là một object mới. `providerId` của bản chụp chép từ `providerData[0]?.providerId` (`apple.com` hoặc `google.com`), vì `User.providerId` của Firebase luôn là `firebase`.
<!-- Updated: Red team 2026-12-05 - cờ Pro phải tắt khi mất phiên -->
- **Cờ Pro khi mất phiên.** `identify(null)` hiện thoát sớm ở `uid === customer` (`src/lib/pro.ts:40`). Lúc khởi động `customer` là `null`, nên nếu phiên Firebase đã mất (ví dụ tài khoản bị xoá ở máy khác), cờ `pro` lưu trên máy vẫn là true: thẻ Spend Pro, bộ icon và widget vẫn mở khoá. Phải xử lý `!uid` trước mọi nhánh khác.

## Requirements

### Home

- **Chưa đăng nhập:** nút tròn 36, nền `fill`, icon người, giống hiện tại.
- **Đã đăng nhập:** avatar 36.
  - Có `user.photoURL` thì hiện ảnh.
  - Không có ảnh, hoặc ảnh tải lỗi, thì hiện chữ cái đầu của tên (không có tên thì lấy từ email), viết hoa theo `localeTag`, chữ trắng 15/600 trên nền `monogram`.
  - Không có cả tên lẫn email thì hiện icon người.
- Nhãn trợ năng là `t.settings`. Chạm vào thì mở `/settings`.

### Sheet Cài đặt (route `/settings`, board `Settings` và `SettingsSignedIn`)

Khung: nội dung cuộn được, padding 24 20 34 cộng `insets.bottom`. Trên iOS có thanh kéo 36×5, bo 2.5, cách đỉnh 9, màu `grabber` (token thêm ở phase 1).

Thứ tự từ trên xuống:

1. **Tiêu đề** `t.settings`: 28/34/700, letter-spacing -0.5, lề 0 6 12.
2. **Thẻ Spend Pro**: nền `card`, bo 22, padding 14 dọc và 16 ngang, khoảng cách 14. Gồm dấu Spend Pro 44, chữ "Spend Pro" 17/22/600 và dòng phụ 14/19/500 màu `dim`.
   - Chưa có Pro: dòng phụ `t.proPitch`, có chevron, chạm mở `/pro`.
   - Có Pro: dòng phụ `t.proUnlocked`, không có chevron, không chạm được.
3. **Mục `t.accountBackup`**. Tiêu đề mục 14/17/600 màu `dim`, cách trên 16, cách dưới 8, padding ngang 6.
   - **Chưa đăng nhập:** một thẻ padding 16 gồm:
     - dòng `t.signInPitch` 15/20/500 màu `dim`, cách dưới 14;
     - nút "Tiếp tục với Apple" (chỉ iOS, nền `text`);
     - nút "Tiếp tục với Google" (nền `fill`, cách trên 8).

     Nút cao 56, bo 28. Khi một nút đang chạy, nút đó hiện vòng xoay và nút còn lại mờ đi.
   - **Đã đăng nhập:** một thẻ gồm các hàng, ngăn bởi đường `hairline` thụt vào 58:
     - Hàng hồ sơ cao 60: avatar 40, tên 16/20/600, và dòng `t.signedInApple` hoặc `t.signedInGoogle` 13/17/500 màu `dim`. Chọn dòng nào theo `user.providerId` của bản chụp (xem Key insights). Không có tên thì dòng chính dùng email; không có email thì dùng nhãn nhà cung cấp và bỏ dòng phụ.
     - Hàng hai ô cao 48: ô "Sao lưu" và ô "Khôi phục", ngăn bởi đường `hairline` dọc. Mỗi ô có icon 20 và nhãn 16/20/500; chưa có Pro thì thêm nhãn PRO.
     - Hàng Tự động sao lưu sẽ thêm ở phase 4.
4. **Mục `t.appearance`**: thêm ở phase 3 (Bộ icon) và phase 6 (Widget).
5. **Mục `t.hapticsMotion`**: hai hàng có công tắc `Switch` của hệ thống.
   - "Rung khi nhấn" gắn với `prefs.haptics`.
   - "Giảm chuyển động" hiển thị giá trị hiệu lực. Khi gạt, app lưu lựa chọn; nếu lựa chọn trùng giá trị của máy thì xoá key, để app tiếp tục theo máy.
   - Dưới thẻ là chú thích `t.motionNote` 13/18/500 màu `dim`.
6. **Thẻ cuối** (chỉ khi đã đăng nhập, cách trên 24): "Đăng xuất" màu `danger`. Hàng "Xóa tài khoản" thêm ở phase 5.

**Hàng Cài đặt dùng chung** (board `DSComponents`, "Dòng Cài đặt"):
- Ô icon 30×30, bo 9, nền `fill`, icon 18.
- Nhãn 16/20/500, dòng phụ tuỳ chọn 13/17/500 màu `dim`.
- Cao 48; có dòng phụ thì cao 58. Padding ngang 16, khoảng cách giữa các phần 12.
- Bên phải, theo thứ tự: giá trị 15/20/500 màu `dim`, nhãn PRO, rồi chevron 12 màu `dim` hoặc công tắc. Phần nào cũng tuỳ chọn và ghép được với nhau, ví dụ hàng Tự động sao lưu có cả giá trị, nhãn PRO và chevron.
- Hàng kiểu `danger` tô icon và nhãn bằng màu `danger`.

**Nhãn PRO**: cao 20, padding ngang 7, bo 6, nền `text`, chữ màu `bg` 11/13/700, letter-spacing 0.6.

### Hành vi

- **Sao lưu**: có Pro thì chạy ngay, giữ nguyên logic ở `account.tsx:93-101` (kể cả bước chờ claim). Chưa có Pro thì mở `/pro`. Nút tắt khi máy chưa có khoản chi nào.
- **Khôi phục**: có Pro thì hỏi xác nhận (`t.restoreTitle`, nút Hủy và nút Khôi phục kiểu destructive), rồi thay dữ liệu. Chưa có Pro thì mở `/pro`. Có Pro nhưng chưa có bản sao lưu thì nút tắt.
- **Đăng xuất**: chạy ngay, không hỏi lại (giống hiện tại). Xong thì sheet chuyển sang trạng thái chưa đăng nhập.
- **Đang chạy** (đăng nhập, sao lưu, khôi phục):
  - ô đang chạy hiện vòng xoay;
  - các hàng khác mờ 0.3 và không chạm được;
  - không đóng được sheet. Đây là hành vi mới với lúc đăng nhập: `account.tsx:32` hiện chỉ chặn khi `busy === 'backup' || busy === 'restore'`.
- **Lỗi**: rung kiểu lỗi và hiện hộp thoại `t.failed`. Nếu người dùng đóng hộp thoại đăng nhập giữa chừng thì không báo lỗi.
- **Đăng nhập Apple**: xin thêm `requestedScopes: [FULL_NAME]`. Khi Apple trả tên mà `user.displayName` đang trống, gọi `updateProfile(user, { displayName })` trước khi xong. `useUser()` mới nhận sự kiện `onIdTokenChanged` sau đó và cập nhật hàng hồ sơ cùng avatar ở Home ngay.

### Sheet Spend Pro (`src/app/pro.tsx`, board `Pro`)

- **Dấu Spend Pro 64** thay cho icon cloud:
  - ô bo `0.3 × size`, nền `text`;
  - 4 cột màu `bg`, cao lần lượt 0.5, 0.8, 0.62 và 1 lần nửa chiều cao ô, rộng `0.12 × size`;
  - ba cột đầu mờ 0.45.
- **Chữ**: "Spend Pro" 28/34/700, cách trên 16. Dòng `t.proLine` 16/19/500 màu `dim`, cách trên 4, cách dưới 24.
- **Quyền lợi**: ba hàng theo thứ tự sao lưu, widget, bộ icon; khoảng cách 14, padding ngang 4.
  - Mỗi hàng có ô 40 bo 12 nền `card` với icon 22, tiêu đề 16/20/600 và dòng phụ 13/18/500 màu `dim`.
  - Danh sách là một mảng, nên thêm quyền lợi về sau chỉ cần thêm một phần tử.
- **Nút giá**:
  - đang tải: hiện vòng xoay (`ProLoading`);
  - không có gói: hiện `t.unavailable` và tắt nút (`ProUnavailable`).
- **"Khôi phục giao dịch mua"**: giữ như hiện tại. Không tìm thấy giao dịch thì hiện hộp thoại `t.noPurchase` (`ProNoPurchase`).
<!-- Updated: Validation Session 1 - đăng nhập ngay trong sheet Spend Pro -->
- **Chưa đăng nhập** (đã chốt: đăng nhập ngay trong sheet, board `ProSignedOut`):
  - Board `ProSignedOut` và `ProSignedOutDark` đã có trên canvas (bản `1796527467-72a5`), vẽ theo yêu cầu "làm hết theo thiết kế" của người dùng.
  - Thay nút giá bằng hai nút "Tiếp tục với Apple" (chỉ iOS) và "Tiếp tục với Google", giống hệt nút trong thẻ Cài đặt: cao 56, bo 28, nút đang chạy hiện vòng xoay, nút còn lại mờ. Dùng `runBusy` với kiểu `'apple'` hoặc `'google'`.
  - Phía trên hai nút là chữ dẫn `t.proSignIn` 15/20/500 màu `dim`, căn giữa, cách danh sách quyền lợi 24. Nút Apple cách chữ dẫn 14, nút Google cách nút Apple 8 (không có nút Apple thì nút Google cách chữ dẫn 14).
  - Ẩn "Khôi phục giao dịch mua", vì Pro gắn với tài khoản nên phải đăng nhập trước.
  - Đăng nhập xong: `identify(uid)` chạy như mọi lần đăng nhập, rồi sheet tải gói và hiện nút giá.
- **Đã có Pro thì đóng sheet.** `pro.tsx` dùng `usePro()` và `useBusy()`. Khi `pro && !isBlocking(busy)` thì gọi `router.back()` một lần (giữ cờ trong `useRef`), bọc trong `requestAnimationFrame` như `pro.tsx:46-47` hiện nay, để `usePreventRemove` kịp nhả trước khi sheet đóng. Phải chờ khoá nhả, vì `buyPro()` và `restorePro()` bật cờ Pro khi tác vụ còn giữ khoá. Trường hợp này xảy ra khi tài khoản vừa đăng nhập đã có Pro, khi mua hoặc khôi phục xong, và khi widget chưa kịp cập nhật mở `spend://pro`. Bỏ lệnh đóng riêng sau khi mua, để sheet không bị đóng hai lần.

### Icon hệ thống cho các hàng

Trên canvas, icon chỉ là hình gần đúng. App dùng SF Symbols trên iOS và Material Symbols trên Android qua `src/components/Icon.tsx`. Props có kiểu `SFSymbol` và `AndroidSymbol`, nên typecheck sẽ bắt tên sai. Nếu một tên không tồn tại, chọn tên gần nhất trong SF Symbols hoặc Material Symbols.

| Hàng | SF Symbol | Material Symbol |
|---|---|---|
| Sao lưu | `icloud.and.arrow.up.fill` | `cloud_upload` |
| Khôi phục | `icloud.and.arrow.down.fill` | `cloud_download` |
| Tự động sao lưu | `clock.arrow.circlepath` | `update` |
| Bộ icon danh mục | `square.grid.2x2.fill` | `grid_view` |
| Widget màn hình chính | `widget.small` | `widgets` |
| Rung khi nhấn | `iphone.radiowaves.left.and.right` | `vibration` |
| Giảm chuyển động | `figure.run` | `directions_run` |
| Đăng xuất | `rectangle.portrait.and.arrow.right` | `logout` |
| Xóa tài khoản | `person.fill.badge.minus` | `person_remove` |
| Ổ khoá (widget ở phase 6, 7) | `lock.fill` | `lock` |
| Dấu chọn (nút chọn) | `checkmark` | `check` |
| Quay lại | `chevron.left` | `chevron_left` (Home đã dùng) |

## Architecture

```
src/app/_layout.tsx             Stack gốc: index, expense (formSheet), settings (modal), pro (formSheet)
src/app/settings/_layout.tsx    Stack lồng, headerShown false, nền theme.bg
src/app/settings/index.tsx      Trang gốc của Cài đặt
src/components/Settings.tsx     Section, Card, Row, SplitRow, Note, Grabber (phase 3 thêm Radio, PageHeader)
src/components/AccountBlock.tsx Mục Tài khoản và sao lưu: đăng nhập, hồ sơ, sao lưu, khôi phục
src/components/ProMark.tsx      ProMark (dấu Spend Pro) và ProPill (nhãn PRO)
src/components/Avatar.tsx       Ảnh tài khoản hoặc chữ cái đầu
src/lib/busy.ts                 Khoá: mỗi lúc chỉ một tác vụ tài khoản
```

<!-- Updated: Red team 2026-12-05 - isBlocking dùng chung cho mọi chỗ chặn đóng sheet -->
- **`busy.ts`**
  - Kiểu `Busy = 'apple' | 'google' | 'backup' | 'restore' | 'auto' | 'delete' | 'buy' | 'restorePurchase' | null`. `'auto'` dùng từ phase 4, `'delete'` từ phase 5.
  - Xuất `useBusy()`, `getBusy()` và `runBusy(kind, task)`. Ở phase này, `runBusy` bỏ qua lời gọi nếu đang bận, và trả khoá trong `finally`. Phase 4 thêm hạn 20 giây cho `'auto'`, mã sở hữu, và cho thao tác tay chờ `'auto'` thay vì bị bỏ.
  - Xuất `isBlocking(busy)`, ở phase này là `busy !== null`. Mọi chỗ chặn đóng sheet đều gọi hàm này: `usePreventRemove` ở `settings/index.tsx` và `pro.tsx`, và phương án dự phòng `gestureEnabled` ở mục Risks. Phase 4 chỉ cần sửa thân hàm này để `'auto'` không chặn.
  - Thay cho state `busy` riêng trong `account.tsx` và `pro.tsx`. Nhờ dùng chung một khoá, tự động sao lưu ở phase 4 không chạy chồng lên thao tác tay.
- **`src/lib/pro.ts`**: trong `identify`, xử lý `!uid` đầu tiên, trước cả kiểm `apiKey` và `uid === customer`: đặt `customer = null`, `setPro(false)`, và nếu RevenueCat đã được cấu hình thì gọi `Purchases.logOut()` (bỏ qua lỗi).
- **`src/lib/firebase.ts`**: `useUser()` nghe `onIdTokenChanged` và trả bản chụp thuần như ở Key insights. Các chỗ gọi hiện có (`index.tsx`, `account.tsx`) chỉ đọc các trường này.
- **`_layout.tsx` gốc** xuất `export const unstable_settings = { anchor: 'index' }`, để khi widget mở `spend://expense` hoặc `spend://pro` thì phía dưới vẫn có Home.
- **`Radio` và `PageHeader`** chưa dùng ở phase này. Phase 3 thêm cả hai, và phase 4, phase 6 dùng lại.

## Files

- Tạo:
  - `src/app/settings/_layout.tsx`, `src/app/settings/index.tsx`;
  - `src/components/Settings.tsx`, `src/components/AccountBlock.tsx`, `src/components/ProMark.tsx`, `src/components/Avatar.tsx`;
  - `src/lib/busy.ts`.
- Sửa:
  - `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/pro.tsx`;
  - `src/lib/firebase.ts` (scope và tên Apple, `useUser`);
  - `src/lib/pro.ts` (`identify(null)`);
  - `src/lib/i18n.ts` (thêm chuỗi `proSignIn`; bỏ chuỗi `expenses`, vì chỉ `account.tsx` dùng).
- Xoá: `src/app/account.tsx`.

## Steps

1. Viết `busy.ts`.
2. Viết `ProMark.tsx`, `Avatar.tsx` và `Settings.tsx` theo các số đo ở trên.
3. Tạo `settings/_layout.tsx` và `settings/index.tsx`. Chuyển phần đăng nhập, sao lưu và khôi phục từ `account.tsx` sang `AccountBlock.tsx`, đổi state `busy` cục bộ sang `runBusy`.
4. Trong `settings/index.tsx`, gọi `usePreventRemove(isBlocking(busy), ...)`. Khác `account.tsx:32`, điều kiện này chặn cả lúc đăng nhập.
5. Sửa `_layout.tsx` gốc:
   - bỏ màn `account`;
   - thêm màn `settings` với `presentation: 'modal'` và `contentStyle` nền `theme.bg`;
   - thêm `unstable_settings`.
6. Sửa `index.tsx:116-120`: hiện avatar hoặc nút người, chạm thì mở `/settings`.
7. Sửa `firebase.ts`: `signInWithApple` thêm scope `FULL_NAME` và lưu tên; `useUser()` nghe `onIdTokenChanged`. Sửa `identify` trong `pro.ts`.
8. Sửa `pro.tsx`: thêm dấu Spend Pro, dòng mới, danh sách quyền lợi; đổi sang `runBusy` và `isBlocking`; đóng khi `usePro()` là true.
9. Thêm chữ dẫn và hai nút đăng nhập vào `pro.tsx` theo board `ProSignedOut`.
10. Xoá `account.tsx` và chuỗi `expenses`. Chạy `grep -rnE "'/account'|name=\"account\"" src`, kết quả phải trống.

## Todo

- [x] `busy.ts`
- [x] `ProMark`, `ProPill`, `Avatar` và các thành phần trong `Settings.tsx`
- [x] Route `settings` (modal, stack lồng) và `unstable_settings`
- [x] Trang gốc Cài đặt: thẻ Pro, tài khoản và sao lưu, rung và chuyển động, đăng xuất
- [x] Avatar ở Home
- [x] Tên tài khoản Apple (chỉ `FULL_NAME`), `useUser` nghe `onIdTokenChanged`
- [x] `identify(null)` luôn tắt cờ Pro
- [x] Sheet Spend Pro có danh sách quyền lợi, tự đóng khi đã có Pro
- [x] Sheet Spend Pro có chữ dẫn và hai nút đăng nhập khi chưa đăng nhập (board `ProSignedOut`)
- [x] Xoá `account.tsx` và chuỗi `expenses`
- [x] Typecheck và lint sạch
- [ ] So với các board ở mục Context trên máy, cả sáng lẫn tối

## Success criteria

- Mọi board ở mục Context có bản tương ứng trên iOS và Android, ở chế độ sáng và tối, tiếng Việt và tiếng Anh.
- Chưa có Pro: chạm Sao lưu, Khôi phục hoặc thẻ Spend Pro đều mở Spend Pro.
- Đang sao lưu hoặc khôi phục: vuốt xuống (iOS) hay bấm back (Android) đều không đóng được Cài đặt, và các hàng khác mờ đi.
- Tắt "Rung khi nhấn" thì không thao tác nào rung. Bật "Giảm chuyển động" thì số tiền ở Home hiện ngay và các animation của Reanimated nhảy thẳng tới trạng thái cuối; riêng hiệu ứng co khi nhấn vẫn giữ.
- Lần đăng nhập Apple đầu tiên trên một Apple ID mới: hàng hồ sơ và avatar ở Home hiện đúng tên ngay, không cần mở lại app.
- Chưa đăng nhập, mở Spend Pro: thấy hai nút đăng nhập như board `ProSignedOut`. Đăng nhập xong thì thấy giá; nếu tài khoản đã có Pro thì sheet tự đóng.
- Mở app khi phiên Firebase đã mất (ví dụ tài khoản bị xoá ở máy khác): Cài đặt hiện trạng thái chưa đăng nhập và thẻ Spend Pro hiện chưa có Pro.

## Risks

| Giả định | Dấu hiệu sai | Cách xử lý đã định |
|---|---|---|
| `usePreventRemove` ở màn con chặn được thao tác vuốt đóng cả modal | Đang sao lưu mà vuốt xuống vẫn đóng được Cài đặt | Ở `_layout.tsx` gốc, đọc `useBusy()` và đặt `gestureEnabled: !isBlocking(busy)` cho màn `settings`. Nút back trên Android vẫn do `usePreventRemove` chặn. |
| Sheet Pro (formSheet) mở chồng được lên modal Cài đặt trên cả hai nền tảng | Trên Android, sheet Pro nằm dưới Cài đặt hoặc không hiện | Trên Android đổi `pro` sang `presentation: 'modal'`; iOS giữ formSheet. |
| Ảnh `photoURL` của Google tải được | Avatar trống | Avatar tự chuyển sang chữ cái khi gặp `onError`. |
| Người dùng Apple cũ có tên | Hàng hồ sơ chỉ hiện nhãn nhà cung cấp | Chấp nhận. Apple chỉ trả tên ở lần cấp quyền đầu tiên. |

## Security

- Không ghi `idToken`, `authorizationCode`, tên hay email ra log.

## Verification

```bash
ak host gate -- npx tsc --noEmit
```

```bash
npx expo lint
```

Kiểm các Success criteria trên máy ngay khi xong phase, bằng development build đã có từ phase 1. Phase 8 chạy lại toàn bộ ma trận.
