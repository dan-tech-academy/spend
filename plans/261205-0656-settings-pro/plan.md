---
title: "Cài đặt, Spend Pro, bộ icon và widget"
description: "Thay sheet tài khoản bằng sheet Cài đặt; thêm bộ icon danh mục, tự động sao lưu, xoá tài khoản và widget cho Spend Pro."
status: in-progress
priority: P1
effort: "79h"
branch: "claude/eloquent-cori-jls9ch"
tags: [settings, pro, icons, backup, account, widget]
created: 2026-12-05
---

# Cài đặt, Spend Pro, bộ icon và widget

## Overview

Plan này đưa thiết kế đã duyệt trên canvas vào code. Canvas: version `1796527467-72a5` (bản đã duyệt `1796453336-ad1d` cộng hai board `ProSignedOut`), <https://claude.ai/artifact/D3umXJaH4viCFyf1nNNehb>.

Nội dung chính:
- Avatar ở Home mở sheet Cài đặt, thay cho sheet tài khoản hiện tại.
- Spend Pro có thêm hai quyền lợi: bộ icon danh mục và widget màn hình chính.
- Thêm tự động sao lưu, xoá tài khoản, công tắc rung và công tắc giảm chuyển động.

Plan đã qua red team và một phiên xác nhận với người dùng. Kết quả ghi ở hai mục cuối file.

Nghiên cứu nền:
- [API và ràng buộc cho Settings và Spend Pro](../reports/261205-0619-research-settings-pro-implementation.md)
- [Bộ icon và màu danh mục](../reports/261205-0209-research-category-icons-colors.md)

## Phases

| # | Phase | Effort | Phụ thuộc | Trạng thái |
|---|---|---|---|---|
| 1 | [Nền tảng: cài đặt trên máy, rung, giảm chuyển động, chuỗi](./phase-01-foundation.md) | 6h | — | Code xong, chờ thử trên máy |
| 2 | [Sheet Cài đặt, avatar và Spend Pro](./phase-02-settings-sheet.md) | 14h | 1 | Code xong, chờ thử trên máy |
| 3 | [Bộ icon danh mục](./phase-03-icon-sets.md) | 7h | 2 | Code xong, chờ thử trên máy |
| 4 | [Tự động sao lưu](./phase-04-backup.md) | 10h | 3 | Code xong, chờ thử trên máy |
| 5 | [Xóa tài khoản](./phase-05-delete-account.md) | 8h | 4 | Code xong, chờ thử trên máy |
| 6 | [Widget màn hình chính trên iOS](./phase-06-widget-ios.md) | 12h | 5 | Code xong, chờ thử trên máy |
| 7 | [Widget màn hình chính trên Android](./phase-07-widget-android.md) | 12h | 6 | Code xong, chờ thử trên máy |
| 8 | [Kiểm tra trên máy và chuẩn bị phát hành](./phase-08-qa-release.md) | 10h | 1–7 | Kiểm tra tĩnh xong, chờ thử trên máy và phát hành |

- Làm theo đúng thứ tự từ 1 đến 8, không làm song song:
  - phase 2, 3, 5 và 6 cùng thêm hàng vào `src/app/settings/index.tsx`, còn phase 4 thêm hàng vào `AccountBlock.tsx` của phase 2;
  - phase sau dùng phần do phase trước tạo; mục Context của từng phase liệt kê các phần đó.
- Phase 1 tạo `eas.json` với hai profile `development` và `preview`, rồi dựng development build. Bản `preview` dựng khi phase 6 và 7 cần. Các phase sau thử trên máy bằng các build này, và dựng lại khi thêm gói có mã native.
- Sau mỗi phase, typecheck và lint phải sạch.
- Số dòng code trích trong các phase là của commit `25b2c8f`. Phase trước sửa file nào thì số dòng ở file đó dịch, nên khi làm hãy tìm theo tên hàm hoặc đoạn code đi kèm.

## Acceptance criteria

- Mọi board của Cài đặt, Spend Pro, bộ icon, tự động sao lưu, xoá tài khoản và widget trên canvas đều có bản tương ứng trên iOS và Android, ở chế độ sáng và tối, tiếng Việt và tiếng Anh. Board `ProSignedOut` được vẽ trước khi code phần đó.
- Chưa có Pro:
  - Sao lưu, Khôi phục, Tự động sao lưu và thẻ Spend Pro đều mở sheet Spend Pro;
  - vẫn xem trước được bộ icon và widget.
