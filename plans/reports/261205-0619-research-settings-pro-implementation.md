# Nghiên cứu: API và ràng buộc để làm Settings và Spend Pro (Expo SDK 58)

Ngày 05/12/2026 (UTC). Đây là báo cáo nghiên cứu, không có thay đổi code. Đã đọc `AGENTS.md`, `package.json`, `app.json`, `app.config.js`, `firestore.rules`, `src/lib/{backup,pro,firebase,db,categories,theme}.ts`, `src/app/{_layout,account,pro}.tsx` và `src/components/Icon.tsx`.

Nguồn được ưu tiên theo thứ tự: docs Expo v58 (dạng `.md`), mã nguồn các gói tải từ npm hoặc GitHub raw, rồi docs chính thức của Apple, Google, Firebase và RevenueCat. Độ tin cậy có ba mức: **cao** (đọc trực tiếp từ docs đúng phiên bản hoặc mã nguồn), **trung bình** (suy ra từ nhiều nguồn nhưng chưa chạy thử), **thấp** (chưa có nguồn chính thức).

## Kết luận

1. **Widget:** dùng `expo-widgets` (gói chính chủ của Expo) cho iOS và `react-native-android-widget` cho Android. `expo-widgets` 58 có hỗ trợ Android, nhưng widget Android của nó chưa mở được app, chưa có deep link và chưa có API pin, nên chưa đáp ứng thiết kế.
2. **Reduce motion:** app tự tính giá trị hiệu lực: lấy lựa chọn của người dùng nếu có, nếu không thì lấy giá trị hệ thống đọc trực tiếp bằng `AccessibilityInfo`. Giá trị này được đưa vào `<ReducedMotionConfig mode={...} />` dưới dạng `ReduceMotion.Always` hoặc `ReduceMotion.Never`. Không dựa vào `useReducedMotion()` hay `ReduceMotion.System`, vì Reanimated chỉ đọc cài đặt hệ thống một lần lúc khởi động.
3. **Haptics:** `selectionAsync`, `notificationAsync` và `impactAsync` giữ nguyên tên. Trên Android, docs khuyên dùng `performAndroidHapticsAsync(AndroidHaptics.*)`. Công tắc haptics nên đi qua một wrapper nhỏ.
4. **Xoá tài khoản:** làm theo thứ tự: xác thực lại, xoá dữ liệu Firestore, thu hồi token Apple, rồi mới gọi `deleteUser`. Hàm `revokeAccessToken` của JS SDK không dùng được với `authorizationCode` mà `expo-apple-authentication` trả về. Vì vậy cần gọi REST `accounts:revokeToken` với loại `CODE`, hoặc dùng một Cloud Function. `firestore.rules` phải cho chủ tài khoản xoá dữ liệu mà không cần claim Pro.
5. **Chính sách store:** Apple yêu cầu cho xoá tài khoản ngay trong app và thu hồi token Sign in with Apple. Google Play yêu cầu cả đường xoá trong app lẫn một trang web, và trang web này phải được khai báo trong mục Data safety.
6. **Icon:** cài `react-native-svg` 15.16.0 và sinh sẵn dữ liệu path tĩnh từ Iconify JSON. `expo-image` là phương án dự phòng. Không nên dùng `phosphor-react-native`.
7. **RevenueCat:** các hàm cần dùng vẫn giữ tên cũ. Với thiết lập mặc định "Transfer to new App User ID", uid mới khôi phục được giao dịch mua trọn đời. Muốn xoá customer thì chỉ làm được ở server, bằng secret key.
8. **Auto backup:** chạy khi `AppState` chuyển sang `active`, chạy thêm một lần lúc mở app, và thử khi chuyển sang `background`. Sau khi app vào nền, iOS chỉ cho khoảng 5 giây; như vậy thường đủ cho một lần ghi ngắn, nhưng không được bảo đảm. Không nên thêm `expo-background-task`.

## Gói và phiên bản cho SDK 58

Phiên bản lấy từ `bundledNativeModules.json` của `expo@58.1.1`, bản vá mới nhất trong dải `~58.1.0` của dự án.

| Gói | Phiên bản | Có mã native | Dùng cho |
|---|---|---|---|
| `expo-widgets` | ~58.0.31 | có (tạo extension iOS) | Widget iOS |
| `@expo/ui` | ~58.1.0 | có | Component SwiftUI trong widget |
| `react-native-android-widget` | 0.26.1 (không nằm trong danh sách SDK) | có | Widget Android, pin |
| `react-native-svg` | 15.16.0 | có | Icon |
| `@iconify-json/ph`, `@iconify-json/fluent-emoji-flat` | 1.2.2, 1.2.6 (devDependency) | không | Nguồn path để sinh icon |
| `react-native-reanimated` (đã có) | 4.7.1 | — | Reduce motion |
| `expo-haptics` (đã có) | ~58.0.8 | — | Haptics |
| `firebase` (đã có) | 13.4.0 (`@firebase/auth` 1.13.11) | — | Xoá tài khoản |
| `react-native-purchases` (đã có) | 11.1.0 | — | Pro |

Cài gói bằng `npx expo install <gói>`; với devDependency thì thêm `-- --save-dev`. Gói nào có mã native thì phải build lại development build.

## 1. Widget màn hình chính

### So sánh và xếp hạng

