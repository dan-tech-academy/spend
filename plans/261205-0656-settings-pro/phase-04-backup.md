---
phase: 4
title: "Tự động sao lưu"
status: in-progress
priority: P2
effort: "10h"
dependencies: [3]
---

# Phase 4: Tự động sao lưu

## Goal

Khi đã đăng nhập và có Pro, app tự sao lưu theo lịch người dùng chọn: Mỗi 12 giờ, Hằng ngày (mặc định), Hằng tuần hoặc Tắt. Thêm hàng "Tự động sao lưu" vào thẻ tài khoản và một trang con để chọn lịch. Tự động sao lưu chỉ ghi đè bản trên cloud do chính máy này sao lưu hoặc khôi phục lần gần nhất (quyết định ở Validation Log).

## Context

- Canvas, các board:
  - `AutoBackup` (trang chọn lịch);
  - `SettingsSignedIn` và `SettingsPro` (hàng Tự động sao lưu, khi chưa và đã có Pro);
  - `SettingsBackingUp` (ô Sao lưu đang chạy).
- Canvas, board `Features`, cột "Cài đặt và tài khoản".
- Báo cáo API, mục 8 (Thời điểm chạy auto backup).
- Phần do phase trước tạo: `installId`, `cloudSync` và chuỗi `interpolate` (phase 1); `busy.ts` với `isBlocking` và `AccountBlock.tsx` (phase 2); `PageHeader` và `Radio` (phase 3).
- Code hiện tại:
  - `src/lib/backup.ts:16-21` (`refs`: meta ở `users/{uid}`, các part ở `users/{uid}/backup/{i}`), `:23-27` (`backupInfo`), `:29-48` (`backup`) và `:51-70` (`restore`);
  - `src/lib/firebase.ts:67-76` (`hasClaim`);
  - `src/app/account.tsx:93-98`: sao lưu tay, gồm bước chờ claim. Sau phase 2, đoạn này nằm trong `AccountBlock.tsx`.

## Key insights

- **Không cần chạy nền.** Khoản chi chỉ đổi khi app đang mở, nên kiểm tra lúc mở app và lúc rời app là đủ. Không thêm `expo-background-task`.
- **iOS chỉ cho khoảng 5 giây** sau khi app vào nền. Một lần tự sao lưu gồm làm mới token, đọc meta, liệt kê part và commit, tổng cộng khoảng 1 giây khi mạng tốt. Không kịp thì lần mở app sau bù.
- **Ghi nửa chừng không hỏng dữ liệu.** `writeBatch.commit()` là nguyên tử: bị cắt giữa chừng thì bản cũ trên cloud vẫn nguyên.
- **Android bắn sự kiện `background`** cả khi app mở activity của chính nó, ví dụ hộp chọn tài khoản Google hay màn thanh toán của Play. Khoá `busy.ts` chặn được trường hợp này, vì lúc đó đang có tác vụ chạy.
<!-- Updated: Red team 2026-12-05 - chặn ghi đè theo phương án đã chốt; mốc đồng bộ thay cho lastBackup -->
- **Dữ liệu trên máy không gắn với tài khoản.** `spend.db` không có cột uid, còn bản sao lưu nằm theo uid. Nếu không chặn, tự động sao lưu sẽ ghi đè bản trên cloud trong ba trường hợp:
  - cài lại app, đăng nhập, thêm vài khoản chi rồi rời app trước khi khôi phục;
  - máy cũ được mở lại sau khi máy khác đã sao lưu;
  - đăng xuất tài khoản A, đăng nhập tài khoản B trên cùng máy: dữ liệu của A bị đẩy sang B.
- **Phương án đã chốt: chỉ ghi đè bản của chính máy này.** Máy nhớ `cloudSync = { uid, at }`, tức bản trên cloud mà máy này ghi hoặc khôi phục lần gần nhất, với bất kỳ tài khoản nào. Meta trên cloud có thêm `device` là `installId` của máy đã ghi. Quy tắc nằm ở mục "Chặn ghi đè".
- **Hai nguồn, hai việc.** "Lần gần nhất" hiển thị cho người dùng lấy từ `meta.at` trên cloud, vì đó là sự thật mà người dùng quan tâm. `cloudSync` chỉ dùng nội bộ cho lịch và cho việc chặn ghi đè.
- **Người dùng cũ đã có bản sao lưu** từ trước bản cập nhật này: máy không chứng minh được bản trên cloud là của mình, nên tự động sao lưu bỏ qua cho tới khi họ bấm Sao lưu hoặc Khôi phục một lần trên máy đó. Đây là cái giá của phương án đã chốt.
- **Máy khác có thể đã xoá tài khoản.** Token ID còn hạn tới một giờ sau khi tài khoản bị xoá ở máy khác. Vì vậy `backup()` luôn làm mới token trước khi ghi: tài khoản đã bị xoá thì bước này lỗi và không ghi gì.