- Chưa đăng nhập: đăng nhập được ngay trong sheet Spend Pro. Xong thì sheet hiện giá, hoặc tự đóng nếu tài khoản đã có Pro.
- Xoá tài khoản đạt yêu cầu của Apple (guideline 5.1.1(v)) và Google Play:
  - xoá được ngay trong app;
  - token Apple hoặc Google được thu hồi;
  - có trang web để yêu cầu xoá.
- Không thay đổi nào làm mất dữ liệu:
  - xoá tài khoản giữ khoản chi trên máy;
  - tự động sao lưu chỉ ghi đè bản trên cloud do chính máy này sao lưu hoặc khôi phục lần gần nhất; khi cloud trống, chỉ ghi nếu máy chưa đồng bộ với tài khoản nào khác.
- Số chi tiêu không lộ ra ngoài app: widget khi chưa có Pro không có số tiền, và trên iOS số tiền bị che khi máy đang khoá.
- `npx expo lint`, `npx tsc --noEmit` và `npx expo-doctor` sạch, trừ cảnh báo đã chấp nhận ở phase 8.
- Bản phát hành đã thử qua TestFlight và Play internal testing trước khi gửi duyệt, và được phát hành theo đợt.

## Quyết định đã chốt

- **Điều hướng:** route `settings` dùng `presentation: 'modal'` với stack lồng, vì trên Android formSheet không hỗ trợ stack lồng. Sheet Spend Pro vẫn là formSheet.
- **Khoá tác vụ:** `src/lib/busy.ts` là khoá chung cho đăng nhập, sao lưu, khôi phục, tự động sao lưu, xoá tài khoản và mua.
  - `isBlocking(busy)` quyết định chỗ nào bị chặn. Tự động sao lưu (`'auto'`) không chặn việc đóng sheet.
  - Tự động sao lưu giữ khoá tối đa 20 giây. Thao tác tay bấm lúc đó sẽ chờ, không bị bỏ.
- **Giảm chuyển động:** app tự tính giá trị hiệu lực rồi truyền vào `ReducedMotionConfig`. Hiệu ứng co khi nhấn vẫn giữ.
- **Rung:** giữ loại rung hiện tại ở từng chỗ, chỉ thêm công tắc.
- **Icon:** `react-native-svg` với path trích một lần từ `@iconify-json/ph` 1.2.2 và `@iconify-json/fluent-emoji-flat` 1.2.6, commit kèm nguồn và giấy phép. Không có script sinh, không thêm devDependency, không dùng `phosphor-react-native`.
- **Widget:**
  - iOS dùng `expo-widgets` với `@expo/ui`. File gọi `createWidget` cũng là file khai báo ở `initialLayout`.
  - Android dùng `react-native-android-widget` 0.26.1 (ghim đúng bản), cùng module cục bộ `widget-pin` để biết launcher có hỗ trợ ghim không. Widget tự cập nhật mỗi giờ.
  - Ba file `widget.ts`, `widget.ios.ts` và `widget.android.ts` cùng đuôi `.ts`, để Metro chọn đúng bản theo nền tảng.
  - Chưa có Pro thì widget ở trạng thái khoá, không có số tiền. Preview trong app dùng dữ liệu mẫu cố định.
- **Tự động sao lưu:**
  - chỉ chạy khi mở hoặc rời app, không dùng `expo-background-task`;
  - chỉ ghi đè bản trên cloud do chính máy này sao lưu hoặc khôi phục lần gần nhất, dựa trên `installId` và `cloudSync`;
  - người đã có bản sao lưu từ trước bản cập nhật này phải bấm Sao lưu hoặc Khôi phục một lần trên máy đó, rồi tự động sao lưu mới chạy;
  - "Lần gần nhất" hiển thị mốc của bản trên cloud.
- **Spend Pro khi chưa đăng nhập:** đăng nhập ngay trong sheet bằng hai nút Apple và Google. Board `ProSignedOut` và `ProSignedOutDark` đã vẽ (canvas `1796527467-72a5`) theo yêu cầu "làm hết theo thiết kế"; người dùng xem lại trên canvas.
- **Xoá tài khoản:**
  - thứ tự: hỏi xác nhận, đăng nhập lại, thu hồi token, xoá bản sao lưu rồi dọn ngay `cloudSync` và kho `BackupInfo`, `deleteUser`, rồi đăng xuất Google Sign-In;
  - thu hồi token Apple bằng cách gọi REST từ app (cách 1). Thử trên máy mà lỗi thì làm Cloud Function (cách 2) trước khi phát hành;
  - khoản chi trên máy giữ nguyên, đúng nội dung `t.deleteBody` đã duyệt. Customer trên RevenueCat cũng giữ nguyên.