| Phương án | Đáp ứng thiết kế | Cách vẽ | Độ chín và rủi ro |
|---|---|---|---|
| **`expo-widgets` (iOS)** | Đủ: chạm mở app qua `widgetURL`, nút + qua `Link`, có biểu đồ, dark mode, trạng thái khoá và timeline qua nửa đêm | SwiftUI thật | Có từ SDK 55 (02/2026); docs SDK 56 trở đi không còn nhãn alpha; Expo bảo trì theo từng SDK |
| `expo-widgets` (Android) | Thiếu: nút chỉ gửi broadcast để cập nhật props, không mở được app hay URL; không có pin; không có timeline | Glance | Mới từ SDK 58 (09/2026), phải bật bằng `enableAndroid` ("temporarily" opt-in); bản 58.0.16 và 58.0.20 mới sửa lỗi crash |
| **`react-native-android-widget` 0.26.1** | Đủ: `OPEN_URI`, `requestPinWidget`, `{ light, dark }`, task handler | Vẽ JSX thành ảnh bitmap | Có từ 01/2023, 52 bản phát hành, khoảng 0,89 triệu lượt tải/tháng, devDependency là RN 0.88.1; chỉ có 1 maintainer |
| Voltra 2.7.1 (`@use-voltra/*`) | Có vẻ đủ: `deepLinkUrl`, `requestPinAndroidWidget`, `Chart`/`BarMark` | SwiftUI và Glance | Có từ 04/2026, thuộc Callstack Incubator, khoảng 0,11 triệu lượt tải/tháng; mới đánh giá sơ bộ |
| `@bacons/apple-targets` 5.0.0 | Đủ, nhưng phải tự viết Swift và `ExtensionStorage` (UserDefaults của App Group) | SwiftUI (Swift) | Ổn định, nhưng thêm mã Swift phải tự bảo trì; 1 maintainer |

Xếp hạng: (1) `expo-widgets` cho iOS và `react-native-android-widget` cho Android; (2) Voltra cho cả hai nền tảng, nếu không chấp nhận widget Android dạng bitmap; (3) `@bacons/apple-targets`, nếu cần WidgetKit đầy đủ bằng Swift; (4) `expo-widgets` cho Android, nên chờ tới khi có action mở URL và pin.

### iOS với `expo-widgets`

Cài bằng `npx expo install expo-widgets @expo/ui`, rồi thêm plugin vào `app.json`:

```json
["expo-widgets", { "widgets": [{ "name": "SpendWidget", "displayName": "Spend", "description": "…",
  "ios": { "supportedFamilies": ["systemSmall", "systemMedium"], "initialLayout": "./src/widgets/SpendWidget.tsx" } }] }]
```

- `groupIdentifier` mặc định là `group.com.dantech.spend`. Plugin tự thêm entitlement App Group và khai báo target `com.dantech.spend.ExpoWidgetsTarget` trong `extra.eas.build.experimental.ios.appExtensions`, để EAS cấp chứng chỉ cho extension.
- `createWidget('SpendWidget', SpendWidget, initialProps)` trả về một đối tượng có các phương thức `updateSnapshot(props)`, `updateTimeline(entries)` (chỉ iOS), `getTimeline()` và `reload()`. Hàm component phải bắt đầu bằng directive `'widget'` và nhận `(props, environment)`; `environment` có `widgetFamily`, `colorScheme` và `widgetRenderingMode`. `initialProps` nên là trạng thái khoá, vì người chưa có Pro vẫn thêm được widget từ gallery.
- **Chia sẻ dữ liệu:** không cần tự ghi UserDefaults, vì thư viện lưu props trong App Group. Nên dùng `SpendWidget.updateTimeline([{ date: now, props }, { date: nửaĐêm, props: bảnNgàyMới }])`. Nhờ vậy số "hôm nay", 7 cột và tổng tháng (vào ngày 1) tự đổi lúc nửa đêm mà không cần mở app.
- **Deep link:** widget small chỉ có một vùng chạm, nên dùng `widgetURL('spend://')`. Widget medium dùng một `widgetURL` cho toàn widget và `Link destination="spend://expense"` cho nút +. Apple chỉ cho nhiều vùng chạm từ cỡ systemMedium trở lên, và mỗi widget chỉ được có một `widgetURL`. Ở trạng thái khoá, dùng `widgetURL('spend://pro')`.
- **Biểu đồ 7 ngày:** `@expo/ui` 58.1.0 có `<Chart type="bar" data={[{ x, y, color }]} barStyle={{ cornerRadius }} />`, và renderer của widget có hỗ trợ `ChartView`. Nếu cần kiểm soát chi tiết hơn, dùng `HStack` chứa các `RoundedRectangle` với `frame({ height })`.
- **Dark mode:** từ iOS 17, root view bắt buộc có `containerBackground(PlatformColor('systemBackground'), 'widget')`. Thiếu modifier này, widget chỉ hiện dòng "Please adopt containerBackground API". Các màu khác chọn theo `environment.colorScheme`.
- Gotcha: code trong hàm `'widget'` chạy ở một runtime riêng. Ở đó không dùng được hook, async hay import, và không đọc được hằng khai báo ngoài hàm. Tiền, nhãn và màu phải được định dạng sẵn ở app rồi truyền qua props.
- Gotcha: phải import module widget trong `_layout.tsx` để `createWidget()` chạy mỗi lần mở app. `ios.initialLayout` giúp widget xuất hiện trong gallery ngay cả trước lần mở app đầu tiên.
- Lần reload gọi khi app đang ở foreground không bị tính vào budget của WidgetKit (thường 40–70 lần/ngày). Vì vậy có thể cập nhật widget sau mỗi lần sửa dữ liệu.

### Android với `react-native-android-widget`

Cài bằng `npx expo install react-native-android-widget`, rồi thêm plugin trong `app.config.js`:

```js
['react-native-android-widget', { widgets: [
  { name: 'SpendSmall', label: 'Spend', minWidth: '110dp', minHeight: '110dp', targetCellWidth: 2, targetCellHeight: 2, updatePeriodMillis: 1800000, previewImage: './assets/widget-preview/small.png' },
  { name: 'SpendMedium', label: 'Spend', minWidth: '250dp', minHeight: '110dp', targetCellWidth: 4, targetCellHeight: 2, updatePeriodMillis: 1800000, previewImage: './assets/widget-preview/medium.png' },
] }]
```

