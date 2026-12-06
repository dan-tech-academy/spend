---
phase: 7
title: "Widget màn hình chính trên Android"
status: in-progress
priority: P2
effort: "12h"
dependencies: [6]
---

# Phase 7: Widget màn hình chính trên Android

## Goal

Đưa widget Spend hai cỡ lên Android, cùng dữ liệu và thiết kế với iOS. Trên máy có launcher hỗ trợ, trang Widget có thêm nút "Thêm vào màn hình chính".

## Context

- Canvas: board `Widgets`, `Widget` và `WidgetLocked`. Canvas chưa có bản Android của trang Widget.
- Báo cáo API, mục 1: phần "Android với `react-native-android-widget`".
- Docs thư viện: <https://saleksovski.github.io/react-native-android-widget/docs/>, các trang `handling-clicks`, `api/request-pin-widget`, `limitations`, `update-widget`, `tutorial/dark-mode-widget` và `tutorial/register-task-handler`.
- Từ phase 6: `src/lib/widget-data.ts` (`WidgetSource`, `propsAt`, `loadWidgetSource`), `WidgetSync`, `WidgetPreview` và trang `settings/widget.tsx`.

## Key insights

- **`react-native-android-widget` vẽ JSX thành ảnh bitmap** rồi đặt vào widget. Thư viện không có timeline. Vì vậy:
  - khi hệ thống gọi task handler (lúc thêm widget, đổi cỡ, hoặc mỗi giờ theo `updatePeriodMillis`), handler tự tính lại theo giờ hiện tại từ một snapshot;
  - ngày mới có thể hiện trễ tới 1 giờ. Đây là giới hạn đã biết của Android, chấp nhận.
  <!-- Updated: Red team 2026-12-05 - chu kỳ cập nhật 1 giờ theo khuyến nghị pin -->
  - Docs Android khuyên cập nhật không quá một lần mỗi giờ để giữ pin. Mỗi lần cập nhật khi app đang tắt là một lần khởi động JS headless, nên không đặt mức sàn 30 phút.
<!-- Updated: Red team 2026-12-05 - file Android cùng đuôi .ts với bản rỗng -->
- **Metro chọn file theo đuôi trước, nền tảng sau.** Với đuôi `ts`, Metro thử `widget.android.ts`, `widget.native.ts`, rồi `widget.ts`, trước khi xét tới bất kỳ file `.tsx` nào. Vì vậy file của Android phải là `widget.android.ts`. Nếu đặt là `widget.android.tsx`, bản rỗng `widget.ts` sẽ được chọn, widget không bao giờ được cập nhật và luôn ở trạng thái khoá, trong khi typecheck vẫn sạch. JSX của Android nằm trong `src/widgets/android/*.tsx`.
- **Task handler chạy JS headless** trong chính bundle của app, nên dùng lại được `propsAt` và `expo-sqlite/kv-store`. Không cần SharedPreferences.
- **`requestPinWidget` trả `false`** khi launcher không hỗ trợ, và thư viện không có hàm kiểm tra trước. Thiết kế yêu cầu chỉ hiện nút khi pin được, nên cần một Expo module cục bộ gọi `AppWidgetManager.isRequestPinAppWidgetSupported()`. Theo docs Android, giá trị này nên được kiểm lại mỗi khi app về foreground.
- **Vùng chạm không được lồng nhau.** Vùng nội dung (mở `spend://`) và nút + (mở `spend://expense`) phải nằm cạnh nhau.

## Requirements

### Cấu hình

- Chạy `npx expo install react-native-android-widget@0.26.1`. Gói không có trong danh sách của SDK, nên ghim đúng phiên bản này (không có `^`) trong `package.json`.
- Thêm plugin vào `app.json`:

  ```json
  ["react-native-android-widget", {
    "widgets": [
      { "name": "SpendSmall", "label": "Spend", "minWidth": "110dp", "minHeight": "110dp", "targetCellWidth": 2, "targetCellHeight": 2,
        "updatePeriodMillis": 3600000, "previewImage": "./assets/widget-preview/small.png" },
      { "name": "SpendMedium", "label": "Spend", "minWidth": "250dp", "minHeight": "110dp", "targetCellWidth": 4, "targetCellHeight": 2,
        "updatePeriodMillis": 3600000, "previewImage": "./assets/widget-preview/medium.png" }
    ]
  }]
  ```

