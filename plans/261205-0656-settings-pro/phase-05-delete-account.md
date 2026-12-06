---
phase: 5
title: "Xóa tài khoản"
status: in-progress
priority: P1
effort: "8h"
dependencies: [4]
---

# Phase 5: Xóa tài khoản

## Goal

Thêm hàng "Xóa tài khoản" theo yêu cầu của App Store và Google Play. Luồng xoá gồm:

1. hỏi xác nhận;
2. đăng nhập lại;
3. thu hồi token của Apple hoặc Google;
4. xoá bản sao lưu trên cloud;
5. xoá tài khoản Firebase.

Dữ liệu trên máy giữ nguyên, đúng nội dung đã duyệt trong `t.deleteBody`. Customer trên RevenueCat giữ nguyên (quyết định ở Validation Log).

## Context

- Canvas:
  - board `DeleteConfirm`;
  - thẻ cuối của board `SettingsSignedIn` và `SettingsPro` (Đăng xuất, Xóa tài khoản);
  - board `Features`, cột "Cài đặt và tài khoản".
- Báo cáo API, mục 4 (Xoá tài khoản), mục 5 (Chính sách store) và mục 7 (RevenueCat).
- Phần do phase trước tạo: `cloudSync` (phase 1); `busy.ts` (phase 2, mở rộng ở phase 4); meta hợp lệ và kho `BackupInfo` (phase 4).
- Code hiện tại:
  - `src/lib/firebase.ts:83-108` (đăng nhập Google và Apple);
  - `src/lib/backup.ts:16-21` (`refs`: meta ở `users/{uid}`, các part ở `users/{uid}/backup/{i}`);
  - `firestore.rules` (mọi thao tác đều cần claim Pro).

## Key insights

<!-- Updated: Red team 2026-12-05 - thu hồi token ngay sau khi đăng nhập lại -->
- **Thứ tự là bắt buộc.**
  - Authorization code của Apple chỉ dùng được một lần và hết hạn sau 5 phút, còn endpoint thu hồi cần `idToken` còn hiệu lực. Vì vậy thu hồi token chạy ngay sau bước đăng nhập lại, trước mọi bước có thể chậm.
  - Xoá dữ liệu Firestore trước `deleteUser`. Nếu xoá tài khoản trước, dữ liệu thành mồ côi và client không còn quyền xoá.
- **Rules hiện tại chặn người chưa có Pro.** Ai cũng phải xoá được dữ liệu của mình, kể cả khi đã mất Pro. Rules mới chỉ mở đúng phần cần cho việc xoá; đọc nội dung bản sao lưu vẫn cần Pro như hiện nay.
- **Firebase JS SDK không thu hồi được token Apple** từ authorization code. `revokeAccessToken` gửi loại `ACCESS_TOKEN`, mà `expo-apple-authentication` chỉ trả `identityToken` và `authorizationCode`. Đã chốt: làm cách 1 (gọi REST từ app) trước; thử trên máy mà lỗi thì làm cách 2 trước khi phát hành.
<!-- Updated: Red team 2026-12-05 - máy khác còn token -->
- **Máy khác còn token.** Token ID còn hạn tới một giờ sau khi tài khoản bị xoá. Phase 4 cho `backup()` làm mới token trước khi ghi, nên sau `deleteUser` máy khác không tạo lại được bản sao lưu. Còn lại một khe vài giây giữa bước xoá bản sao lưu và `deleteUser`; chấp nhận, không thêm tombstone.
- **Giao dịch mua không mất.** Spend Pro gắn với tài khoản App Store hoặc Google Play. Tài khoản mới (uid mới) khôi phục được Pro bằng "Khôi phục giao dịch mua", với điều kiện RevenueCat đang đặt "Transfer to new App User ID". Customer cũ trên RevenueCat chỉ chứa uid và lịch sử mua, nên được giữ lại.

## Việc cần làm ngoài code