- **Rules:** chủ tài khoản đọc (`get`) và xoá meta, xoá các part mà không cần Pro. Đọc nội dung bản sao lưu, tạo và sửa vẫn cần claim Pro. Rules được deploy ngay đầu phase 5 qua Firebase console; bản lùi nào cũng phải giữ quyền xoá của chủ tài khoản.
- **Build và phát hành:** `eas.json` có profile `development` và `preview` từ phase 1; các kịch bản app tắt hẳn chạy trên bản `preview`. Phase 8 thêm profile `production`, thử bản phát hành qua TestFlight và Play internal testing, rồi phát hành theo đợt.

## Giả định quan trọng

- **Build:** có quyền vào tài khoản Expo để build bằng EAS (từ phase 1), và tài khoản Apple Developer để đăng ký máy thử iOS.
- **Firebase:** project đang ở gói Blaze, vì function kit của RevenueCat cần, nên Cloud Function ở phase 5 (cách 2, phương án dự phòng) làm được nếu cần.
- **Claim Pro:** claim `revenueCatEntitlements` vẫn do function kit đặt như hiện nay.
- **Quyền truy cập:** có người vào được Firebase console, App Store Connect, Play Console và dashboard RevenueCat để làm các việc ngoài code.

## Câu hỏi mở

Câu hỏi 1 đến 3 đã có câu trả lời (xem Validation Log, phiên 1). Các câu còn lại giữ số cũ, vì các file phase gọi theo số.

4. **Màu chữ phụ `dim`** (phase 1 và 6): đổi `#8A8A8E` thành `#6E6E73` để đạt mức tương phản 4,5:1 hay giữ nguyên? Mặc định là giữ nguyên.
5. **Thông báo giấy phép MIT** (phase 3 và 8) của Phosphor Icons và Fluent Emoji đặt ở đâu? Đề xuất: thêm hàng "Giấy phép" ở cuối Cài đặt. Hàng này phải vẽ trên canvas và được duyệt trước.
6. **Trang web xoá tài khoản** mà Google Play yêu cầu, và chính sách quyền riêng tư, sẽ đặt ở đâu (phase 5)?
7. **Function kit của RevenueCat** (phase 5): có bật `REVENUECAT_CUSTOMERS_COLLECTION` hoặc `REVENUECAT_EVENTS_COLLECTION` không, và đường dẫn chính xác là gì? Nếu collection customers là `users`, document của kit trùng với meta sao lưu ở `users/{uid}`, nên phải đổi sang collection khác trước khi phát hành.
8. **Cấu hình Apple và RevenueCat** (phase 5):
   - Firebase Authentication đã điền "OAuth code flow configuration" cho Apple chưa? Cách 1 cần mục này.
   - RevenueCat có đang đặt "Transfer to new App User ID" không?
9. **Trang canvas cũ** (phase 8): có xoá các trang canvas đã gộp vào trang chính không?

## Red Team Review

### Session — 2026-12-05

**Findings:** 15 (15 accepted, 0 rejected), gộp từ 31 lỗi của bốn reviewer
**Severity breakdown:** 2 Critical, 5 High, 8 Medium