- **Entry:** đổi `"main"` trong `package.json` sang `index.ts`. Theo mẫu trong docs của thư viện, file này gọi `registerWidgetTaskHandler(widgetTaskHandler)` rồi `import 'expo-router/entry'` ở cuối.
- **API:**
  - `requestWidgetUpdate({ widgetName, renderWidget: () => ({ light: <W/>, dark: <W dark/> }) })` cập nhật widget khi app đang mở; launcher chọn bản sáng hoặc tối theo theme hệ thống.
  - `widgetTaskHandler` xử lý `WIDGET_ADDED`, `WIDGET_UPDATE` và `WIDGET_RESIZED` bằng `props.renderWidget(...)`.
  - Deep link dùng `clickAction="OPEN_URI"` với `clickActionData={{ uri: 'spend://expense' }}`; `clickAction="OPEN_APP"` chỉ mở app. Click cần Android 7 trở lên.
  - Pin dùng `requestPinWidget({ widgetName: 'SpendMedium' })`, trả về `Promise<boolean>`.
- **Chia sẻ dữ liệu:** widget được vẽ bằng JS, nên không cần SharedPreferences. Khi hệ thống gọi task handler lúc app không mở, handler đọc một snapshot JSON mà app đã ghi vào `expo-sqlite/kv-store` (cùng cơ chế `pro.ts` đang dùng). Snapshot gồm tổng theo từng ngày của 7 ngày gần nhất, tổng tháng, cờ `pro` và các chuỗi tiền đã định dạng. Handler tự tính "hôm nay" theo ngày hiện tại, nên số liệu vẫn đúng sau nửa đêm.
- **Biểu đồ:** dùng `FlexWidget` với `flexDirection: 'row'` và `alignItems: 'flex-end'`; mỗi cột có `height` theo tỉ lệ và `borderRadius`.
- Gotcha: thư viện vẽ JSX thành ảnh rồi mới đặt vào widget. Một số launcher báo sai kích thước, nên ảnh bị co và căn giữa cho tới lần chạm đầu tiên.
- Gotcha: `updatePeriodMillis` không chạy dày hơn 30 phút một lần, nên ngày mới có thể hiện trễ tới 30 phút.
- Gotcha: `requestPinWidget` trả `false` khi launcher không hỗ trợ, và thư viện không có hàm kiểm tra trước. Chính docs của thư viện gợi ý hiện hướng dẫn thủ công khi nhận `false`. Nếu nút bắt buộc phải ẩn khi không hỗ trợ, cần thêm một Expo module cục bộ gọi `AppWidgetManager.isRequestPinAppWidgetSupported()`. Theo docs Android, giá trị này nên được kiểm tra lại mỗi khi app quay về foreground.
- Nên đặt vùng nội dung (mở `spend://`) và nút + (mở `spend://expense`) cạnh nhau thay vì lồng vào nhau, rồi thử trên máy thật.

### Chung cho cả hai nền tảng

- Thêm `export const unstable_settings = { anchor: 'index' }` vào `src/app/_layout.tsx`. Khi đó, nếu mở `spend://expense` hoặc `spend://pro` lúc app chưa chạy, màn Home vẫn nằm dưới sheet. `initialRouteName` đã bị deprecated và được thay bằng `anchor`. `expense.tsx` không có tham số nghĩa là màn thêm khoản chi, nên dùng được ngay.
- Nên có một module chung, tách thành hai file `.ios.ts` và `.android.ts`. Module này tính snapshot từ SQLite rồi gọi API của từng nền tảng. Gọi nó sau `saveExpense`, `deleteExpense` và `replaceExpenses`, khi trạng thái Pro đổi và khi đổi tiền tệ. Trạng thái khoá chỉ là `pro: false` trong props.

**Độ tin cậy:** cao với tên API và các giới hạn (đã đọc docs v58 cùng mã nguồn `expo-widgets` 58.0.31, `@expo/ui` 58.1.0 và docs `react-native-android-widget` 0.26.1); trung bình với mức phù hợp tổng thể, vì chưa dựng thử.

Nguồn:
- Expo: <https://docs.expo.dev/versions/v58.0.0/sdk/widgets/>, <https://docs.expo.dev/versions/v58.0.0/sdk/ui/swift-ui/modifiers/>, <https://docs.expo.dev/versions/v58.0.0/sdk/ui/swift-ui/link/>, <https://docs.expo.dev/router/advanced/router-settings/>
- Mã nguồn từ npm: `expo-widgets@58.0.31` (`CHANGELOG.md`, `ios/Widgets/ViewRenderer.swift`, thư mục `android/`) và `@expo/ui@58.1.0` (`src/swift-ui/Chart`)
- react-native-android-widget: <https://saleksovski.github.io/react-native-android-widget/docs/handling-clicks>, cùng các trang `api/request-pin-widget`, `limitations`, `update-widget`, `tutorial/dark-mode-widget` và `tutorial/register-task-handler` dưới cùng thư mục `docs/`
- Apple: <https://developer.apple.com/documentation/widgetkit/keeping-a-widget-up-to-date>, <https://developer.apple.com/documentation/widgetkit/linking-to-specific-app-scenes-from-your-widget-or-live-activity>
- Khác: <https://developer.android.com/reference/android/appwidget/AppWidgetManager>, <https://github.com/EvanBacon/expo-apple-targets>, <https://use-voltra.dev/android/components/interactive>

## 2. Reduce motion

**React Native 0.88.** `AccessibilityInfo.isReduceMotionEnabled()` trả về `Promise<boolean>`. `AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => …)` trả về một `EventSubscription`, gỡ bằng `.remove()`. Trên Android, docs RN ghi rằng giá trị là `true` cả khi "Transition Animation Scale" trong "Developer options" đặt thành "Animation off".