<!-- Updated: Red team 2026-12-05 - deploy rules sớm; hỏi đường dẫn collection của function kit -->
| Việc | Khi nào | Ai làm | Ghi chú |
|---|---|---|---|
| Deploy `firestore.rules` mới | Ngay đầu phase 5, sau khi thử trong Rules Playground | Chủ project Firebase | Repo chưa có `firebase.json`, nên dán vào Firebase console, mục Firestore, Rules. Rules mới tương thích với bản app cũ. Nếu phải lùi rules, bản lùi vẫn phải giữ quyền xoá của chủ tài khoản, vì app mới cần quyền đó |
| Điền "Services ID" và "OAuth code flow configuration" (Team ID, Key ID, khoá .p8) cho provider Apple trong Firebase Authentication | Trước bước thử trên máy | Chủ tài khoản Apple Developer | Cần cho cách 1; câu hỏi 8 |
| Kiểm tra RevenueCat, mục Project settings, Restore behavior, đang là "Transfer to new App User ID" | Trước khi phát hành | Chủ project RevenueCat | Câu hỏi 8 |
| Ghi lại đường dẫn chính xác của `REVENUECAT_CUSTOMERS_COLLECTION` và `REVENUECAT_EVENTS_COLLECTION` trong function kit | Trước bước thử trên máy | Chủ project Firebase | Câu hỏi 7. Nếu collection customers là `users`, document của kit trùng với meta sao lưu ở `users/{uid}`: đổi sang collection khác (hoặc để trống) trước khi phát hành. Nếu có document theo uid ở collection khác, đó là dữ liệu cá nhân cần xoá theo |
| Trang web cho người dùng yêu cầu xoá tài khoản mà không cần mở app, và khai báo trang này trong mục Data safety của Play Console | Trước khi phát hành | Chủ app | Google Play bắt buộc; câu hỏi 6 |
| Cập nhật chính sách quyền riêng tư: những gì bị xoá, những gì giữ lại (dữ liệu trên máy; lịch sử giao dịch ở App Store, Google Play và RevenueCat) | Trước khi phát hành | Chủ app | Câu hỏi 6 |

## Requirements

### Hàng và hộp xác nhận

- **Hàng "Xóa tài khoản"** nằm trong thẻ cuối, ngay dưới "Đăng xuất", chỉ hiện khi đã đăng nhập.
  - Kiểu `danger`, icon `person.fill.badge.minus` / `person_remove`, nhãn `t.deleteAccount`.
  - Đường ngăn với hàng Đăng xuất là `hairline` thụt vào 58.
  - Mờ và không chạm được khi đang có tác vụ chạy.
- **Chạm vào hàng** mở `Alert.alert(t.deleteTitle, t.deleteBody, ...)` với nút `t.cancel` (kiểu `cancel`) và nút `t.delete` (kiểu `destructive`), giống board `DeleteConfirm`.

### Luồng xoá

Toàn bộ chạy trong `runBusy('delete', ...)`. Nếu tự động sao lưu đang chạy, luồng xoá chờ nó xong (tối đa 20 giây, phase 4) rồi mới bắt đầu. Trong lúc chạy:
- hàng Xóa tài khoản hiện vòng xoay ở bên phải;
- các hàng khác mờ, sheet không đóng được (giống board `SettingsBackingUp`);
- tự động sao lưu không chạy chen vào được, vì khoá đang bận.

1. **Đăng nhập lại**, theo `user.providerData[0].providerId`:
   - `apple.com`: gọi `AppleAuthentication.signInAsync({ nonce })`, rồi `reauthenticateWithCredential(user, new OAuthProvider('apple.com').credential({ idToken, rawNonce }))`. Giữ `authorizationCode` cho bước 2.
   - `google.com`: gọi `GoogleSignin.signIn()`, rồi `reauthenticateWithCredential(user, GoogleAuthProvider.credential(idToken))`.
   - Người dùng huỷ: dừng lặng lẽ, không báo lỗi.
   - Chọn nhầm tài khoản (`auth/user-mismatch`) hoặc lỗi khác: rung lỗi, hiện `t.failed`, không xoá gì.
<!-- Updated: Red team 2026-12-05 - kiểm kết quả thu hồi -->
2. **Thu hồi token**, ngay sau bước 1:
   - Apple: cách 1 bên dưới. Response không `ok` thì coi là lỗi.
   - Google: `GoogleSignin.revokeAccess()`.
   - Lỗi thì ghi `console.warn` ở chế độ dev (không kèm token hay code) và vẫn đi tiếp: xoá tài khoản là bắt buộc, thu hồi là nỗ lực tốt nhất. Cách 1 phải được thử thành công trên máy trước khi phát hành (Success criteria).