| # | Finding | Severity | Disposition | Applied To |
|---|---------|----------|-------------|------------|
| 1 | Widget Android lúc nào cũng khoá: Metro chọn bản rỗng `widget.ts` trước `widget.android.tsx` | Critical | Accept | Phase 6, 7 |
| 2 | Build iOS hỏng: `initialLayout` phải trỏ tới file gọi `createWidget`, và `initialProps` bị nhúng lúc build | Critical | Accept | Phase 6 |
| 3 | Sau khi xoá tài khoản, máy khác còn token vẫn tạo lại được bản sao lưu | High | Accept | Phase 4, 5, 8 |
| 4 | Thu hồi token Apple không kiểm kết quả; spec Cloud Function dùng `context.auth` thế hệ 1, thiếu kiểm đăng nhập gần đây và làm rơi bước thu hồi Google | High | Accept | Phase 5 |
| 5 | Tự động sao lưu: chặn ghi đè tự khoá vĩnh viễn khi mất phản hồi; đẩy dữ liệu máy sang tài khoản vừa đăng nhập; "Lần gần nhất" lấy từ máy thay vì cloud | High | Accept | Phase 1, 4 |
| 6 | `users/{uid}` có thể trùng document của function kit RevenueCat | High | Accept | Phase 4, 5; câu hỏi 7 |
| 7 | Phát hành không có đường lùi: chỉ thử trên development build, không phát hành theo đợt, rules dán tay mà không có thời điểm rõ | High | Accept | Phase 1, 6, 7, 8 |
| 8 | Cờ Pro còn bật sau khi mất phiên | Medium | Accept | Phase 2 |
| 9 | Khoá thao tác: kiểm điều kiện ngoài khoá; thao tác tay bị bỏ khi tự động sao lưu đang chạy; khoá không có hạn | Medium | Accept | Phase 2, 4 |
| 10 | Rules mở `read` (cả `list`) cho người chưa có Pro | Medium | Accept | Phase 5 |
| 11 | Số chi tiêu và danh tính lộ ra ngoài app: widget khi máy khoá, ảnh Cài đặt trong `docs/` | Medium | Accept | Phase 6, 7, 8 |
| 12 | Script sinh icon chỉ kiểm tên phần tử, không kiểm giá trị; gói icon chưa ghim bản | Medium | Accept | Phase 3 |
| 13 | Tên Apple không hiện ở lần đăng nhập đầu | Medium | Accept | Phase 2 |
| 14 | Widget: năm thừa ở các entry tháng 1; preview chưa dùng dữ liệu mẫu; Android cập nhật mỗi 30 phút, tốn pin | Medium | Accept | Phase 6, 7 |
| 15 | Sáu dữ kiện sai; thứ tự phase ghi là tuỳ ý dù phase sau dùng phần của phase trước | Medium | Accept | plan.md; Phase 2, 4, 5, 6, 7 |

Người dùng chọn "Áp dụng 15 lỗi đã nhận" và không sửa cách sửa nào.

Gợi ý sửa đã bỏ:

| Gợi ý | Lý do bỏ |
|---|---|
| Tombstone `deleted/{uid}` khi xoá tài khoản | `backup()` làm mới token trước khi ghi, nên sau `deleteUser` máy khác không ghi được nữa. Khe còn lại vài giây, đã ghi ở Risks của phase 5. |
| Gói bước đọc meta và bước ghi vào `runTransaction` | Khe giữa đọc và ghi chỉ mở khi hai máy tự động sao lưu đúng cùng lúc. Khi đó bản trên cloud là của máy ghi sau, còn dữ liệu của máy kia vẫn ở trên máy đó. |
| `firebase.json` và deploy rules bằng CLI | Repo chưa dùng Firebase CLI và chỉ có một file rules. Thử trong Rules Playground rồi dán trên console là đủ; phase 5 ghi rõ lúc deploy và quy tắc khi lùi. |
| Thêm `expo-updates` để có đường lùi | Thử bản phát hành qua TestFlight và Play internal testing, rồi phát hành theo đợt, đã cho đường lùi mà không thêm kênh cập nhật mới. |
| Thêm chuỗi lỗi riêng khi bước xoá thất bại | Giữ đúng chữ đã duyệt trên canvas. |
| Dời meta sang collection con | Phải chuyển chỗ lưu bản sao lưu của người dùng hiện tại. Kiểm meta hợp lệ cùng câu hỏi 7 đã đủ. |

### Whole-Plan Consistency Sweep

- Files reread: plan.md, phase-01-foundation.md, phase-02-settings-sheet.md, phase-03-icon-sets.md, phase-04-backup.md, phase-05-delete-account.md, phase-06-widget-ios.md, phase-07-widget-android.md, phase-08-qa-release.md. Một reviewer độc lập đọc lại cả 9 file, cộng một lượt tìm theo các từ khoá cũ.
- Decision deltas checked: 18 (15 lỗi red team và 3 quyết định ở Validation Log)
- Reconciled stale references: 21
- Unresolved contradictions: 0

Các chỗ sửa đáng chú ý trong lượt rà:
- `pro.tsx` chỉ tự đóng khi đã có Pro và khoá đã nhả, vì mua hoặc khôi phục bật cờ Pro lúc khoá còn giữ (phase 2).
- Thứ tự xoá tài khoản trong plan.md khớp với phase 5: dọn `cloudSync` và kho `BackupInfo` ngay sau khi xoá bản sao lưu.
- Lần tự sao lưu đã quá hạn không ghi `cloudSync`: `runBusy` truyền `isCurrent()` cho `backup()` (phase 4).
- Bản chụp của `useUser()` lấy `providerId` từ `providerData[0]`, và hàng Cài đặt ghép được giá trị, nhãn PRO và chevron (phase 2).
- Trigger `onUser` của tự động sao lưu chỉ xét lần báo đầu tiên; kịch bản đổi tài khoản ghi rõ điều kiện tài khoản cũ đã đồng bộ trên máy (phase 4).