**Reanimated 4.7.1.** Các tên dưới đây đã được kiểm tra trong mã nguồn:

- `useReducedMotion()` trả về boolean của **lúc app khởi động** và không render lại khi cài đặt thay đổi.
- `ReduceMotion` là enum có ba giá trị `System`, `Always` và `Never` (chuỗi `'system'`, `'always'`, `'never'`). `<ReducedMotionConfig mode={ReduceMotion.X} />` áp dụng cho toàn app.
- Từng animation có thể ghi đè riêng: option `reduceMotion` trong `withTiming`, `withSpring` và `withDecay`; tham số cuối của `withDelay` và `withRepeat`; tham số đầu của `withSequence`; phương thức `.reduceMotion(...)` của layout animation.

**Khuyến nghị.** Lưu lựa chọn của người dùng là `null` (theo hệ thống), `true` hoặc `false`. Đọc giá trị hệ thống lúc mở app và nghe sự kiện `reduceMotionChanged`. Sau đó, render một lần ở root layout:

```tsx
const effective = choice ?? system;
<ReducedMotionConfig mode={effective ? ReduceMotion.Always : ReduceMotion.Never} />
```

Hãy xuất cùng giá trị này qua một hook riêng, để các phần không dùng Reanimated (ví dụ `AnimatedNumber`) cũng biết mà bỏ hiệu ứng. Không truyền `ReduceMotion.System`. Native chỉ gán `global._REANIMATED_IS_REDUCED_MOTION` một lần lúc khởi tạo runtime (`RNRuntimeDecorator.cpp`), và `ReducedMotion.native.ts` đọc lại chính giá trị đó. Vì vậy, nếu người dùng đổi cài đặt hệ thống khi app đang chạy, Reanimated sẽ không biết.

**Gotcha:**
- Khi bật, `withSpring` và `withTiming` nhảy thẳng tới giá trị cuối; entering, keyframe và layout animation tới điểm cuối ngay lập tức; exiting animation bị bỏ. Hiệu ứng co khi nhấn của `PressableScale` cũng mất theo. Muốn giữ hiệu ứng này thì truyền `reduceMotion: ReduceMotion.Never` riêng cho nó.
- Ở chế độ dev, `ReducedMotionConfig` in cảnh báo "Reduced motion setting is overwritten with mode …" khi mount.
- Cấu hình này không tác động tới animation native của `react-native-screens`, ví dụ hiệu ứng mở sheet.

**Độ tin cậy:** cao.

Nguồn: <https://reactnative.dev/docs/accessibilityinfo>, <https://docs.swmansion.com/react-native-reanimated/docs/device/useReducedMotion>, <https://docs.swmansion.com/react-native-reanimated/docs/device/ReducedMotionConfig>, <https://docs.swmansion.com/react-native-reanimated/docs/guides/accessibility>, và mã nguồn `react-native-reanimated@4.7.1` (`src/ReducedMotion.native.ts`, `src/component/ReducedMotionConfig.tsx`).

## 3. Haptics (`expo-haptics` ~58.0.8)

**Các hàm hiện có:** `selectionAsync()`, `notificationAsync(NotificationFeedbackType.Success | Warning | Error)` và `impactAsync(ImpactFeedbackStyle.Light | Medium | Heavy | Rigid | Soft)`. Riêng Android có `performAndroidHapticsAsync(AndroidHaptics.X)`, với 19 hằng như `Confirm`, `Reject`, `Segment_Tick`, `Toggle_On`, `Toggle_Off`, `Long_Press`, `Context_Click`, `Keyboard_Tap` và `Clock_Tick`.

Docs SDK 58 viết rằng API `Vibrator` của Android "is not recommended" cho haptics, và khuyên dùng `performAndroidHapticsAsync` vì hàm này "does not require `VIBRATE` permission". Docs cũng ghi rằng quyền `VIBRATE` được thêm tự động.

**Khuyến nghị.** Tạo `src/lib/haptics.ts` để bọc các hàm trên. Wrapper đọc cờ bật/tắt một cách đồng bộ bằng `Storage.getItemSync`, giống cách `pro.ts` đang làm, và trên Android thì gọi `performAndroidHapticsAsync` (ví dụ `Segment_Tick`, `Confirm`, `Reject`). Sau đó, thay các lời gọi trực tiếp trong 8 file đang import `expo-haptics`: `PressableScale.tsx`, `BarChart.tsx`, `ExpenseRow.tsx`, `Segmented.tsx`, `Welcome.tsx`, `account.tsx`, `expense.tsx` và `pro.tsx`.

**Gotcha:**
- iOS không rung khi bật Low Power Mode, khi người dùng tắt rung trong cài đặt, khi camera đang hoạt động hoặc khi đang đọc chính tả.
- Một số hằng Android chỉ có từ bản mới: `Confirm` và `Reject` từ API 30 (Android 11); `Toggle_On`, `Toggle_Off` và `Segment_Tick` từ API 34 (Android 14). Trên máy cũ hơn, hệ thống không biết hằng đó nên có thể không rung. Vì vậy wrapper nên chọn hằng cũ hơn theo `Platform.Version`, ví dụ `Virtual_Key` hoặc `Long_Press`.

**Độ tin cậy:** cao với tên hàm và mốc API; trung bình với hành vi trên máy cũ.

Nguồn: <https://docs.expo.dev/versions/v58.0.0/sdk/haptics/>, <https://developer.android.com/reference/android/view/HapticFeedbackConstants>.

## 4. Xoá tài khoản (Firebase JS SDK 13.4)

**Luồng đề xuất:**