3. **Xoá bản sao lưu** bằng `deleteBackup()`:
   - đọc meta (`getDoc`);
   - trong một `writeBatch`, xoá các part `0` đến `meta.parts - 1` theo id nếu meta hợp lệ, rồi xoá document `users/{uid}` nếu nó tồn tại. Không cần quyền liệt kê part, vì `backup()` luôn xoá part thừa trong cùng batch nên `meta.parts` luôn đủ.
   - Lỗi thì dừng, hiện `t.failed`, tài khoản vẫn còn.
   <!-- Updated: Red team 2026-12-05 - dọn trạng thái ngay sau khi xoá bản sao lưu -->
   <!-- Updated: Code review 2026-12-06 - giữ cloudSync để máy không tự sao lưu sang tài khoản khác sau khi xoá -->
   - Xoá xong thì gọi ngay `setBackupInfo({ uid, info: null })`, trước bước 4 (kho của phase 4 gắn với uid; `info: null` nghĩa là cloud không còn bản sao lưu, còn `setBackupInfo(null)` nghĩa là chưa tải). Nếu bước 4 lỗi, Cài đặt hiện đúng là cloud không còn bản sao lưu.
   - Không dọn `cloudSync`. Nó vẫn ghi tài khoản này, nên nếu bước 4 lỗi, tự động sao lưu vẫn tạo lại được bản sao lưu cho tài khoản còn đó. Còn khi đăng nhập một tài khoản khác có cloud trống, máy vẫn bị chặn như khi đăng xuất, đúng tiêu chí "chỉ ghi nếu máy chưa đồng bộ với tài khoản nào khác" trong plan.
4. **`deleteUser(user)`.** Gặp `auth/requires-recent-login` hay lỗi khác thì hiện `t.failed`. Người dùng có thể chạy lại luồng xoá.
5. **Dọn dẹp:**
   - `GoogleSignin.signOut().catch(() => {})`;
   - rung `success`.

   `onAuthStateChanged` sẽ gọi `identify(null)`, và hàm này luôn tắt cờ Pro (phase 2). Sheet chuyển sang trạng thái chưa đăng nhập, Home hiện lại nút người, và widget (phase 6, 7) chuyển sang trạng thái khoá.

### Rules mới (`firestore.rules`)