- Hai ảnh preview: chụp từ board `Widgets` trên canvas (bản sáng, có dữ liệu), ở mật độ xxhdpi.
<!-- Updated: Red team 2026-12-05 - chỉ nạp thư viện widget Android trên Android -->
- Entry: thêm `index.ts` ở gốc repo:
  - import `expo-router/entry`;
  - khi `Platform.OS === 'android'`, nạp `react-native-android-widget` và `./src/widgets/android/task-handler` bằng `require()` ngay trong nhánh đó, rồi gọi `registerWidgetTaskHandler(widgetTaskHandler)`. Ép kiểu kết quả `require()` bằng `typeof import('…')` để giữ type.

  Không dùng `import` ở đầu file cho hai module này: `import` được hoist, nên thư viện chỉ dành cho Android sẽ bị nạp cả trên iOS. Bản build production còn bỏ được nhánh này khỏi bundle iOS, vì `Platform.OS` được thay bằng hằng.

  Rồi đổi `"main"` trong `package.json` thành `index.ts`.

### Dữ liệu và cập nhật

- **`src/lib/widget.android.ts`** (đuôi `.ts`, xem Key insights) xuất `updateWidgets(db)` với cùng chữ ký như `widget.ts`:
  1. `loadWidgetSource(db)`. Chưa có Pro thì snapshot không chứa số liệu (phase 6);
  2. ghi snapshot JSON vào kv-store, key `widgetSource`;
  3. gọi `requestWidgetUpdate` cho `SpendSmall` và `SpendMedium`. Hàm `renderSpend(name, props)` trong `src/widgets/android/render.tsx` trả `{ light, dark }` vẽ từ `propsAt(source, new Date())`, nên file này không chứa JSX.
- **`src/widgets/android/task-handler.tsx`**
  - Với `WIDGET_ADDED`, `WIDGET_UPDATE` và `WIDGET_RESIZED`: đọc snapshot, gọi `propsAt(source, new Date())`, rồi `props.renderWidget({ light, dark })`. Chọn cỡ theo `props.widgetInfo.widgetName`.
  - Chưa có snapshot (app chưa mở lần nào sau khi cài): vẽ trạng thái khoá.
  - Các sự kiện khác: không làm gì.
- **`WidgetSync`** (phase 6) giữ nguyên. Metro chọn `widget.android.ts` vì nó cùng đuôi `.ts` với `widget.ts`.

### Giao diện widget

- Dùng `FlexWidget`, `TextWidget` và `SvgWidget` của thư viện. Số đo, màu và các trạng thái (có dữ liệu, đầu tháng, khoá) giống phase 6.
- Bố cục co giãn theo cỡ thật của ô widget, không cố định 170 hay 364.
- Ký hiệu tiền nhỏ hơn số: đặt hai `TextWidget` cạnh nhau, căn đáy.
- Icon ổ khoá và dấu cộng là SVG Material Symbols, nhúng dạng chuỗi.
- Bản tối nhận prop `dark` và đổi màu theo bảng token của phase 6.
- **Vùng chạm** (`clickAction="OPEN_URI"`):
  - cỡ nhỏ: toàn widget mở `spend://`, hoặc `spend://pro` khi khoá;
  - cỡ vừa: cột trái và vùng cột biểu đồ mở `spend://` (hoặc `spend://pro` khi khoá); nút + mở `spend://expense`. Ba vùng nằm cạnh nhau, không lồng.

### Nút ghim và trang Widget trên Android

- **Module cục bộ `modules/widget-pin`**, tạo bằng `npx create-expo-module@latest --local widget-pin`:
  - chỉ có Android (`platforms: ["android"]` trong `expo-module.config.json`);
  - hàm Kotlin `isSupported(): Boolean` gọi `AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported()`;
  - phần JS dùng `requireOptionalNativeModule`, và trả `false` khi không có module.
- **Phần cuối trang `settings/widget.tsx` khi có Pro trên Android.** Canvas chưa vẽ phần này; dựng theo bố cục trạng thái chưa có Pro (đoạn chữ, rồi nút lớn):
  - đoạn `t.widgetAndroid` 15/20/500, lề 20 6 0;
  - nút lớn `t.widgetAdd` (cách trên 16), chỉ hiện khi `isSupported()` trả `true`. Kiểm lúc mở trang và mỗi khi `AppState` về `active`;
  - chạm nút gọi `requestPinWidget({ widgetName: 'SpendMedium' })`. Nhận `false` thì không làm gì thêm, vì đoạn hướng dẫn đã nằm ngay trên nút.

