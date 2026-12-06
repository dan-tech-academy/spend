---
title: "Cài đặt, Spend Pro, bộ icon và widget: code xong 7 phase"
date: 2026-12-06
summary: "Code phase 1–7 xong, kiểm tra tĩnh phase 8 sạch; review sửa 3 lỗi, còn các việc trên máy và phát hành"
---

# Cài đặt, Spend Pro, bộ icon và widget: code xong 7 phase

## Chuyện gì đã xảy ra

Plan `plans/261205-0656-settings-pro` đã có code cho đủ 7 phase, trên branch `claude/eloquent-cori-jls9ch`:

- `803c1b0`: prefs, rung và giảm chuyển động.
- `d03f42b`: sheet Cài đặt và avatar.
- `0ab30a0`: bộ icon.
- `801ca43`: tự động sao lưu.
- `80759c5`: xoá tài khoản.
- `31a60b3`: widget iOS.
- `0ac11d5`: widget Android.

Phase 8 chỉ làm được phần trong container (`bed3761`):

- `expo` được nâng lên 58.1.1 và `expo-router` lên 58.0.34, vì `expo install --check` báo hai bản vá này chậm so với SDK.
- `expo-doctor` qua đủ 20/20 mục, kể cả với `react-native-android-widget`.
- `eas.json` có thêm profile `production`, đặt `autoIncrement`.

Mỗi phase giao cho một agent làm. Sau mỗi phase, em review diff, chạy tsc và lint rồi commit. Có hai lỗi phải sửa tay:

- Ở phase 4, agent biến `￿` trong regex thành ký tự U+FFFF thật.
- Dấu check của Radio cỡ 12, trong khi thiết kế là 11.

## Review cuối và các lỗi đã sửa (`ddeac72`)

Agent review đọc toàn bộ diff `ad4cb2e..0ac11d5` và không thấy lỗi Critical. Ba lỗi sau đã sửa:

- **Xoá tài khoản gọi `setCloudSync(null)`.** Sau đó, đăng nhập một tài khoản khác có cloud trống thì `canOverwrite` cho phép ghi, và khoản chi trên máy bị tự sao lưu sang tài khoản đó. Lỗi do bước 3 của phase 5 trái với tiêu chí trong plan.md. Code giờ giữ `cloudSync`, và phase 5 đã sửa theo.
- **Tự động sao lưu bị chặn thì đọc cloud mỗi lần mở hoặc rời app.** Ai đã có bản sao lưu từ trước bản cập nhật đều gặp. Code giờ nhớ lần bị từ chối theo uid và `cloudSync`, trong phiên JS.
- **`identify` lỗi để lại `customer` sai.** Nếu `logIn` lỗi, việc mua vẫn chạy cho customer cũ của RevenueCat. `pro.ts` giờ tách `linked`, tức uid mà cửa hàng đã xác nhận. Lấy giá, mua và khôi phục đều qua `ready()`, hàm này gọi lại cửa hàng một lần trước khi báo không khả dụng.

Chưa sửa: một lần tự sao lưu treo quá 20 giây, đúng lúc xoá tài khoản, có thể ghi lại `users/{uid}` sau khi đã xoá. Lỗi rất hiếm gặp. Muốn sửa thì luồng xoá phải chờ một request có thể không bao giờ xong, nên lỗi này được ghi lại như giới hạn đã biết.

## Quyết định

- Giữ `resizeMode` mặc định (`none`) cho widget Android. `widgetCategory` mặc định là `home_screen`, nên số tiền không hiện trên màn hình khoá.
- Không lấy ảnh canvas thay cho ảnh chụp app thật: `docs/settings.png` phải chụp trên máy hoặc simulator.

## Việc tiếp theo

Các việc này cần máy hoặc tài khoản, nên là của người dùng:

- Development build và bản `preview`.
- Ma trận kiểm tra trên máy.
- Deploy `firestore.rules`.
- Cấu hình OAuth code flow của Apple, và thử `revokeToken`.
- Câu hỏi 7: collection mà function kit của RevenueCat dùng.
- Trang web xoá tài khoản và mục Data safety.
- TestFlight và Play internal testing, rồi phát hành theo đợt.
- Ảnh `docs/settings.png`.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