## Validation Log

### Session 1 — 2026-12-05

**Trigger:** Câu hỏi mở 1 đến 3 cần người dùng quyết định trước khi code. Hỏi cùng lượt với kết quả red team.
**Questions asked:** 3

#### Questions & Answers

1. **[Scope]** Spend Pro gắn với tài khoản. Vì vậy người chưa đăng nhập mở sheet Spend Pro hiện chỉ thấy "Chưa khả dụng", và canvas chưa có board cho trường hợp này. Sheet Spend Pro nên làm gì với người chưa đăng nhập?
   - Options: Đăng nhập ngay trong sheet (Recommended) | Nút "Đăng nhập để mua" | Mua không cần tài khoản
   - **Answer:** Đăng nhập ngay trong sheet (Recommended)
   - **Rationale:** Quyết định luồng mua của người chưa đăng nhập, và thêm một board phải duyệt trước khi code phase 2.

2. **[Risks]** Tự động sao lưu ghi đè toàn bộ bản trên cloud bằng dữ liệu đang có trên máy. Ba trường hợp có rủi ro: cài lại app rồi thêm vài khoản chi; máy cũ mở lại sau khi máy khác đã sao lưu; đăng nhập tài khoản khác trên cùng máy, khiến dữ liệu máy bị đẩy sang tài khoản đó. Chặn thế nào?
   - Options: Chỉ ghi đè bản của chính máy này (Recommended) | Phải sao lưu hoặc khôi phục tay trước | Giữ như đã duyệt
   - **Answer:** Chỉ ghi đè bản của chính máy này (Recommended)
   - **Rationale:** Quyết định khi nào tự động sao lưu được thay bản trên cloud, tức là dữ liệu nào có thể bị ghi đè.

3. **[Architecture]** Khi xoá tài khoản, app phải thu hồi token Sign in with Apple, và cần quyết định có xoá luôn customer trên RevenueCat hay không. Làm theo cách nào?
   - Options: Gọi REST từ app, thử trước (Recommended) | Cloud Function ngay từ đầu
   - **Answer:** Gọi REST từ app, thử trước (Recommended)
   - **Rationale:** Quyết định có cần thư mục `functions/` và secret của Apple hay không, và dữ liệu nào trên RevenueCat còn lại sau khi xoá.

#### Confirmed Decisions

- Spend Pro khi chưa đăng nhập: đăng nhập ngay trong sheet — người dùng không phải rời sheet, và Pro vẫn gắn với uid.
- Tự động sao lưu: chỉ ghi đè bản của chính máy này — chặn cả ba trường hợp rủi ro mà không đổi chữ đã duyệt.
- Thu hồi token Apple: gọi REST từ app và thử trên máy trước, lỗi thì làm Cloud Function trước khi phát hành; customer trên RevenueCat giữ nguyên — không cần server nếu cách 1 chạy được.

#### Action Items

- [x] Phase 2: thêm trạng thái chưa đăng nhập vào sheet Spend Pro, cùng bước vẽ và duyệt board `ProSignedOut`.
- [x] Phase 1 và 4: thêm `installId`, `cloudSync` và `canOverwrite`; "Lần gần nhất" hiển thị mốc trên cloud.
- [x] Phase 5: làm cách 1 trước, cách 2 là phương án dự phòng; bỏ bước xoá customer trên RevenueCat và `REVENUECAT_SECRET_KEY`.
- [x] Vẽ board `ProSignedOut` (sáng và tối) trên canvas, version `1796527467-72a5`, trước khi code phần đó ở phase 2.
- [ ] Điền "OAuth code flow configuration" cho Apple trong Firebase trước khi thử cách 1 trên máy (câu hỏi 8).

#### Impact on Phases

- Phase 1: prefs có thêm `installId` và `cloudSync`.
- Phase 2: sheet Spend Pro có trạng thái chưa đăng nhập với hai nút đăng nhập, theo board `ProSignedOut`.
- Phase 4: tự động sao lưu theo bảng "Chặn ghi đè"; người đã có bản sao lưu từ trước phải sao lưu hoặc khôi phục tay một lần.
- Phase 5: thu hồi token Apple bằng cách 1, cách 2 dự phòng; customer trên RevenueCat giữ nguyên.
- Phase 8: thêm kịch bản hai máy, cài lại app, đổi tài khoản, và Spend Pro khi chưa đăng nhập.

Rà toàn plan sau phiên này: xem Whole-Plan Consistency Sweep trong mục Red Team Review.
