# Review code: Cài đặt + Spend Pro (ad4cb2e..0ac11d5)

## Kết luận

Phần lõi đúng hơn mức thường thấy. `busy.ts` không có race: hàng chờ, mã sở hữu, hạn 20 giây và `isCurrent()` đều đúng. Mình đã lần từng đường đi, kể cả lúc hết hạn đúng lúc tác vụ chờ được chạy và lúc app bị treo trong nền. `canOverwrite` và `isDue` khớp từng dòng với hai bảng ở phase 4. `firestore.rules` đúng phạm vi đã chốt, và typecheck sạch (`ak host gate -- npx tsc --noEmit`, exit 0). Mình không tìm thấy lỗi Critical. Có 1 lỗi Important: bước xoá tài khoản dọn `cloudSync`, và việc này làm mất đúng lớp chặn mà acceptance criterion trong plan.md hứa. Kết quả là dữ liệu trên máy của tài khoản vừa xoá có thể tự sao lưu sang tài khoản đăng nhập sau. Ngoài ra có 3 lỗi Minor: một lần tự sao lưu đã quá hạn vẫn có thể ghi lại bản sao lưu sau khi tài khoản bị xoá; chi phí lặp lại mỗi lần đổi trạng thái app khi bước chặn ghi đè từ chối; và `identify` thất bại để lại `customer` sai. Nên sửa lỗi Important trước khi phát hành. Các lỗi Minor có thể theo dõi tiếp.

Phạm vi: 7 commit 803c1b0..0ac11d5, khoảng 3.800 dòng thêm, không tính `package-lock.json`, `plans`, `assets`. HEAD đã có thêm `bed3761` và `f4f3a02` trong lúc review. Hai commit này nằm ngoài phạm vi; `bed3761` chỉ đổi phiên bản trong `package.json` và thêm profile `production` trong `eas.json`.

## Các lỗi, xếp theo mức độ

### [Important] 1. Xoá tài khoản dọn `cloudSync`, nên máy tự sao lưu dữ liệu sang tài khoản khác

- **Chỗ:** `src/lib/delete-account.ts:43`, kết hợp với `src/lib/auto-backup.ts:51-57` (`canOverwrite`) và `:66-67`.
- **Kịch bản:**
  1. Máy đang đăng nhập tài khoản A, đã sao lưu, nên `cloudSync = { uid: A, at: X }`.
  2. Người dùng xoá tài khoản A. Dòng 43 gọi `setCloudSync(null)`, rồi `deleteUser` thành công. Khoản chi vẫn ở trên máy, đúng như `t.deleteBody`.
  3. Đăng nhập tài khoản B, có Pro (ví dụ "Khôi phục giao dịch mua" trên cùng Apple ID của máy gia đình) và cloud của B trống.
  4. Lần rời app tiếp theo, `runAutoBackup` chạy: `sync === null`, nên `isDue(..., null)` trả true. Trong `canOverwrite`, `sync !== null && …` trả false, rồi `meta === null` trả true. Kết quả là toàn bộ khoản chi của A được ghi vào `users/B`.