1. Hiện hộp xác nhận kiểu destructive. Nội dung nói rõ ba điều: dữ liệu trên máy được giữ lại, bản sao lưu trên cloud bị xoá, và giao dịch mua Pro gắn với tài khoản App Store hoặc Google Play nên vẫn khôi phục được.
2. Xác thực lại theo `user.providerData[0].providerId`:
   - Với `apple.com`: gọi `AppleAuthentication.signInAsync({ nonce })` như `signInWithApple` hiện có, rồi `reauthenticateWithCredential(user, new OAuthProvider('apple.com').credential({ idToken, rawNonce }))`. Giữ lại `authorizationCode` cho bước 4. Không dùng `refreshAsync`, vì hàm này không nhận `nonce`.
   - Với `google.com`: gọi `GoogleSignin.signIn()`, rồi `reauthenticateWithCredential(user, GoogleAuthProvider.credential(idToken))`.
   - Xử lý trường hợp người dùng huỷ, và lỗi `auth/user-mismatch` khi chọn nhầm tài khoản.
3. Xoá dữ liệu Firestore bằng `firebase/firestore/lite`. Dùng `getDocs(collection(meta, 'backup'))` để lấy các part, rồi một `writeBatch` xoá từng part và `users/{uid}`; Firestore không tự xoá subcollection khi xoá document cha. Nếu bước này lỗi thì dừng lại và chưa xoá auth. Nếu xoá auth trước, dữ liệu sẽ mồ côi và client không còn quyền xoá.
4. Thu hồi token. Với Apple, làm theo hướng dẫn bên dưới. Với Google, nên gọi `GoogleSignin.revokeAccess()`. Nếu thu hồi lỗi thì ghi log và vẫn tiếp tục.
5. Gọi `deleteUser(user)`. Nếu gặp `auth/requires-recent-login` thì quay lại bước 2. Sau đó gọi `GoogleSignin.signOut()`; `onAuthStateChanged` sẽ chạy `identify(null)`, và widget chuyển sang trạng thái khoá.

**Thu hồi token Apple.** Docs Firebase cho iOS yêu cầu đăng nhập lại để lấy authorization code, gọi `revokeToken(withAuthorizationCode:)`, rồi mới xoá user. Firebase JS SDK chỉ có `revokeAccessToken(auth, token)`, và hàm này gửi `tokenType: 'ACCESS_TOKEN'` (xem `auth_impl.ts`). Access token Apple chỉ có được qua luồng đăng nhập popup hoặc redirect trên web. `expo-apple-authentication` chỉ trả về `identityToken` và `authorizationCode`.

- **Cách 1 (thay đổi nhỏ nhất, phải thử trước khi phát hành):** gọi REST giống hệt iOS SDK. iOS SDK gửi `providerId`, `tokenType` bằng `"3"` (tức `CODE`), `token` và `idToken`, và không gửi `redirectUri`.

  ```ts
  await fetch(`https://identitytoolkit.googleapis.com/v2/accounts:revokeToken?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Ios-Bundle-Identifier': 'com.dantech.spend' },
    body: JSON.stringify({ providerId: 'apple.com', tokenType: 'CODE', token: authorizationCode, idToken: await user.getIdToken() }),
  });
  ```

  Tuy vậy, docs REST lại ghi `redirectUri` là "Required if tokenType is CODE". Vì vậy cách này chưa được tài liệu hoá cho client nào khác ngoài iOS SDK. Firebase console cũng phải điền "Services ID" và "OAuth code flow configuration" (Team ID, Key ID, private key) cho provider Apple.
- **Cách 2 (đúng theo tài liệu Apple):** viết một Cloud Function nhận `authorizationCode`. Hàm này gọi `POST https://appleid.apple.com/auth/token` để đổi code lấy token. Sau đó, nó gọi `POST https://appleid.apple.com/auth/revoke` với `client_id` (bundle ID), `client_secret` (JWT ký bằng khoá Sign in with Apple), `token` và `token_type_hint`. Repo hiện chưa có thư mục `functions/`, nên cách này cần thêm một codebase Functions.
- Authorization code "is single-use only and valid for five minutes", nên phải thu hồi ngay sau khi xác thực lại. Bước thu hồi cũng phải chạy trước `deleteUser`, vì endpoint cần `idToken` còn hiệu lực.

**`firestore.rules`.** File hiện dùng `rules_version = '2'`, nên `{document=**}` khớp cả document `users/{uid}`. Đề xuất cho chủ tài khoản được đọc và xoá, còn tạo và sửa thì vẫn cần Pro:

```
match /users/{uid}/{document=**} {
  allow read, delete: if request.auth != null && request.auth.uid == uid;
  allow create, update: if request.auth != null && request.auth.uid == uid
    && 'pro' in request.auth.token.get('revenueCatEntitlements', []);
}
```

Nếu muốn chỉ người có Pro mới được đọc, thì chỉ mở `delete` và `get` cho document meta, rồi xoá các part theo `meta.parts`. Không nên dùng extension "Delete User Data", vì Firebase Extensions ngừng hoạt động vào ngày 31/03/2027.

**Gotcha.** Nếu function kit của RevenueCat có cấu hình `REVENUECAT_CUSTOMERS_COLLECTION` hoặc `REVENUECAT_EVENTS_COLLECTION`, các document đó cũng là dữ liệu người dùng. Khi có sự kiện `TRANSFER`, kit 1.0.0 (`lib/handler.js`) cập nhật cả `origin_app_user_id`. Nếu customers collection được bật, document của uid đã xoá sẽ bị tạo lại.

**Độ tin cậy:** cao với API Firebase và rules; trung bình đến thấp với Cách 1.