## Requirements

### Lịch

| Giá trị | Nhãn | Đến lịch khi |
|---|---|---|
| `12h` | `t.every12h` | đã qua ít nhất 12 giờ kể từ lần gần nhất |
| `day` (mặc định) | `t.daily` | lần gần nhất thuộc một ngày trước hôm nay (theo lịch của máy) |
| `week` | `t.weekly` | hôm nay cách ngày của lần gần nhất từ 7 ngày trở lên |
| `off` | `t.off` | không bao giờ |

- "Lần gần nhất" của lịch là `cloudSync.at` khi `cloudSync.uid` là uid hiện tại; nếu không thì xem như chưa có.
- Chưa có lần nào thì xem như đã đến lịch.
<!-- Updated: Red team 2026-12-05 - mốc ở tương lai tính là đến lịch -->
- Lần gần nhất nằm sau thời điểm hiện tại (đồng hồ máy bị chỉnh lùi) thì cũng xem như đã đến lịch. Nếu không, tự động sao lưu sẽ tắt lặng lẽ cho tới khi đồng hồ vượt qua mốc đó.
- "Hằng ngày" và "Hằng tuần" so theo ngày, không theo số giờ. Nếu so theo giờ, người mở app vào cùng một giờ mỗi ngày sẽ bị lùi lịch dần và có ngày không được sao lưu.

### Chặn ghi đè

<!-- Updated: Validation Session 1 - chỉ ghi đè bản của chính máy này -->
Hàm thuần `canOverwrite({ uid, sync, meta, installId })` trong `auto-backup.ts`. `meta` là meta trên cloud nếu hợp lệ, `null` nếu cloud chưa có bản sao lưu.

| Cloud | `cloudSync` của máy | Kết quả |
|---|---|---|
| Trống | Chưa có (máy chưa đồng bộ với tài khoản nào) | Ghi |
| Trống | Cùng uid | Ghi |
| Trống | uid khác | Bỏ qua |
| Có bản sao lưu | Chưa có | Bỏ qua |
| Có bản sao lưu | uid khác | Bỏ qua |
| Có bản sao lưu | Cùng uid, `meta.at === sync.at` | Ghi |
| Có bản sao lưu | Cùng uid, `meta.device === installId` | Ghi |
| Có bản sao lưu | Cùng uid, khác cả hai | Bỏ qua |

- Dòng `meta.device === installId` tự sửa trường hợp commit đã tới server mà app không nhận được phản hồi: lần sau máy nhận ra bản trên cloud là của mình, thay vì bỏ qua mãi.
<!-- Updated: Red team 2026-12-05 - chỉ coi là bản sao lưu khi meta hợp lệ -->
- **Meta hợp lệ** khi `typeof meta.at === 'number' && meta.parts >= 1`. Document `users/{uid}` không có hai trường này (ví dụ do function kit của RevenueCat ghi, xem câu hỏi 7) được coi là cloud trống. Áp dụng cùng quy tắc cho `loadBackupInfo` và `restore`.
- Sao lưu tay không đi qua bước chặn này, vì đó là thao tác có chủ ý, giống hiện nay.

### Tự sao lưu chạy thế nào

<!-- Updated: Red team 2026-12-05 - kiểm lại điều kiện bên trong khoá -->
Kiểm tra lần lượt. Thiếu điều kiện nào thì bỏ qua lặng lẽ, không rung và không báo.

Trước khi lấy khoá (đồng bộ, không gọi mạng):

1. Lịch khác `off`, đã đăng nhập và có Pro (`isPro()`, cờ đang lưu trên máy).
2. Đã đến lịch.
3. Không có tác vụ nào đang giữ khoá (`getBusy() === null`).

Rồi chạy `runBusy('auto', (isCurrent) => backup(db, { guard: true, isCurrent }))`. Bên trong khoá, `backup()` làm theo thứ tự:

4. Đọc khoản chi trên máy. Không có khoản chi nào thì trả `null`, không gọi mạng.
5. Làm mới token (`getIdToken(true)`). Lỗi thì dừng: tài khoản có thể đã bị xoá ở máy khác.
6. Đọc meta, rồi gọi `canOverwrite`. Không được ghi thì trả `null`.
7. Liệt kê part cũ, rồi commit như hiện nay. Meta có thêm `device: installId()`.