- **Vì sao sai:** plan.md:62 ghi: "khi cloud trống, chỉ ghi nếu máy chưa đồng bộ với tài khoản nào khác". Máy này đã đồng bộ với A, nhưng thông tin đó bị xoá. Cùng kịch bản đó với *Đăng xuất* thay cho *Xoá* thì bị chặn đúng (`sync.uid !== uid`, phase-04 dòng 207). Red team của plan xếp đúng loại rủi ro này ở mức High (lỗi #5).
- **Lý do được ghi cho bước dọn không cần đến nó:** comment ở dòng 41-42 nói bước dọn là để "automatic backup starts over for the account that remains" khi `deleteUser` lỗi. Nhưng nếu giữ `cloudSync` của A, `canOverwrite` vẫn cho ghi theo dòng "Trống | Cùng uid → Ghi" của bảng.
- **Cách sửa đề xuất:** thay `setCloudSync(null)` bằng `setCloudSync({ uid: user.uid, at: 0 })`.
  - `deleteUser` lỗi: `isDue(…, 0, now)` trả true ngay, và `canOverwrite` cho ghi vì cùng uid và cloud trống. Hành vi mà phase 5 muốn vẫn giữ.
  - `deleteUser` thành công: `uid` A vẫn còn trong `cloudSync`, nên mọi tài khoản sau bị chặn giống trường hợp đăng xuất.
  - `cloudSync()` chấp nhận `at: 0` (`Number.isFinite`).
- Nếu sản phẩm *muốn* tự sao lưu vào tài khoản mới sau khi xoá, xem câu hỏi 3. Khi đó cần sửa câu ở plan.md:62 cho khớp.

### [Minor] 2. Lần tự sao lưu đã quá hạn vẫn có thể ghi lại `users/{uid}` sau khi xoá tài khoản

- **Chỗ:**
  - `src/lib/busy.ts:94`: hết 20 giây thì trả khoá dù request vẫn treo;
  - `src/lib/backup.ts:106-107`: `isCurrent()` chỉ được kiểm *trước* `batch.commit()`, còn bản thân `commit` không có hạn;
  - `src/app/settings/index.tsx:140`: hàng Xóa tài khoản chạm được ngay khi `busy === null`;
  - `src/lib/delete-account.ts:40-46`.
- **Kịch bản:**
  1. Tự sao lưu chạy lúc mở app. Mạng chập chờn: `commit` đã gửi nhưng treo quá 20 giây. Khoá được trả.
  2. Người dùng xoá tài khoản: bấm hàng Xoá sau khi khoá trả, hoặc đã xác nhận trong lúc tự sao lưu chạy nên luồng xoá chờ trong hàng đợi đúng như phase 5.
  3. `deleteBackup()` chạy, rồi `deleteUser()`.
  4. Sau đó `commit` cũ tới server. Nó mang ID token cũ, mà token đó còn hiệu lực tới một giờ sau `deleteUser` (phase-04 dòng 44). Bước `getIdToken(true)` ở dòng 89 đã chạy xong từ trước, nên không chặn được.
  5. Kết quả: `users/{uid}` và các part được tạo lại cho một uid không còn tồn tại. Client không ai xoá được nữa.
- **Vì sao sai:** phase 5 chỉ chấp nhận khe hở do *máy khác* gây ra (phase-05 dòng 46). Khe hở này đến từ chính máy đang xoá, và nó mở ra vì cái hạn 20 giây. Đây là dữ liệu cá nhân còn lại sau khi xoá tài khoản (Apple 5.1.1(v), Google Play). Khả năng xảy ra thấp, vì cần `commit` treo trên 20 giây rồi vẫn thành công.
- **Đường phụ cùng hậu quả:** `deleteBackup` (`backup.ts:120-130`) chỉ xoá part từ `0` đến `meta.parts - 1`. Hai lần ghi chồng nhau có thể để lại part thừa:
  - ví dụ hai máy cùng sao lưu, hoặc tay chồng lên một lần tự sao lưu đã quá hạn;
  - `backup()` chỉ xoá part thừa theo danh sách nó *đọc trước* (`:99-102`);
  - chỉ xảy ra khi bản sao lưu có từ 2 part, tức JSON trên 200.000 ký tự.

  Khi đó comment "meta.parts names every part there is" không còn đúng, và part thừa sống tiếp sau khi xoá tài khoản.
- **Cách sửa đề xuất:**
  - `busy.ts` giữ promise của lần `'auto'` đã quá hạn mà chưa xong, ví dụ trả về qua một hàm `autoSettled()`. `deleteAccount` chờ promise này (vẫn đặt một giới hạn, nhưng dài hơn) trước khi gọi `deleteBackup()`.
  - Với part thừa: nếu token có claim Pro thì `deleteBackup` liệt kê part bằng `getDocs` (rules cho phép), còn không thì xoá theo id như hiện nay.

### [Minor] 3. Bước chặn ghi đè từ chối thì mỗi lần mở hoặc rời app đều gọi mạng và đọc toàn bộ bảng chi tiêu

- **Chỗ:** `src/lib/auto-backup.ts:66-67`, `src/lib/backup.ts:85-90`.
- **Kịch bản:** người đã có bản sao lưu từ trước bản cập nhật (plan nói họ phải sao lưu tay một lần), hoặc máy thứ hai sau khi máy kia sao lưu. `cloudSync` không đổi, nên `isDue` luôn trả true. Mỗi sự kiện `active` và `background` đều chạy cả ba bước sau rồi mới bị guard từ chối, và lặp lại mãi tới khi người dùng thao tác tay:
  - `allExpenses(db)`, đọc toàn bảng;
  - `getIdToken(true)`, một lần gọi mạng tới Secure Token;
  - `getDoc(meta)`, một lượt đọc Firestore có tính phí.

  Trên iOS, việc này còn ăn vào khoảng 5 giây được chạy trong nền.
- **Vì sao đáng sửa:** đây không phải lỗi đúng sai. Nhưng nó là chi phí lặp lại không giới hạn đổ lên toàn bộ nhóm người dùng cũ có Pro, và plan không nói tới.
- **Cách sửa đề xuất:**
  - kiểm có khoản chi bằng `SELECT COUNT(*)` (`countExpenses`), chỉ đọc toàn bảng sau khi guard cho ghi;
  - nhớ trong phiên JS cặp `meta.at` cộng `uid` vừa bị từ chối, và bỏ qua mọi lần sau tới khi `cloudSync` đổi; hoặc coi lần từ chối là "chưa đến lịch" theo đúng chu kỳ đã chọn.

### [Minor] 4. `identify` lỗi thì `customer` vẫn trỏ uid mới, và lần mua sau được ghi cho khách ẩn danh của RevenueCat

- **Chỗ:** `src/lib/pro.ts:68-82` (`customer = uid` được đặt *trước* `Purchases.logIn`), `:85-91` (`offer` chỉ kiểm `customer`), `:112-117`.
- **Kịch bản:**
  1. Đăng nhập A (nhánh `configure`), rồi đăng xuất. `logOut` chạy, store chuyển sang khách ẩn danh.
  2. Đăng nhập B ngay trong sheet Spend Pro. `Purchases.logIn(B)` bị reject vì mạng chập chờn. `pending` nuốt lỗi, nhưng `customer` vẫn là B.
  3. `proPrice()` lấy giá thành công.
  4. Bấm mua: `purchasePackage` ghi giao dịch cho app user ẩn danh. `read()` bật Pro trên máy, nhưng function kit đặt claim cho id ẩn danh, không phải B. Sao lưu tay báo "Pro claim missing". Lần mở app sau, `configure(appUserID: B)` không thấy giao dịch, nên Pro tắt cho tới khi bấm "Khôi phục giao dịch mua".
  5. Không có lần thử lại nào: `identify(B)` lần sau thoát sớm vì `uid === customer`, và `onAuthStateChanged` không báo lại cho cùng uid.
- **Ghi chú:** lỗi này có từ trước, không phải hồi quy. Nhưng luồng mới "đăng nhập trong sheet Spend Pro rồi mua ngay" khiến nó dễ gặp hơn, và `offer()` vừa thêm `await pending` mà không kiểm task đó có thành công không.
- **Cách sửa đề xuất:** trong nhánh `logIn`, bọc lỗi để đặt lại `customer = null`, như `if (customer === uid) customer = null`, rồi ném tiếp. `offer()` và `restorePro()` khi đó ném "Store unavailable". Tốt hơn nữa là gọi lại `identify` khi app về `active` nếu lần trước lỗi.

## Đã kiểm và không thấy lỗi (để biết mức tin cậy)

- **`busy.ts`:**
  - Khoá luôn được trả: `finally` gọi `letGo`; task ném lỗi đồng bộ vẫn qua `try`.
  - Tác vụ chờ luôn được chạy: sau `letGo`, mọi `runBusy` khác bị bỏ vì `queued !== null`, nên không ai chen vào trước microtask tiếp theo.
  - Lần chạy quá hạn không trả nhầm khoá của tác vụ khác (`held !== hold`).
  - Hai `'auto'` không chồng nhau.
  - `runAutoBackup` kiểm `getBusy()` và lấy khoá trong cùng một tick.
- **`canOverwrite` và `isDue`:** khớp đủ 8 dòng của bảng "Chặn ghi đè" và 4 dòng của bảng "Lịch", kể cả mốc ở tương lai.
- **`backup()`:** ghi `cloudSync` và kho `BackupInfo` chỉ khi `isCurrent()`. `restore()` ghi `cloudSync` trước `reloadAppAsync()`.
- **`firestore.rules`:**
  - `get` không bao gồm `list` trên `users/{uid}`;
  - liệt kê part vẫn cần Pro;
  - `deleteBackup` chỉ cần `get` và `delete`.
- **Thứ tự xoá tài khoản** đúng phase 5. Log khi thu hồi thất bại không chứa token hay uid.
- **Widget:**
  - Metro chọn `widget.android.ts` và `widget.ios.ts` đúng.
  - `SpendWidget` nhận 2 tham số `(props, environment)`, nên React Compiler không coi nó là component (`isValidComponentParams`). Hàm vì vậy không bị chèn `_c` trước khi plugin `expo-widgets` (`babel-preset-expo/build/plugins/widgets-plugin.js`) chuyển nó thành chuỗi.
  - Các component Android có `'use no memo'`.
  - `propsAt` tính đúng sang ngày mới và tháng mới.
  - Chưa có Pro thì snapshot không chứa số tiền.

## Câu hỏi chưa giải quyết

1. **Tác vụ tay không có hạn.** `isBlocking` cũng giữ sheet khi đang đăng nhập, mua hoặc xoá; bản cũ chỉ chặn khi sao lưu hoặc khôi phục. Nếu một promise native không bao giờ xong (ví dụ activity Google Sign-In bị huỷ với "Don't keep activities"), khoá toàn cục bị giữ mãi, và `usePreventRemove` giữ sheet Cài đặt hoặc Spend Pro tới khi tắt app. Mình không chứng minh được trường hợp này xảy ra mà không có thiết bị. Có chấp nhận rủi ro này không?
2. **Câu hỏi 7 của plan.** Nếu collection customers của function kit là `users`:
   - `backup()` gọi `batch.set(meta, …)` không merge, nên ghi đè document của kit;
   - ngược lại, khi kit ghi đè meta, `readMeta` coi cloud là trống, và `deleteBackup` không còn biết số part, nên part bị bỏ lại sau khi xoá tài khoản.

   Cần chốt trước khi phát hành.
3. **Lỗi 1 là quyết định sản phẩm.** Sau khi xoá tài khoản, nếu chính người đó tạo tài khoản mới, có *muốn* tự sao lưu dữ liệu trên máy vào đó không? Nếu có, nên sửa câu ở plan.md:62 thay vì sửa code.
4. **Không chạy lint và build.** Caller đã xác nhận lint sạch. Mình không có thiết bị, nên không kiểm được `privacySensitive` khi máy khoá, cách native-stack chặn vuốt đóng modal lồng stack, hay `accounts:revokeToken` với `CODE`.

## Xử lý sau review (2026-12-06)

- **Lỗi 1 (Important): đã sửa.** `deleteAccount` không dọn `cloudSync` nữa. Đăng nhập tài khoản khác có cloud trống sau khi xoá thì máy bị chặn như khi đăng xuất. Bước 3 của phase 5 và ghi chú ở phase 1 đã sửa theo.
- **Lỗi 2 (Minor): chưa sửa, ghi nhận là giới hạn đã biết.** Lỗi chỉ xảy ra khi một lần tự sao lưu treo quá 20 giây đúng lúc người dùng xoá tài khoản. Cách sửa đề xuất phải chờ một request có thể không bao giờ xong, nên dễ làm luồng xoá bị treo. Kiểm lại khi thử phase 5 trên máy.
- **Lỗi 3 (Minor): đã sửa.** `runAutoBackup` nhớ lần bị bước chặn từ chối, theo uid và bản ghi `cloudSync`, rồi bỏ qua tới khi một trong hai đổi hoặc app mở lại.
- **Lỗi 4 (Minor): đã sửa.** `pro.ts` tách `linked`, tức uid mà cửa hàng đã xác nhận. Lấy giá, mua và khôi phục đều chờ `ready()`; nếu cửa hàng chưa nhận tài khoản thì gọi lại một lần, lỗi tiếp thì báo cửa hàng không khả dụng. Cờ Pro đã lưu trên máy không đổi khi lỗi mạng.