Nguồn:
- Firebase: <https://firebase.google.com/docs/auth/web/manage-users>, <https://firebase.google.com/docs/auth/web/apple>, <https://firebase.google.com/docs/auth/ios/apple>, <https://firebase.google.com/docs/firestore/manage-data/delete-data>, <https://firebase.google.com/docs/extensions/faq-and-troubleshooting>
- Mã nguồn: <https://github.com/firebase/firebase-js-sdk/blob/main/packages/auth/src/core/auth/auth_impl.ts>, <https://github.com/firebase/firebase-ios-sdk/blob/main/FirebaseAuth/Sources/Swift/Backend/RPC/RevokeTokenRequest.swift>, gói npm `@revenuecat/firestore-revenuecat-purchases@1.0.0`
- REST: <https://docs.cloud.google.com/identity-platform/docs/reference/rest/v2/accounts/revokeToken>, <https://developer.apple.com/documentation/signinwithapplerestapi/revoke-tokens>, <https://developer.apple.com/documentation/signinwithapplerestapi/generate-and-validate-tokens>
- Thư viện: <https://docs.expo.dev/versions/v58.0.0/sdk/apple-authentication/>, <https://react-native-google-signin.github.io/docs/original>

## 5. Chính sách store

**Apple, guideline 5.1.1(v)** (trích nguyên văn): "If your app supports account creation, you must also offer account deletion within the app." Trang hướng dẫn của Apple bổ sung:
- "Offer to delete the entire account record, along with associated personal data." Nếu chỉ cho tạm khoá tài khoản thì là "insufficient".
- "If your app supports in-app purchases, help people understand how billing and cancellations will be handled."
- Được phép thêm bước xác nhận và xác thực lại trước khi xoá.
- "Apps that support Sign in with Apple should use the Sign in with Apple REST API to revoke user tokens."

**Google Play** (trích nguyên văn): app phải "provide users with an in-app path to delete their app accounts and associated data". Ngoài ra, app phải "provide a web link resource where users can request app account deletion and associated data deletion", và "provide the web link within your Data safety form in Play Console". Trang web phải cho người dùng yêu cầu xoá "without sending the user back to the app", và không bắt họ tải lại app. App cũng phải nói rõ cách giữ lại dữ liệu, ví dụ trong chính sách quyền riêng tư.

**Việc cần làm cho Spend:**
- Đặt nút xoá trong Settings, như thiết kế đã duyệt.
- Chuẩn bị một trang web xoá tài khoản (trang tĩnh hoặc form) và khai báo nó trong Data safety.
- Ghi rõ trong hộp xác nhận và chính sách quyền riêng tư rằng giao dịch mua thuộc tài khoản App Store hoặc Google Play, và lịch sử giao dịch nằm ở RevenueCat (xem mục 7).

**Độ tin cậy:** cao, vì đã trích từ trang gốc vào ngày 05/12/2026.

Nguồn: <https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage>, <https://developer.apple.com/support/offering-account-deletion-in-your-app/>, <https://support.google.com/googleplay/android-developer/answer/13327111>.

## 6. Bộ icon mới

| Phương án | Ưu điểm | Nhược điểm |
|---|---|---|
| **`react-native-svg` 15.16.0 + path sinh sẵn** | Giữ vector; kiểm soát từng path (lớp duotone 20%, icon trắng); thư viện có trong Expo Go và chạy với New Architecture | Phải có một script sinh file, hoặc chép path một lần |
| `expo-image` ~58.0.19 + file SVG | Không cần sinh code; `tintColor` giữ độ mờ của path; có `svgVariables` để tô hai màu mà vẫn giữ vector | Trên iOS, ảnh bị raster hoá khi tint; cần 30 file asset; ảnh tải bất đồng bộ nên có thể nháy trong danh sách |
| `phosphor-react-native` 3.0.6 | Dùng ngay, có `weight="duotone"` | Bản port của cộng đồng; `src/index.tsx` re-export khoảng 1.500 icon, mà tree shaking của SDK 58 vẫn là tính năng thử nghiệm (`EXPO_UNSTABLE_TREE_SHAKING`), nên phải deep import `phosphor-react-native/src/icons/<Tên>`; `duotoneColor` mặc định là màu đen; không có Fluent Emoji; bản cuối ra 04/2026 |

**Khuyến nghị: phương án 1.**
- Chạy `npx expo install react-native-svg`.
- Thêm `@iconify-json/ph` và `@iconify-json/fluent-emoji-flat` vào devDependencies. Viết một script nhỏ đọc `icons.json`, lấy 10 icon cho mỗi bộ, rồi xuất một file TS chứa `d`, `opacity` và `fill`.
- Component chỉ cần render `<Svg viewBox="0 0 256 256"><Path … /></Svg>`; riêng Fluent dùng `viewBox` 32.
- Bộ Default giữ `expo-symbols` như hiện nay.

**Kết quả kiểm tra dữ liệu thật:**
- Phosphor duotone gồm 2 path dùng `fill="currentColor"`, trong đó lớp nền có `opacity=".2"`.
- Fluent Emoji Flat có 3.174 icon, trong đó chỉ 3 icon dùng gradient. Các icon ứng viên (`steaming-bowl`, `hot-beverage`, `motor-scooter`, `shopping-bags`, `house`, `receipt`, `red-heart`, `popcorn`, `graduation-cap`, `package`) đều chỉ có path màu phẳng.
- Các icon đã chọn có cờ arc viết dính, nhưng mỗi lệnh arc chỉ có một bộ tham số. Docs `expo-image` chỉ cảnh báo lỗi decoder SVG của iOS khi một lệnh arc vừa có nhiều bộ tham số vừa có cờ viết dính. Kiểm tra toàn bộ 9.161 icon của `@iconify-json/ph` và 3.174 icon Fluent không thấy trường hợp nào như vậy. Điều này chỉ ảnh hưởng tới phương án 2.