Lỗi thì nuốt; ở chế độ dev thì in `console.warn`. Không có claim Pro trong token thì rules từ chối ở bước 6 hoặc 7, và lỗi đó cũng bị nuốt.

### Khi nào kiểm tra

<!-- Updated: Red team 2026-12-05 - bỏ trigger "vừa đăng nhập" -->
- Lần báo đầu tiên của `onUser` trong phiên JS này, và chỉ khi lần đó có uid, tức lúc mở app từ trạng thái tắt hẳn với phiên đã lưu (nhánh mở app). Mở app khi chưa đăng nhập thì lần báo đầu là `null`, và lần đăng nhập sau đó không tính. Lúc đó không có sự kiện `change` của `AppState`, nên bước này thay cho nó.
- Khi `AppState` chuyển sang `active` (nhánh mở app) hoặc `background` (nhánh rời app). Bỏ qua `inactive`, vì iOS cũng bắn trạng thái này khi mở màn đa nhiệm hay có cuộc gọi đến.
- Không kiểm khi người dùng vừa đăng nhập giữa phiên. Lúc đó cờ Pro chưa kịp cập nhật, và người dùng có thể đang định khôi phục.

### Khoá khi tự sao lưu đang chạy

<!-- Updated: Red team 2026-12-05 - khoá có hạn; thao tác tay chờ thay vì bị bỏ -->
Mở rộng `busy.ts` của phase 2:

- **Có hạn.** `'auto'` giữ khoá tối đa 20 giây. Hết hạn thì khoá được trả, và kết quả về muộn của lần đó bị bỏ qua (không ghi `cloudSync`, không cập nhật kho `BackupInfo`). Trả khoá dùng một mã sở hữu, để lần chạy về muộn không trả nhầm khoá của tác vụ khác. `runBusy` truyền cho tác vụ hàm `isCurrent()`, trả true khi lần chạy đó còn giữ khoá; `backup()` hỏi hàm này trước khi ghi `cloudSync` và kho `BackupInfo`. Không có hạn này, một lần ghi treo mạng lúc rời app sẽ khoá Sao lưu, Khôi phục, Đăng xuất và cả Xóa tài khoản cho tới khi tắt hẳn app.
- **Thao tác tay chờ, không bị bỏ.** Khi `'auto'` đang giữ khoá, `runBusy` của thao tác tay đặt ngay trạng thái của nó (ô vừa chạm hiện vòng xoay), chờ lần tự sao lưu xong hoặc hết hạn, rồi mới chạy. Áp dụng cho thao tác người dùng đã xác nhận trong hộp thoại (Khôi phục, Xóa tài khoản), cho nút đăng nhập và cho nút mua trong sheet Spend Pro.
- **`isBlocking(busy)`** đổi thành `busy !== null && busy !== 'auto'`. Mọi chỗ dùng hàm này ở phase 2 tự đổi theo: vẫn vuốt đóng được sheet Cài đặt và sheet Spend Pro, kể cả với phương án dự phòng `gestureEnabled`.
- **Trong Cài đặt:** ô Sao lưu hiện vòng xoay, các hàng khác mờ, giống board `SettingsBackingUp`. Trạng thái này kéo dài tối đa 20 giây.

### Hàng "Tự động sao lưu" (trong thẻ tài khoản, ngay dưới hàng Sao lưu và Khôi phục)

- Icon `clock.arrow.circlepath` / `update`, nhãn `t.autoBackup`.
- Giá trị: có Pro thì là nhãn của lịch đang chọn; chưa có Pro thì là `t.off`, kèm nhãn PRO. Luôn có chevron.
- Chạm: có Pro thì mở `/settings/auto-backup`; chưa có Pro thì mở `/pro`.
- Mờ và không chạm được khi đang có tác vụ chạy, giống các hàng khác.

### Trang Tự động sao lưu (`/settings/auto-backup`, board `AutoBackup`)

- `PageHeader` với tiêu đề `t.autoBackup`.
- Một thẻ gồm 4 hàng theo thứ tự `12h`, `day`, `week`, `off`:
  - cao 48, padding ngang 16, nhãn 16/20/500;
  - bên phải là `Radio` 24 (khi chọn: nền `text`, dấu chọn 11 màu `bg`);
  - giữa các hàng là đường `hairline` thụt vào 16.
