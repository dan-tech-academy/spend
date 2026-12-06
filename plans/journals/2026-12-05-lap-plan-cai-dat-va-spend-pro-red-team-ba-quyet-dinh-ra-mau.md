---
title: "Lập plan Cài đặt và Spend Pro: red team, ba quyết định, rà mâu thuẫn"
date: 2026-12-05
summary: "Plan 8 phase (79h) cho sheet Cài đặt, bộ icon, tự động sao lưu, xoá tài khoản và widget; đã sửa 15 lỗi red team và 18 chỗ lệch giữa các file."
---

# Lập plan Cài đặt và Spend Pro: red team, ba quyết định, rà mâu thuẫn

## Chuyện đã xảy ra

Plan `plans/261205-0656-settings-pro/` đưa thiết kế canvas (version `1796453336-ad1d`) vào code: 8 phase làm tuần tự, tổng 79h. Phiên này chạy red team, hỏi người dùng ba quyết định, rồi rà nhất quán toàn plan.

Red team bốn reviewer tìm ra 31 lỗi, gộp còn 15 (2 Critical, 5 High, 8 Medium), người dùng nhận cả 15. Hai lỗi Critical:
- Metro thử từng đuôi file trước, rồi mới tới hậu tố nền tảng. Vì vậy `widget.ts` (bản rỗng) thắng `widget.android.tsx`, và widget Android sẽ luôn khoá. Sửa: cả ba file cùng đuôi `.ts`, JSX Android nằm trong `src/widgets/android/`.
- `expo-widgets` v58 bundle riêng file `ios.initialLayout` lúc build và nhúng `initialProps` vào bản build, nên file đó phải là file gọi `createWidget`. Báo cáo nghiên cứu (dòng 56 và 66) cấu hình sai chỗ này.

Ba quyết định của người dùng (Validation Session 1):
- Spend Pro khi chưa đăng nhập: đăng nhập ngay trong sheet. Board `ProSignedOut` phải vẽ và duyệt trước khi code.
- Tự động sao lưu chỉ ghi đè bản của chính máy này, dựa trên `installId`, `cloudSync` và `meta.device`.
- Thu hồi token Apple bằng REST từ app trước, Cloud Function là phương án dự phòng; giữ customer trên RevenueCat.

Một reviewer độc lập rà lại cả 9 file sau khi áp red team, tìm thêm 18 chỗ lệch (2 High, 4 Medium, 12 Low). Đã sửa hết. Ba chỗ đáng nhớ:
- `pro.tsx` tự đóng theo `usePro()` sẽ bị `usePreventRemove` chặn, vì `buyPro()` và `restorePro()` bật cờ Pro khi khoá còn giữ. Phải đóng khi `pro && !isBlocking(busy)`, trong `requestAnimationFrame` như code hiện tại ở `src/app/pro.tsx:46-47`.
- Lần tự sao lưu quá hạn 20 giây vẫn ghi `cloudSync`, vì `backup()` không biết khoá đã mất. Sửa: `runBusy` truyền `isCurrent()` cho tác vụ.
- Trigger "lần đầu `onUser` có uid" cũng bắt lần đăng nhập giữa phiên. Đổi thành "lần báo đầu tiên của `onUser`, nếu lần đó có uid".

## Quyết định

- Các phase làm theo thứ tự cố định từ 1 đến 8, vì phase sau dùng phần do phase trước tạo.
- Bỏ sáu gợi ý sửa: tombstone khi xoá, `runTransaction`, `firebase.json` với deploy bằng CLI, `expo-updates`, chuỗi lỗi mới, dời meta sang collection con. Lý do ghi trong `plan.md`, mục Red Team Review.

## Bài học

- Bản sửa của red team có thể tạo mâu thuẫn mới giữa các file (ví dụ đóng sheet qua `usePro()`), nên lượt rà nhất quán sau đó vẫn đáng làm.
- Hành vi của bundler và bước build (thứ tự resolve của Metro, cách `expo-widgets` build `initialLayout`) phải kiểm bằng docs hoặc source, không lấy từ báo cáo nghiên cứu.

## Việc tiếp theo

- Vẽ board `ProSignedOut` (sáng và tối) trên canvas và chờ duyệt.
- Câu hỏi mở 4 đến 9 trong `plan.md`.
- Người dùng duyệt plan thì chạy `/ak-cook` với `plans/261205-0656-settings-pro/plan.md`.
- Plan chưa commit; chờ người dùng đồng ý.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
