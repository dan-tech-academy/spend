---
phase: 8
title: "Kiểm tra trên máy và chuẩn bị phát hành"
status: in-progress
priority: P1
effort: "10h"
dependencies: [1, 2, 3, 4, 5, 6, 7]
---

# Phase 8: Kiểm tra trên máy và chuẩn bị phát hành

## Goal

- Kiểm toàn bộ thay đổi trên máy thật, đối chiếu với từng board đã duyệt.
- Hoàn tất các việc ngoài code mà App Store và Google Play yêu cầu.
- Cập nhật ảnh trong `docs/`.

## Context

- Canvas, version `1796527467-72a5` (bản đã duyệt `1796453336-ad1d` cộng hai board `ProSignedOut`): <https://claude.ai/artifact/D3umXJaH4viCFyf1nNNehb>
- Success criteria của phase 1 đến phase 7.
- Bảng "Việc cần làm ngoài code" trong [phase 5](./phase-05-delete-account.md).

## Requirements

### Kiểm tra tĩnh

Tất cả phải sạch:

```bash
npx expo lint
```

```bash
ak host gate -- npx tsc --noEmit
```

```bash
ak host gate -- npx expo-doctor
```

```bash
npx expo install --check
```

`react-native-android-widget` không có trong danh sách của SDK, nên `expo-doctor` có thể cảnh báo về gói này. Cảnh báo đó được chấp nhận; mọi cảnh báo khác phải xử lý.

### Build

<!-- Updated: Red team 2026-12-05 - eas.json có từ phase 1; thử app tắt hẳn trên bản preview -->
- `eas.json` và biến EAS đã có từ phase 1. Build lại cả hai profile từ code cuối cùng:

  ```bash
  npx eas-cli@latest build --profile development --platform all
  ```

  ```bash
  npx eas-cli@latest build --profile preview --platform all
  ```

- Các kịch bản app tắt hẳn chạy trên bản `preview`: widget qua nửa đêm và JS headless của widget Android (Success criteria của phase 6 và 7), cùng dòng Deep link trong ma trận. Development build cần Metro và mở launcher của dev client trước, nên kết quả không đại diện cho bản phát hành.

### Ma trận kiểm tra

<!-- Updated: Validation Session 1 - thêm dòng Spend Pro khi chưa đăng nhập và các kịch bản nhiều máy -->

Mỗi dòng chạy trên iOS và Android, ở chế độ sáng và tối, với máy đặt tiếng Việt và tiếng Anh. Riêng dòng Widget: kịch bản của phase 6 chạy trên iOS, kịch bản của phase 7 chạy trên Android.

| Phần | Board để đối chiếu | Kịch bản |
|---|---|---|
| Home | `HomeSignedIn`, `HomeViet` | Avatar có ảnh, chữ cái đầu, icon người; chạm mở Cài đặt |
| Cài đặt | `Settings`, `SettingsSignedIn`, `SettingsPro`, `SettingsDark` | Chưa đăng nhập, đã đăng nhập chưa có Pro, có Pro |
| Đang chạy và lỗi | `SettingsSigningIn`, `SettingsBackingUp`, `SettingsError`, `RestoreConfirm` | Các hàng khác mờ; không đóng được sheet; lỗi rung và báo |
| Spend Pro | `Pro`, `ProLoading`, `ProUnavailable`, `ProNoPurchase`, `ProDark` | Mua bằng tài khoản sandbox, khôi phục, không có gói |
| Bộ icon | `IconSets`, `IconSetsLocked`, `IconSetsDark`, `ProIcons` | 4 bộ trên Home, danh sách theo ngày, tab danh mục và Thêm khoản chi |
| Tự động sao lưu | `AutoBackup` | Các kịch bản trong Success criteria của phase 4 |
| Xóa tài khoản | `DeleteConfirm` | Các kịch bản trong Success criteria của phase 5, với Apple ID và tài khoản Google dùng để thử |
| Widget | `Widgets`, `Widget`, `WidgetLocked`, `ProWidget` | Các kịch bản trong Success criteria của phase 6 và phase 7 |
| Rung và chuyển động | `DSSpacing` | Tắt rung; bật Giảm chuyển động trong app và trong cài đặt máy lúc app đang mở |
| Deep link | — | `spend://`, `spend://expense` và `spend://pro`, khi app đang tắt hẳn (bản `preview`) và khi app đang mở |
| Nhiều máy và nhiều tài khoản | `AutoBackup`, `DeleteConfirm` | Các kịch bản hai máy, cài lại app và đổi tài khoản trong Success criteria của phase 4 và phase 5. Xoá tài khoản ở máy A rồi mở máy B: B về chưa đăng nhập, Pro và widget khoá |
| Spend Pro khi chưa đăng nhập | `ProSignedOut` | Đăng nhập ngay trong sheet; tài khoản đã có Pro thì sheet tự đóng |