- Chạm một hàng: lưu `setPref('autoBackup', id)`, rung `tap`, rồi quay lại Cài đặt, giống prototype trên canvas (liên kết `pick` của board `AutoBackup` trỏ về `SettingsPro`).
- Chú thích thứ nhất, 13/18/500 màu `dim`, lấy từ kho `BackupInfo` (`meta.at` trên cloud):
  - có bản sao lưu: `interpolate(t.lastBackup, { time: stampLabel(at) })`;
  - cloud chưa có: `t.noBackup` thêm dấu chấm;
  - chưa tải xong: bỏ câu này;
  - nối tiếp bằng một dấu cách và `t.autoNote`.
- Chú thích thứ hai: `t.autoSkip`. Giữ nguyên chữ đã duyệt.

## Architecture

- **`src/lib/auto-backup.ts`**
  - `isDue(freq, last, now): boolean`: hàm thuần, theo bảng Lịch, dùng `ymd` và `addDays` có sẵn trong `i18n.ts`.
  - `canOverwrite({ uid, sync, meta, installId }): boolean`: hàm thuần, theo bảng Chặn ghi đè.
  - `runAutoBackup(db): Promise<void>`: chạy các bước ở mục "Tự sao lưu chạy thế nào". Hai nhánh mở app và rời app giờ giống nhau, nên không cần tham số `when`.
  - `AutoBackup()`: component render `null`, đặt trong `SQLiteProvider` ở `_layout.tsx`.
    - Lấy `db` bằng `useSQLiteContext()`.
    - Trong một `useEffect`, đăng ký `AppState.addEventListener('change', ...)` và `onUser(...)` (chỉ xét lần báo đầu tiên, và chỉ khi lần đó có uid), rồi gỡ cả hai khi unmount.
- **`src/lib/backup.ts`**
  - `backup(db, opts?: { guard?: boolean; isCurrent?: () => boolean }): Promise<BackupInfo | null>`:
    - luôn làm mới token trước khi gọi mạng;
    - chỉ đọc meta khi `guard` bật, nên sao lưu tay không tốn thêm lượt đọc;
    - ghi `device: installId()` vào meta;
    - sau `batch.commit()`: `setCloudSync({ uid, at: info.at })` và cập nhật kho `BackupInfo`, trừ khi `isCurrent()` trả false (lần tự sao lưu đã quá hạn). Bỏ qua như vậy vẫn an toàn, vì meta mang `device` của máy này nên lần sau vẫn qua `canOverwrite`.
  - `restore(db)`: bỏ qua meta không hợp lệ (báo `t.failed`). Gọi `setCloudSync({ uid, at: meta.at })` ngay sau `replaceExpenses`, trước `reloadAppAsync()`. Sau `reloadAppAsync()`, JS bị nạp lại nên mọi lệnh phía sau không chạy.
  - **Kho `BackupInfo`** thay cho `backupInfo()`: `loadBackupInfo()`, `useBackupInfo()` (trả `undefined` khi chưa tải, `null` khi cloud trống) và `setBackupInfo()`. `AccountBlock` tải kho khi có Pro như hiện nay; sao lưu tay, tự động sao lưu và phase 5 cập nhật kho; đăng xuất thì xoá kho. Nhờ vậy nút Khôi phục và trang Tự động sao lưu luôn cùng một nguồn.
- **`src/lib/busy.ts`**: kiểu `'auto'`, hạn 20 giây, mã sở hữu (kèm `isCurrent()` truyền cho tác vụ) và hàng chờ của thao tác tay, như mục "Khoá khi tự sao lưu đang chạy".
- **`src/lib/pro.ts`**: xuất `isPro()` trả biến `pro` hiện tại, để code ngoài React đọc được.

## Files

- Tạo:
  - `src/lib/auto-backup.ts`;
  - `src/app/settings/auto-backup.tsx`.
- Sửa:
  - `src/lib/backup.ts`, `src/lib/busy.ts`, `src/lib/pro.ts`;
  - `src/app/_layout.tsx` (đặt `<AutoBackup />`);
  - `src/components/AccountBlock.tsx` (hàng mới; vòng xoay khi `busy === 'auto'`; dùng kho `BackupInfo`).

## Steps