## Architecture

```
index.ts                                 Entry: expo-router và task handler (chỉ Android)
src/lib/widget.android.ts                updateWidgets: snapshot vào kv-store, requestWidgetUpdate
src/widgets/android/SpendSmall.tsx       Widget nhỏ
src/widgets/android/SpendMedium.tsx      Widget vừa
src/widgets/android/parts.tsx            Phần dùng chung: số tiền, cột, khối khoá, màu
src/widgets/android/render.tsx           renderSpend(name, props): trả { light, dark }
src/widgets/android/task-handler.tsx     widgetTaskHandler
modules/widget-pin/                      Expo module cục bộ: isSupported()
assets/widget-preview/small.png, medium.png
```

## Files

- Tạo: các file và thư mục trong sơ đồ trên.
- Sửa:
  - `app.json`, `package.json` (`main` và gói mới);
  - `src/app/settings/widget.tsx` (phần cuối trên Android).

## Steps

1. Cài gói, thêm plugin, chụp hai ảnh preview.
2. Viết `parts.tsx`, `SpendSmall.tsx` và `SpendMedium.tsx`.
3. Viết `task-handler.tsx` và `index.ts`, rồi đổi `main`.
4. Viết `render.tsx` và `widget.android.ts`.
5. Tạo `modules/widget-pin` và thêm phần cuối trang Widget cho Android.
6. Làm development build cho Android. Thử trên ít nhất một máy Pixel (launcher có hỗ trợ pin) và, nếu có, một launcher không hỗ trợ pin. Các dòng có "tắt hẳn app" chạy trên bản build `preview` (phase 1), vì development build cần Metro để chạy JS headless.

## Todo

- [x] Cài `react-native-android-widget` 0.26.1, plugin, hai ảnh preview
- [x] Hai widget Android, có trạng thái khoá và đầu tháng, sáng và tối
- [x] `index.ts` với task handler; `main` trỏ về `index.ts`
- [x] `render.tsx` và `widget.android.ts` ghi snapshot và cập nhật cả hai cỡ
- [x] `modules/widget-pin` và nút "Thêm vào màn hình chính"
- [x] Typecheck và lint sạch
- [ ] So với board `Widgets` trên máy Android, cả sáng và tối

## Success criteria

- Hai widget hiện đúng như board `Widgets`, cả sáng lẫn tối. Đổi theme máy thì widget đổi theo.
- Có Pro: widget không ở trạng thái khoá. Thêm khoản chi trong app: widget cập nhật ngay. Điều này cũng xác nhận Metro đã nạp `widget.android.ts`.
- Trên bản `preview`, tắt hẳn app, chờ qua nửa đêm: trong vòng 1 giờ, "Hôm nay" về 0 và các cột dịch.
- Chạm widget mở Home; chạm + mở Thêm khoản chi, phía dưới là Home; widget khoá mở sheet Spend Pro.
- Trên launcher hỗ trợ pin: nút "Thêm vào màn hình chính" hiện, chạm vào thì hệ thống hỏi thêm widget. Trên launcher không hỗ trợ: nút không hiện.
- iOS không bị ảnh hưởng: typecheck sạch, app iOS vẫn chạy với entry mới, và bundle iOS không nạp `react-native-android-widget`.
- Chưa có Pro: widget khoá, không có số tiền, cột có hình cố định.

## Risks

| Giả định | Dấu hiệu sai | Cách xử lý đã định |
|---|---|---|
| Launcher báo đúng kích thước widget | Ảnh widget bị co và nằm giữa cho tới lần chạm đầu | Giới hạn đã biết của thư viện; chấp nhận |
| Vùng chạm đặt cạnh nhau chạy đúng trên máy thật | Chạm + lại mở Home | Bỏ vùng chạm ở cột biểu đồ, chỉ giữ cột trái và nút + |
| Đổi `main` sang `index.ts` không ảnh hưởng iOS và deep link | Lỗi lúc khởi động hoặc deep link không mở đúng màn | Thư viện Android chỉ được `require()` trong nhánh Android; kiểm deep link lạnh trên bản `preview` của cả hai nền tảng ở phase 8 |
| Thư viện chỉ có một người bảo trì | Bản RN hoặc SDK sau làm hỏng thư viện | Phương án thay thế đã có trong báo cáo: Voltra, hoặc `expo-widgets` Android khi có action mở URL và pin |

## Verification

```bash
ak host gate -- npx tsc --noEmit
```

```bash
npx expo lint
```