Mở deep link khi thử:

```bash
xcrun simctl openurl booted spend://expense
```

```bash
adb shell am start -W -a android.intent.action.VIEW -d spend://expense com.dantech.spend
```

### Trợ năng

- VoiceOver và TalkBack đọc đúng:
  - avatar (`t.settings`);
  - nút quay lại (`t.back`);
  - hai công tắc và trạng thái bật hoặc tắt;
  - nhãn PRO và nút chọn (đang chọn hay không).

### Phát hành

- `firestore.rules` mới đã deploy từ đầu phase 5. Nếu phải lùi rules, bản lùi vẫn phải giữ quyền xoá của chủ tài khoản.
- Các việc trong bảng "Việc cần làm ngoài code" của phase 5 đã xong và đã có người xác nhận.
- Thêm profile `production` vào `eas.json` (`autoIncrement` cho số build), rồi thử nhanh bản phát hành qua TestFlight và Play internal testing trước khi gửi duyệt: mở app, đăng nhập, mua thử bằng sandbox, sao lưu, thêm widget.
- Phát hành theo đợt: bật "Phased release" trên App Store Connect và staged rollout trên Play Console (ví dụ 10%, rồi 50%, rồi 100%). Gặp lỗi nặng thì dừng đợt, sửa, rồi gửi bản mới.
- Ghi chú cho App Review: đường dẫn tới chức năng xoá tài khoản (Cài đặt, Xóa tài khoản).
- Google Play Console: khai báo link trang xoá tài khoản trong mục Data safety.
- Thông báo giấy phép MIT của Phosphor Icons và Fluent Emoji được thể hiện theo cách đã chốt ở câu hỏi 5.

### Tài liệu

- `docs/account.png` chụp sheet tài khoản cũ, nay đã bị xoá. Thay bằng `docs/settings.png` chụp sheet Cài đặt mới, cùng cỡ và cách chụp với các ảnh khác trong `docs/`. Chụp khi chưa đăng nhập hoặc bằng tài khoản thử, để ảnh trong repo không có tên hay email thật.
- Hỏi người dùng có muốn xoá các trang canvas đã cũ hay không (câu hỏi 9). Không tự xoá.

## Todo

- [x] Kiểm tra tĩnh sạch
- [ ] Development build và bản `preview` cho hai nền tảng từ code cuối cùng
- [ ] Ma trận kiểm tra đã chạy hết; lỗi tìm được đã sửa ở phase tương ứng
- [ ] Trợ năng
- [ ] Rules đã deploy; các việc ngoài code đã xong
- [x] Profile `production` trong `eas.json`
- [ ] Bản phát hành đã thử qua TestFlight và Play internal testing; phát hành theo đợt
- [ ] Ảnh trong `docs/`

## Success criteria

- Mọi dòng của ma trận đều qua, trên cả hai nền tảng, ở cả sáng lẫn tối, tiếng Việt lẫn tiếng Anh.
- Không còn chỗ nào import `expo-haptics` ngoài `src/lib/haptics.ts`, và không còn route `/account`.
- Rules mới đã chạy trên project Firebase thật, và đã thử xoá bằng tài khoản chưa có Pro.
- Các dòng "app tắt hẳn" đã qua trên bản `preview`, và bản phát hành đã qua bước thử nhanh trên TestFlight và Play internal testing.

## Risks

| Giả định | Dấu hiệu sai | Cách xử lý đã định |
|---|---|---|
| Có máy Android dùng launcher không hỗ trợ pin để thử | Chỉ thử được trường hợp có hỗ trợ | Thử nhánh không hỗ trợ bằng cách tạm cho `isSupported` trả `false` trong development build, rồi bỏ thay đổi đó |
| Tài khoản sandbox của App Store và tester của Play mua được gói trọn đời | Không mua thử được | Thử phần mở khoá bằng cách cấp entitlement thủ công trong dashboard RevenueCat |