1. Thêm `isPro()`.
2. Sửa `backup.ts`: làm mới token, meta hợp lệ, `device`, `cloudSync`, tuỳ chọn `guard`, kho `BackupInfo`. Chuyển `AccountBlock` sang kho mới.
3. Mở rộng `busy.ts` cho `'auto'`.
4. Viết `auto-backup.ts` gồm `isDue`, `canOverwrite`, `runAutoBackup` và `AutoBackup`, rồi đặt `<AutoBackup />` trong `SQLiteProvider` ở `_layout.tsx`. Kiểm `isDue` và `canOverwrite` bằng tay theo hai bảng ở trên.
5. Thêm hàng Tự động sao lưu vào `AccountBlock.tsx`. Ô Sao lưu hiện vòng xoay cả khi `busy` là `'backup'` lẫn `'auto'`.
6. Viết `settings/auto-backup.tsx`.

## Todo

- [x] `isPro()`
- [x] `backup.ts`: làm mới token, meta hợp lệ, `device`, `cloudSync`, `guard`, kho `BackupInfo`
- [x] `busy.ts`: hạn 20 giây, mã sở hữu, `isCurrent()`, thao tác tay chờ `'auto'`
- [x] `auto-backup.ts` (`isDue`, `canOverwrite`, `runAutoBackup`) và `<AutoBackup />` ở gốc
- [x] Hàng Tự động sao lưu và trang chọn lịch
- [x] Typecheck và lint sạch
- [ ] So với board `AutoBackup` và `SettingsPro` trên máy, cả sáng và tối

## Success criteria

<!-- Updated: Red team 2026-12-05 - thử đồng hồ bằng tài khoản riêng; thêm kịch bản chặn ghi đè -->
Kiểm tra trên máy thật hoặc simulator, dùng tài khoản thử có Pro. Các kịch bản chỉnh đồng hồ dùng một tài khoản thử riêng, không dùng chung với kịch bản khác.

- Lịch Hằng ngày, đã sao lưu hôm nay: rời app rồi mở lại không sao lưu thêm. Chỉnh giờ máy sang ngày hôm sau rồi mở app: có một lần sao lưu, và trang Tự động sao lưu hiện giờ mới.
- Chỉnh giờ máy về lại hôm nay sau kịch bản trên: lần mở app kế tiếp vẫn sao lưu (mốc ở tương lai tính là đến lịch).
- Lịch Tắt: chỉnh giờ máy sang tuần sau, không có lần sao lưu nào.
- Máy không có khoản chi nào: không sao lưu, bản trên cloud giữ nguyên.
- Đang sao lưu tay: rời app không chạy thêm một lần sao lưu chồng lên.
- Tắt mạng rồi rời app: không báo lỗi; bật mạng rồi mở app thì sao lưu.
- Tắt mạng giữa lúc tự sao lưu: sau tối đa 20 giây các hàng hết mờ, và Sao lưu tay chạy được.
- Khôi phục xong: "Lần gần nhất" hiện thời điểm của bản vừa khôi phục.
- Cài lại app trên máy, cloud đã có bản sao lưu: trang Tự động sao lưu hiện giờ của bản trên cloud, và tự động sao lưu không ghi. Khôi phục xong thì tự động sao lưu chạy lại bình thường.
- Hai máy cùng tài khoản: máy B sao lưu sau máy A, rồi mở lại máy A. Máy A không tự ghi đè; Sao lưu tay trên máy A vẫn chạy.
- Đăng xuất tài khoản A (đã sao lưu hoặc khôi phục ít nhất một lần trên máy này), đăng nhập tài khoản B (cloud trống) trên cùng máy: không có bản sao lưu nào được tạo cho B nếu B không bấm Sao lưu.

## Risks

| Giả định | Dấu hiệu sai | Cách xử lý đã định |
|---|---|---|
| 5 giây sau khi vào nền đủ cho một lần ghi trên iOS | Firestore có `at` cũ dù đã rời app lúc đến lịch | Lần mở app tiếp theo sẽ bù. Nếu cần chắc chắn hơn mới làm module gọi `beginBackgroundTask`; plan này không làm |
| Cờ `pro` trên máy khớp với claim trong token | Token chưa có claim nên rules từ chối | Lỗi bị nuốt; lần kiểm sau thử lại với token mới |
| Hai máy cùng bật tự động sao lưu là hiếm | Chỉ một trong hai máy còn tự sao lưu | Chấp nhận: bản sao lưu là một ảnh chụp duy nhất, nên máy còn lại phải sao lưu hoặc khôi phục tay mới tự chạy lại |
| `installId` là riêng của mỗi máy | Chuyển máy bằng bản sao lưu cả máy (iCloud hoặc Google) chép luôn `installId` và `cloudSync` | Chỉ hại khi cả máy cũ lẫn máy mới vẫn dùng song song; chấp nhận |

## Verification

```bash
ak host gate -- npx tsc --noEmit
```

```bash
npx expo lint
```