**Về `tintColor` của `expo-image`.** Docs ghi rằng nó "floods every pixel with a single color, so color values are hidden by it while other values, such as widths or opacities, still take effect". Vì vậy lớp duotone 20% vẫn được giữ.

**Giấy phép:** Phosphor dùng MIT ("Copyright (c) 2023 Phosphor Icons"), Fluent Emoji dùng MIT ("Copyright (c) Microsoft Corporation"), và hai gói Iconify JSON cũng dùng MIT. MIT yêu cầu giữ thông báo bản quyền khi phân phối. Vì vậy cần thêm mục "Giấy phép" trong Settings hoặc đóng gói kèm một file NOTICE.

**Độ tin cậy:** cao.

Nguồn:
- Expo: <https://docs.expo.dev/versions/v58.0.0/sdk/svg/>, <https://docs.expo.dev/versions/v58.0.0/sdk/image/>, <https://docs.expo.dev/guides/tree-shaking/>
- Gói và giấy phép: <https://www.npmjs.com/package/phosphor-react-native>, <https://www.npmjs.com/package/@iconify-json/ph>, <https://www.npmjs.com/package/@iconify-json/fluent-emoji-flat>, <https://github.com/phosphor-icons/core/blob/main/LICENSE>, <https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE>

## 7. RevenueCat (`react-native-purchases` 11.1.0)

**Tên hàm**, khớp với code trong `pro.ts`: `getCustomerInfo()`, `addCustomerInfoUpdateListener(fn)` và `removeCustomerInfoUpdateListener(fn)`, `restorePurchases()` (trả về `CustomerInfo`), `syncPurchases()`, `logIn(uid)` (trả về `{ customerInfo, created }`), `logOut()` và `isConfigured()`.

**Khi xoá tài khoản rồi đăng nhập lại.** Lần đăng nhập mới tạo uid mới, và `logIn(uid mới)` tạo một customer chưa có entitlement. Giao dịch mua trọn đời gắn với tài khoản App Store hoặc Google Play, không gắn với uid. Vì vậy, khi người dùng bấm khôi phục, `restorePurchases()` sẽ chuyển giao dịch sang uid mới nếu project dùng "Transfer to new App User ID". Docs mô tả thiết lập mặc định này là "only one customer at a time can have access". Sau đó, webhook `TRANSFER` làm function kit đặt claim cho uid mới, và `hasClaim()` hiện có đã chờ claim này.

Nếu dashboard đang đặt "Keep with original App User ID", lệnh restore sẽ báo lỗi `RECEIPT_ALREADY_IN_USE`, nên cần kiểm tra cài đặt này. RevenueCat cũng dặn không gọi `restorePurchases` tự động, vì nó "may cause OS level sign-in prompts to appear". Muốn đồng bộ ngầm thì dùng `syncPurchases`.

**Xoá customer.** Client không có API để xoá customer. Chỉ có REST API dùng secret key `sk_`:
- `DELETE https://api.revenuecat.com/v1/subscribers/{app_user_id}`, hoặc
- `DELETE https://api.revenuecat.com/v2/projects/{project_id}/customers/{customer_id}`.

Việc xoá chạy bất đồng bộ và đủ để đáp ứng yêu cầu xoá theo GDPR. Nếu muốn xoá customer ngay trong luồng xoá tài khoản, cần một callable Cloud Function giữ secret key trong Secret Manager. Function kit cũng chạy trên Cloud Functions, nên project phải đang ở gói Blaze. Xoá customer không xoá giao dịch trong store, nên lần restore sau vẫn khôi phục được.

**Ghi chú phiên bản.** Bản 12.0.0 (27/11/2026) bỏ CocoaPods và chuyển sang Swift Package Manager; CHANGELOG ghi "Migrate before upgrading or stay on 11.x". Bản mới nhất hiện là 12.1.0. Các tính năng trong báo cáo này không cần nâng cấp.

**Độ tin cậy:** cao với tên hàm, cơ chế transfer và việc xoá; trung bình với hành vi của function kit khi uid đã bị xoá.

Nguồn:
- RevenueCat: <https://www.revenuecat.com/docs/getting-started/restoring-purchases>, <https://www.revenuecat.com/docs/projects/restore-behavior>, <https://www.revenuecat.com/docs/dashboard-and-metrics/customer-profile#delete-customer>
- API và tích hợp: <https://www.revenuecat.com/docs/api-v1/customers>, <https://www.revenuecat.com/docs/api-v2/customer>, <https://www.revenuecat.com/docs/integrations/third-party-integrations/firebase-function-kit>, <https://github.com/RevenueCat/react-native-purchases/blob/main/CHANGELOG.md>

## 8. Thời điểm chạy auto backup

**Khuyến nghị:**
- Dùng `AppState.addEventListener('change', s => …)`, chỉ phản ứng khi trạng thái là `'active'` hoặc `'background'`. Bỏ qua `'inactive'` của iOS, vì trạng thái này còn xuất hiện khi mở màn đa nhiệm, Notification Center hoặc khi có cuộc gọi đến.
- Khi mở app từ trạng thái đã tắt hẳn thì không có sự kiện `change`. Vì vậy cần kiểm tra một lần sau khi `onAuthStateChanged` báo có user và cơ sở dữ liệu đã sẵn sàng.
- Chỉ sao lưu khi đủ các điều kiện sau:
  - người dùng đã đăng nhập, `pro` là true và lịch chạy không đặt ở "off";
  - `Date.now() - lastBackupAt >= interval`. `lastBackupAt` lưu cục bộ trong kv-store theo uid, và cũng được cập nhật khi sao lưu tay;
  - `countExpenses(db) > 0`;
  - không có backup, restore, đăng nhập hay giao dịch mua nào đang chạy.