<!-- Updated: Red team 2026-12-05 - quyền tối thiểu cho người chưa có Pro -->
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isOwner(uid) {
      return request.auth != null && request.auth.uid == uid;
    }
    // RevenueCat's Firebase function kit sets this claim to the active entitlements.
    function hasPro() {
      return 'pro' in request.auth.token.get('revenueCatEntitlements', []);
    }
    match /users/{uid} {
      // The owner can always look up and delete their backup, so account deletion works without Pro.
      allow get, delete: if isOwner(uid);
      allow create, update: if isOwner(uid) && hasPro();
      match /backup/{part} {
        allow delete: if isOwner(uid);
        allow read, create, update: if isOwner(uid) && hasPro();
      }
    }
  }
}
```

- Chưa có Pro: chủ tài khoản chỉ đọc được meta (thời điểm, số khoản chi, số part) và xoá được bản sao lưu. Đọc nội dung và ghi vẫn cần Pro, nên ranh giới trả phí giữ như hiện nay.
- Mọi đường dẫn khác bị từ chối như mặc định. Hiện app không có collection con nào khác dưới `users/{uid}`.

## Thu hồi token Apple

<!-- Updated: Validation Session 1 - gọi REST từ app trước, Cloud Function dự phòng; giữ customer trên RevenueCat -->

### Cách 1: gọi REST từ app (đã chốt làm trước)

```ts
const res = await fetch(`https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=${config.apiKey}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Ios-Bundle-Identifier': Constants.expoConfig?.ios?.bundleIdentifier ?? '' },
  body: JSON.stringify({ providerId: 'apple.com', tokenType: 'CODE', token: authorizationCode, idToken: await user.getIdToken() }),
});
if (!res.ok) throw new Error(`revokeToken ${res.status}`);
```

- Request này giống hệt request mà Firebase iOS SDK gửi. Docs REST lại ghi `redirectUri` là bắt buộc với `CODE`, nên cách này chưa được tài liệu hoá cho client khác.
- `fetch` không ném lỗi với mã 4xx hay 5xx, nên phải kiểm `res.ok`. Thiếu bước này thì lỗi thu hồi bị bỏ qua mà không ai biết.
- Phải thử trên development build với một Apple ID thật trước khi phát hành. Thành công nghĩa là Spend biến mất khỏi danh sách trong Cài đặt iPhone, mục Apple ID, "Đăng nhập bằng Apple".
- Bundle ID lấy từ `Constants.expoConfig`, nên không cần thêm gói. Chỉ tài khoản Apple mới cần bước này, và app chỉ cho đăng nhập Apple trên iOS.
- Nếu Firebase từ chối request thì chuyển sang cách 2 trước khi phát hành.

### Cách 2: Cloud Function (phương án dự phòng)

<!-- Updated: Red team 2026-12-05 - sửa spec Cloud Function -->
- Thêm codebase `functions/` (Node 22, TypeScript, `firebase-functions` v2) và `firebase.json`.
- Callable `deleteAccount` (`onCall` của v2):
  - bắt buộc có `request.auth` (v2 không có `context.auth`);
  - bắt buộc vừa đăng nhập lại: `Date.now() / 1000 - request.auth.token.auth_time <= 300`;
  - nhận `{ appleCode?: string }`;
  - dùng secret `APPLE_TEAM_ID`, `APPLE_KEY_ID` và `APPLE_PRIVATE_KEY`.
- Function làm, theo thứ tự:
  1. đổi `appleCode` lấy refresh token qua `POST https://appleid.apple.com/auth/token`. Kiểm `sub` trong `id_token` Apple trả về trùng với uid của provider `apple.com` trong tài khoản người gọi, rồi mới thu hồi qua `POST https://appleid.apple.com/auth/revoke`;
  2. xoá `users/{uid}` bằng `recursiveDelete`, cùng các document của function kit nếu câu hỏi 7 cho biết có;
  3. `getAuth().deleteUser(uid)`.
- Google vẫn thu hồi ở app bằng `GoogleSignin.revokeAccess()`, trước khi gọi function.
- Nếu project đã bật App Check thì đặt `enforceAppCheck: true`. Nếu chưa, hai điều kiện `request.auth` và `auth_time` là đủ, vì function chỉ xoá chính tài khoản của người gọi.
- App chỉ cần đăng nhập lại (để lấy code mới), gọi function, rồi đăng xuất.
- Đánh đổi:
  - cần gói Blaze (function kit vốn đã cần);
  - cần một quy trình deploy và quản lý secret;
  - phải tự bảo trì thêm một codebase.

## Architecture

- **`src/lib/firebase.ts`**
  - Tách hai helper dùng chung cho đăng nhập và đăng nhập lại:
    - `appleCredential()` trả `{ credential, authorizationCode, fullName }`, hoặc `null` khi người dùng huỷ;
    - `googleCredential()` trả credential, hoặc `null` khi huỷ.
  - Thêm `reauthenticate()` trả `{ apple?: { authorizationCode } }`, hoặc `null` khi huỷ.
  - Thêm `revokeApple(code)` (cách 1, có kiểm `res.ok`) và `revokeGoogle()`.
- **`src/lib/backup.ts`**: thêm `deleteBackup()` như bước 3.
- **`src/lib/delete-account.ts`**: `deleteAccount(): Promise<boolean>` chạy năm bước theo thứ tự; trả `false` khi người dùng huỷ. Tách khỏi `firebase.ts`, vì `backup.ts` đã import `firebase.ts` và phải tránh import vòng.
- **Giao diện**: hàng mới và hộp xác nhận nằm trong `src/app/settings/index.tsx`, gọi `runBusy('delete', deleteAccount)`.

## Files

- Tạo: `src/lib/delete-account.ts`.
- Sửa:
  - `src/lib/firebase.ts`, `src/lib/backup.ts`;
  - `src/app/settings/index.tsx`;
  - `firestore.rules`.
- Chỉ khi cách 1 thất bại (cách 2):
  - tạo `functions/` và `firebase.json`;
  - sửa `.gitignore` cho `functions/lib` và `functions/node_modules`.

## Steps

1. Sửa `firestore.rules`. Kiểm tra bằng Rules Playground trong Firebase console:
   - chủ tài khoản không có claim: đọc được meta, xoá được meta và part; không đọc được part, không liệt kê được part, không ghi được;
   - chủ tài khoản có claim: làm được mọi thao tác như hiện nay;
   - người khác: không làm được gì.

   Rồi deploy ngay (xem bảng "Việc cần làm ngoài code").
2. Tách `appleCredential` và `googleCredential`; `signInWithApple` và `signInWithGoogle` dùng lại chúng, hành vi không đổi.
3. Thêm `reauthenticate`, `revokeApple`, `revokeGoogle` và `deleteBackup`.
4. Viết `delete-account.ts`.
5. Thêm hàng Xóa tài khoản và hộp xác nhận.
6. Thử trên development build với một Apple ID và một tài khoản Google dành riêng để thử; kiểm theo Success criteria.
7. Nếu cách 1 thất bại: làm cách 2 và ghi lại lý do trong plan.

## Todo

- [ ] `firestore.rules` mới, đã thử trong Rules Playground và đã deploy
- [x] Helper credential dùng chung; đăng nhập vẫn chạy như cũ
- [x] `reauthenticate`, thu hồi token Apple (kiểm `res.ok`) và Google, `deleteBackup`
- [x] `delete-account.ts` đúng thứ tự năm bước
- [x] Hàng Xóa tài khoản và hộp xác nhận
- [ ] Cách 1 đã thử trên máy; nếu lỗi thì cách 2 đã xong
- [ ] Các việc ngoài code trong bảng ở trên đã có người nhận
- [x] Typecheck và lint sạch

## Success criteria

Phase này chỉ xong khi cách 1 đã được thử trên máy với một Apple ID thật. Nếu cách 1 lỗi, cách 2 phải xong trước khi phát hành.

- **Tài khoản Apple (iOS):** sau khi xoá,
  - `users/{uid}` và các part không còn trong Firestore;
  - user không còn trong Firebase Authentication;
  - Spend không còn trong danh sách "Đăng nhập bằng Apple" của Apple ID;
  - Cài đặt về trạng thái chưa đăng nhập;
  - khoản chi trên máy còn nguyên.
- **Tài khoản Google (iOS và Android):** như trên; Spend không còn trong trang quyền truy cập của tài khoản Google.
- **Huỷ** ở hộp xác nhận hoặc ở hộp đăng nhập lại: không có gì bị xoá, không báo lỗi.
- **Chọn nhầm tài khoản Google** hoặc **mất mạng:** báo `t.failed`, không có gì bị xoá.
- **Tài khoản chưa có Pro** xoá được.
- **Hai máy:** máy B cùng tài khoản, có Pro, đang bật tự động sao lưu và đã đến lịch. Xoá tài khoản ở máy A, rồi đưa máy B ra nền và mở lại: Firestore không có lại `users/{uid}`. Tắt hẳn máy B rồi mở lại: máy B về trạng thái chưa đăng nhập, Pro và widget khoá.
- **Đăng nhập lại bằng cùng Apple ID hoặc Google sau khi xoá:** tạo uid mới; "Khôi phục giao dịch mua" trả lại Pro; sao lưu chạy được.

## Risks

| Giả định | Dấu hiệu sai | Cách xử lý đã định |
|---|---|---|
| Firebase chấp nhận `accounts:revokeToken` với `CODE` mà không cần `redirectUri` | `res.ok` là false khi thử ở bước 6 | Làm cách 2 trước khi phát hành |
| `deleteUser` thành công ngay sau khi đăng nhập lại | Bản sao lưu đã xoá nhưng tài khoản còn | Báo `t.failed`; trạng thái sao lưu đã được dọn ở bước 3; chạy lại luồng là xoá được. Không tự thử lại để tránh hỏi đăng nhập hai lần |
| Máy khác không ghi trong khe vài giây giữa bước 3 và bước 4 | Có `users/{uid}` của uid đã xoá | Chấp nhận; xoá tay trong Firebase console nếu gặp |
| App Review chấp nhận nội dung xác nhận đã duyệt | Bị hỏi về thanh toán khi xoá tài khoản | Spend Pro mua một lần, không có gia hạn. Nếu bị hỏi, thêm câu "Giao dịch mua Spend Pro vẫn khôi phục được" (phải duyệt lại chữ trên canvas) |
| Function kit không bật customers hay events collection | Có document của uid đã xoá trong các collection đó | Câu hỏi 7: xoá bằng cách 2, hoặc ghi rõ trong chính sách quyền riêng tư |

## Security

- Không ghi `authorizationCode`, `idToken`, uid hay email ra log, kể cả ở chế độ dev.
- `apiKey` của Firebase vốn được nhúng trong app, nên dùng được trong request REST. Khoá .p8 của Apple tuyệt đối không được nằm trong app hay repo.

## Verification

```bash
ak host gate -- npx tsc --noEmit
```

```bash
npx expo lint
```