**Giới hạn trên iOS.** Apple ghi rằng `applicationDidEnterBackground` "has approximately five seconds", và "shortly after that method returns, the system puts your app into the suspended state". Sự kiện `background` tới JS một cách bất đồng bộ trong chính khoảng thời gian này, nên thời gian còn lại cho JS ngắn và không được bảo đảm.

Khi mạng tốt, một lần ghi Firestore Lite thường xong trong chưa tới 1 giây. Tuy nhiên `backup()` hiện tốn 2 vòng mạng (`getDocs` rồi `commit`). Ngoài ra, `hasClaim()` có thể chờ tới khoảng 7,5 giây khi phải làm mới token. Vì vậy, nhánh `background` chỉ nên đọc claim bằng `getIdTokenResult(false)` và không chờ.

Lần ghi bị cắt giữa chừng không gây hỏng dữ liệu. `writeBatch.commit()` là thao tác nguyên tử, nên bản cũ vẫn còn nguyên. Chỉ ghi `lastBackupAt` sau khi commit thành công; lần `active` kế tiếp sẽ thử lại.

Muốn có thêm thời gian chạy trên iOS thì phải gọi `beginBackgroundTask(withName:expirationHandler:)`. RN và Expo không có API JS cho việc này, nên cần một Expo module cục bộ. Chưa cần làm, trừ khi số liệu thực tế cho thấy lỗi.

**Android.** Sự kiện `background` bắn cả khi app mở một activity khác, kể cả activity do chính app mở, ví dụ trình chọn tài khoản Google hoặc màn hình thanh toán của Play. Vì vậy phải có cờ "đang bận" để chặn. Trên Android, process thường chưa bị dừng ngay khi vào nền, nên lần ghi thường hoàn tất.

**`expo-background-task` ~58.0.14** (cần thêm `expo-task-manager` ~58.0.15):
- Task được đăng ký bằng `TaskManager.defineTask` ở global scope và `BackgroundTask.registerTaskAsync(name, { minimumInterval })`. `minimumInterval` tính bằng phút, mặc định 12 giờ, tối thiểu 15 phút.
- Trên iOS, theo docs: "short intervals are often ignored—the system typically runs background tasks during specific windows, such as overnight". API này cũng không chạy trên simulator.
- Lợi ích thấp: chi tiêu chỉ thay đổi khi app đang mở, nên các mốc `active` và `background` đã bắt được mọi thay đổi. **Không thêm gói này.**

**Gotcha quan trọng.** Quy tắc "bỏ qua khi máy không có khoản chi nào" không chặn được tình huống sau: người dùng cài lại app, đăng nhập, thêm 1 khoản chi trước khi restore, rồi app vào nền. Lúc đó auto backup sẽ ghi đè bản trên cloud dù bản đó có nhiều dữ liệu hơn. Xem câu hỏi mở số 8.

**Độ tin cậy:** cao với API và giới hạn của iOS; trung bình với ước lượng thời gian ghi.

Nguồn: <https://reactnative.dev/docs/appstate>, <https://developer.apple.com/documentation/uikit/extending-your-app-s-background-execution-time>, <https://developer.apple.com/documentation/uikit/uiapplicationdelegate/applicationdidenterbackground(_:)>, <https://docs.expo.dev/versions/v58.0.0/sdk/background-task/>.

## Giới hạn của nghiên cứu

- Chưa dựng thử widget và chưa gọi thử `accounts:revokeToken` với loại `CODE`. Các kết luận dựa trên docs và việc đọc tĩnh mã nguồn.
- Trong môi trường này không đọc được thư mục `dist` của các gói npm và không gọi được GitHub API. Mã nguồn được đọc qua tarball npm và `raw.githubusercontent.com`.
- Voltra mới được đánh giá qua docs và API, chưa xem chất lượng hiển thị thực tế. Lượt tải npm chỉ là tín hiệu thô về mức độ phổ biến.
- Chưa kiểm tra cách EAS đăng ký App Group cho target widget trên Apple Developer, và chưa xét quy định giữ hồ sơ giao dịch theo luật của từng nước.

## Câu hỏi còn mở

1. Sau khi mất Pro (ví dụ được hoàn tiền), người dùng có được đọc và khôi phục bản sao lưu cũ không? Câu trả lời quyết định rules chỉ mở `delete`, hay mở cả `read`.
2. Có chấp nhận widget Android vẽ bằng bitmap (`react-native-android-widget`) không, hay muốn widget Glance native qua Voltra, vốn mới hơn và ít người dùng hơn?
3. Nút pin trên Android nên luôn hiện và chuyển sang hướng dẫn khi không pin được, hay phải ẩn khi launcher không hỗ trợ? Phương án sau cần thêm một module native nhỏ.
4. Thu hồi token Apple nên thử Cách 1 (REST trực tiếp) trước, hay làm Cloud Function ngay để chắc chắn? Hiện đã có khoá Sign in with Apple (.p8), và đã điền "OAuth code flow configuration" trong Firebase chưa? Function kit đang được deploy từ codebase nào?
5. Khi xoá tài khoản có xoá luôn customer trên RevenueCat không (cần Cloud Function và secret key)? Nếu không, có giữ lịch sử giao dịch và ghi rõ điều này trong chính sách quyền riêng tư không?
6. Function kit có bật `REVENUECAT_CUSTOMERS_COLLECTION` hoặc `REVENUECAT_EVENTS_COLLECTION` không? Nếu có, các document đó cần nằm trong phạm vi xoá.
7. Trang web xoá tài khoản cho Google Play sẽ được đặt ở đâu?
8. Auto backup có cần chặn việc ghi đè khi máy có ít dữ liệu hơn cloud không? Ví dụ: chỉ tự sao lưu sau khi máy này đã restore hoặc đã sao lưu tay ít nhất một lần.
9. Khi bật reduce motion, có tắt luôn hiệu ứng co khi nhấn nút không?
