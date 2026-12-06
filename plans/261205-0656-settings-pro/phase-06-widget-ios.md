---
phase: 6
title: "Widget màn hình chính trên iOS"
status: in-progress
priority: P2
effort: "12h"
dependencies: [5]
---

# Phase 6: Widget màn hình chính trên iOS

## Goal

- Thêm widget Spend hai cỡ (nhỏ và vừa) cho iPhone, có trạng thái khoá khi chưa có Pro.
- Thêm hàng "Widget màn hình chính" và trang hướng dẫn trong Cài đặt.
- Dựng phần dữ liệu dùng chung, để phase 7 làm widget Android trên cùng nền đó.

## Context

- Canvas:
  - board `Widgets` (hai cỡ và các trạng thái: có dữ liệu, ngày đầu tháng, khoá; sáng và tối);
  - board `Widget` và `WidgetDark` (trang widget khi có Pro);
  - board `WidgetLocked` và `ProWidget` (khi chưa có Pro, và sheet Pro mở từ trang này);
  - board `Features`, cột widget.
- Báo cáo API, mục 1 (Widget): phần iOS với `expo-widgets` và phần "Chung cho cả hai nền tảng". Riêng cấu hình `initialLayout` ở dòng 56 và 66 của báo cáo là sai; làm theo mục "File đăng ký widget" dưới đây.
- Docs: <https://docs.expo.dev/versions/v58.0.0/sdk/widgets/> (mục "The `'widget'` directive" và `createWidget(name, widget, initialProps)`) và các trang SwiftUI của `@expo/ui` v58.
- Phần do phase trước tạo:
  - `PageHeader` và mục `t.appearance` (phase 3);
  - `identify(null)` luôn tắt cờ Pro, và `pro.tsx` tự đóng khi đã có Pro (phase 2).
- Code hiện tại:
  - `src/lib/db.ts:29-40` (`changed` và `subscribe` chưa được xuất) và `src/lib/db.ts:94` (`useMonth` đang dùng `subscribe`);
  - `src/lib/pro.ts:13-34` (listener của Pro);
  - `src/lib/money.ts:25-29` (`formatMoney`, `currencySymbol`);
  - `src/lib/i18n.ts:64-67` (`monthLabel` so năm với `new Date()`).

## Key insights

- **Widget có runtime JS riêng.** Hàm widget bắt đầu bằng directive `'widget'` và chạy trong runtime đó. Bên trong không dùng được hook, async hay import, và không đọc được hằng khai báo ngoài hàm, kể cả hằng ở đầu chính file đó.
  - Mọi chuỗi, số tiền đã định dạng và chiều cao cột phải được tính sẵn ở app rồi truyền qua props.
  - Màu và mọi hằng số khác được khai báo bên trong hàm widget; màu chọn theo `environment.colorScheme`.
<!-- Updated: Red team 2026-12-05 - initialLayout phải là file gọi createWidget; initialProps nhúng lúc build -->
- **File đăng ký widget được build riêng.** `ios.initialLayout` phải trỏ tới file gọi `createWidget`. Lúc build iOS, `expo-widgets` bundle riêng file đó, thay mọi import không phải đường dẫn tương đối bằng module rỗng, chạy bundle trong Node, rồi nhúng `initialProps` vào extension. File không gọi `createWidget` thì build lỗi.
  - Vì vậy `src/widgets/SpendWidget.tsx` chứa cả hàm widget, `initialProps` và `export default createWidget(...)`, và chỉ import `expo-widgets` với `@expo/ui`.
  - `initialProps` là hằng viết sẵn. Nó không được phụ thuộc ngôn ngữ của máy, vì được chụp lúc build.
- **Timeline thay cho việc mở app lúc nửa đêm.** Khoản chi chỉ đổi khi app đang mở. Vì vậy app tính được trước widget sẽ trông thế nào ở mỗi nửa đêm sắp tới: hôm nay về 0, cột dịch sang trái, sang tháng mới thì tổng về 0.
  - Mọi chuỗi phụ thuộc ngày phải tính theo chính ngày của entry, không theo lúc tính. `monthLabel` hiện so năm với `new Date()`, nên entry tháng 1 tính trong tuần cuối tháng 12 sẽ có thêm năm. Phải sửa như mục "Dữ liệu".
- **Cập nhật miễn phí khi app đang mở.** Lần reload gọi lúc app ở foreground không tính vào budget của WidgetKit, nên có thể cập nhật sau mỗi lần sửa dữ liệu.
- **Người chưa có Pro vẫn thêm được widget** từ gallery. Vì vậy `initialProps` là trạng thái khoá. Chữ duy nhất trong đó là "Spend Pro", vì tên thương hiệu không cần dịch; dòng `unlock` để trống. Lần mở app đầu tiên sẽ thay bằng props đã bản địa hoá.
- **Metro chọn file theo đuôi trước, nền tảng sau.** Với mỗi đuôi trong `sourceExts` (`ts` đứng đầu), Metro thử `.ios`, `.native`, rồi file không có nền tảng. Vì vậy `widget.ts`, `widget.ios.ts` và `widget.android.ts` (phase 7) phải cùng đuôi `.ts`. Nếu khác đuôi, bản rỗng `widget.ts` sẽ được chọn trước.

## Requirements

### Dữ liệu

`src/lib/widget-data.ts` (dùng chung với phase 7):

```ts
export type WidgetSource = {
  pro: boolean;
  month: string;                   // 'YYYY-MM' của lúc tính
  monthTotal: number;              // đơn vị nhỏ nhất của tiền tệ
  perDay: Record<string, number>;  // 7 ngày gần nhất, khoá 'YYYY-MM-DD'
};
export type Amount = { lead: string; num: string; trail: string };
export type WidgetProps = {
  pro: boolean;
  month: string;          // monthLabel(ngày, ngày)
  total: Amount;
  today: Amount;
  empty: boolean;         // tổng tháng bằng 0
  bars: number[];         // 7 chiều cao, 4 đến 62
  days: string[];         // 7 nhãn thứ, phần tử cuối là hôm nay
  todayLabel: string;     // t.today
  unlock: string;         // t.widgetUnlock
};
export async function loadWidgetSource(db: SQLiteDatabase): Promise<WidgetSource>;
export function propsAt(source: WidgetSource, date: Date): WidgetProps;
```

<!-- Updated: Red team 2026-12-05 - truy vấn theo khoảng ngày; monthLabel theo ngày của entry; trạng thái khoá không mang số liệu -->
- **`loadWidgetSource`**
  - Chưa có Pro: không đọc DB, trả `{ pro: false, month, monthTotal: 0, perDay: {} }`. Nhờ vậy snapshot trong App Group không chứa số liệu nào.
  - Có Pro: chạy hai câu SQL, đều dùng được index `expenses_date`:
    - `SELECT date, SUM(amount) AS total FROM expenses WHERE date >= ? GROUP BY date`;
    - `SELECT SUM(amount) AS total FROM expenses WHERE date >= ? AND date < ?`, với hai mốc là ngày 1 của tháng này và ngày 1 của tháng sau. Không dùng `LIKE`, vì `LIKE` không dùng index.
- **`propsAt`** là hàm thuần, tính được cho bất kỳ ngày nào từ hôm nay trở đi:
  - ngày sau hôm nay tính là 0;
  - sang tháng khác `source.month` thì tổng tháng là 0 và `empty` là true;
  - `month` là `monthLabel(date, date)`;
  - `pro` false: `total` và `today` là `{ lead: '', num: '', trail: '' }`, `bars` là một dãy cố định chỉ để trang trí (ví dụ `[22, 36, 28, 48, 30, 56, 40]`).
- **`monthLabel(d, now = new Date())`** trong `src/lib/i18n.ts`: thêm tham số `now` để so năm. Các chỗ gọi hiện có giữ nguyên hành vi.
- **Chiều cao cột:** `4 + (v / max) × 58`, với `max = Math.max(1, ...values)`.
- **Nhãn thứ:**
  - tiếng Việt: `T2` đến `T7`, rồi `CN`;
  - tiếng Anh: `Intl.DateTimeFormat(localeTag, { weekday: 'narrow' })`.
- **`Amount`:** tách `currencySymbol` khỏi chuỗi của `formatMoney`, để widget vẽ ký hiệu nhỏ hơn số.
  - Ký hiệu đứng sau số (ví dụ VND) thì nằm ở `trail`; đứng trước (ví dụ USD) thì nằm ở `lead`.
  - Không tìm thấy ký hiệu trong chuỗi thì để cả chuỗi ở `num`.

### Widget (`src/widgets/SpendWidget.tsx`, board `Widgets`)

Màu dùng đúng giá trị trong `theme.ts`, viết lại bên trong hàm widget:

| Token | Sáng | Tối |
|---|---|---|
| `card` | `#FFFFFF` | `#1C1C1E` |
| `text` | `#0B0B0C` | `#FFFFFF` |
| `dim` | `#8A8A8E` | `#8E8E93` |
| `fill` | `#EBEBF0` | `#2C2C2E` |
| `bg` | `#F5F5F7` | `#000000` |

Nếu câu hỏi 4 chốt đổi màu `dim`, đổi ở cả `theme.ts` và trong widget.

- **Nền:** `containerBackground` màu `card`. Thiếu modifier này thì iOS 17 trở lên chỉ hiện dòng "Please adopt containerBackground API".
- **Cỡ nhỏ** (`systemSmall`), padding 16, xếp dọc:
  1. tên tháng 13/16/600 màu `dim`;
  2. tổng tháng 24/29/700, letter-spacing -0.6, ký hiệu tiền 15, cách trên 4;
  3. khoảng trống co giãn;
  4. `todayLabel` 13/16/600 màu `dim`;
  5. số hôm nay 17/22/600, ký hiệu tiền 13, cách trên 2.
- **Cỡ vừa** (`systemMedium`), padding 16:
  - Cột trái giống cỡ nhỏ, riêng tổng tháng là 28/34/700, letter-spacing -0.8, ký hiệu tiền 17.
  - Cột phải rộng 148, cách cột trái 16:
    - nút + tròn 30 nền `text`, dấu cộng 12 màu `bg`, nằm góc trên bên phải;
    - 7 cột ở đáy, mỗi cột rộng 10, bo 3, cao theo `bars`; khung cột cao 62.
    - Cột hôm nay có độ mờ 1, các cột khác 0.22.
    - Nhãn thứ 11/13/600 cách cột 6. Nhãn hôm nay màu `text`, các nhãn khác `dim`.
- **Số tiền:** chữ số đều (`monospacedDigit`) và một dòng. Số dài thì co chữ (`minimumScaleFactor` 0.6), không cắt.
<!-- Updated: Red team 2026-12-05 - che số khi máy khoá -->
- **Che số khi máy khoá:** gắn `privacySensitive()` cho hai số tiền và khối 7 cột. WidgetKit tự che các phần này khi máy đang khoá, ví dụ ở chế độ StandBy.
- **Ngày đầu tháng hoặc chưa có chi tiêu** (`empty`): số tiền màu `dim`, tên tháng là tháng mới.
- **Khoá** (`pro` false):
  - ô tròn 32 nền `fill` có ổ khoá 17 màu `text`;
  - khoảng trống;
  - "Spend Pro" 15/20/600;
  - `unlock` 13/17/500 màu `dim`, cách trên 2 (bỏ hẳn dòng này khi `unlock` rỗng);
  - cỡ vừa giữ 7 cột bên phải với chiều cao cố định từ `propsAt`, độ mờ 0.12, mọi nhãn màu `dim`.
- **Chạm** (một widget chỉ có một `widgetURL`):
  - toàn widget: `spend://`, hoặc `spend://pro` khi khoá;
  - nút + (chỉ cỡ vừa): `Link` tới `spend://expense`.

### File đăng ký widget và cập nhật

<!-- Updated: Red team 2026-12-05 - gộp createWidget vào file initialLayout; ba file widget cùng đuôi .ts -->
- **`src/widgets/SpendWidget.tsx`** (file `initialLayout`):
  - chỉ import `expo-widgets`, `@expo/ui/swift-ui` và `@expo/ui/swift-ui/modifiers`;
  - chứa hàm widget, `initialProps` dạng literal (trạng thái khoá như ở Key insights) và `export default createWidget('SpendWidget', SpendWidget, initialProps)`.
- **`src/lib/widget.ios.ts`**: import default export của `@/widgets/SpendWidget`. Xuất `updateWidgets(db: SQLiteDatabase): Promise<void>`, gọi `updateTimeline` với 8 entry: lúc này và 7 nửa đêm tiếp theo, mỗi entry có props là `propsAt(source, ngày đó)`.
- **`src/lib/widget.ts`**: bản rỗng cho các nền tảng khác, cùng chữ ký `updateWidgets(db: SQLiteDatabase): Promise<void>`, để import không cần điều kiện. Ba file `widget*.ts` dùng chung một type cho chữ ký này, khai báo trong `widget-data.ts`.
- **`src/lib/db.ts`**: xuất `subscribe`, đổi tên thành `subscribeExpenses`, và sửa chỗ gọi trong `useMonth` (`src/lib/db.ts:94`).
- **`src/lib/pro.ts`**: xuất `subscribePro`, dùng chung tập listener với `usePro`.
- **`WidgetSync()`** là component render `null`, đặt trong `SQLiteProvider` ở `_layout.tsx`.
  - Gọi `updateWidgets(db)` khi mở app, khi dữ liệu đổi, khi trạng thái Pro đổi và khi `AppState` chuyển sang `active`, vì ngày có thể đã đổi.
  - Gom các lần gọi liên tiếp bằng debounce 300 ms (ví dụ khi `seed` hay khôi phục). Huỷ timer khi component unmount.
  - Lỗi thì bỏ qua; ở chế độ dev thì in `console.warn`.
- **Đổi tiền tệ** đã gọi `reloadAppAsync`, nên lần mở app sau tự cập nhật.

### Hàng và trang Widget trong Cài đặt

- **Hàng "Widget màn hình chính"** (mục `t.appearance` do phase 3 tạo, dưới hàng Bộ icon):
  - icon `widget.small` / `widgets`;
  - có nhãn PRO khi chưa có Pro, luôn có chevron;
  - luôn mở `/settings/widget`, để người chưa có Pro cũng xem trước được.
- **Trang `/settings/widget`** (board `Widget` và `WidgetLocked`):
  1. `PageHeader` với tiêu đề `t.widget`.
  2. `WidgetPreview`, rộng 362, gồm:
     - nền "màn hình chính": padding 18, bo 22, khoảng cách 18, màu `#DCD6CA` (sáng) hoặc `#3A352E` (tối);
     - hàng trên: widget nhỏ thu theo tỉ lệ 146/170, cách 24 là lưới 2×2 ô icon app. Mỗi ô 56, bo 14, màu `rgba(255,255,255,0.55)` (sáng) hoặc `rgba(255,255,255,0.14)` (tối); khoảng cách 34 theo hàng, 28 theo cột;
     - hàng dưới: widget vừa thu theo bề rộng bên trong.

     <!-- Updated: Red team 2026-12-05 - preview dùng dữ liệu mẫu cố định -->
     Preview là component React Native vẽ lại thiết kế trên. Nó dùng một `WidgetSource` mẫu cố định (`pro: true`) đi qua `propsAt`, nên tên tháng, nhãn thứ và tiền tệ theo cài đặt của người dùng. Preview không đọc DB và luôn ở trạng thái có dữ liệu, giống board `Widget` và `WidgetLocked`, kể cả khi chưa có Pro hay tháng chưa có khoản chi.
     - Số mẫu: tiền tệ VND dùng đúng số trên board; tiền tệ khác dùng một bộ số nhỏ hơn cho tự nhiên (tổng tháng 1 284,50, hôm nay 42,80), quy về đơn vị nhỏ nhất theo số chữ số lẻ của tiền tệ.
  3. Chú thích `t.widgetSizes`.
  4. Phần cuối:
     - có Pro trên iOS: tiêu đề mục `t.widgetHowTo`, rồi một thẻ 3 bước (`t.widgetStep1` đến `t.widgetStep3`). Mỗi bước cao tối thiểu 52, padding 8 16, có số trong vòng tròn 26 nền `fill`, chữ 15/20/500; đường ngăn thụt vào 54;
     - chưa có Pro: dòng `t.widgetLocked` 15/20/500 (lề 20 6 0), rồi nút lớn `t.unlockPro` (cách trên 16) mở `/pro`;
     - có Pro trên Android: làm ở phase 7.
- **Sheet Pro mở bằng `spend://pro` khi đã có Pro** (widget chưa kịp cập nhật): `pro.tsx` đã tự đóng khi có Pro từ phase 2, không cần sửa thêm.

### Cấu hình (`app.json`)

```json
["expo-widgets", {
  "widgets": [{
    "name": "SpendWidget",
    "displayName": "Spend",
    "description": "Your spending this month and today.",
    "ios": { "supportedFamilies": ["systemSmall", "systemMedium"], "initialLayout": "./src/widgets/SpendWidget.tsx" }
  }]
}]
```

- `initialLayout` trỏ tới file gọi `createWidget` (xem mục "File đăng ký widget và cập nhật").
- Plugin tự thêm App Group `group.com.dantech.spend` và target `com.dantech.spend.ExpoWidgetsTarget` vào `extra.eas.build.experimental.ios.appExtensions`.
- Nếu plugin bản địa hoá được `displayName` và `description` thì thêm bản tiếng Việt; nếu không thì giữ tiếng Anh như trên.

## Architecture

```
src/widgets/SpendWidget.tsx      File initialLayout: hàm 'widget', initialProps và createWidget
src/lib/widget-data.ts           WidgetSource, propsAt, loadWidgetSource, type của updateWidgets (dùng chung iOS và Android)
src/lib/widget.ios.ts            updateWidgets: timeline 8 entry
src/lib/widget.ts                Bản rỗng, cùng chữ ký
src/components/WidgetSync.tsx    Nghe dữ liệu, Pro và AppState rồi gọi updateWidgets
src/components/WidgetPreview.tsx Bản React Native của hai widget với dữ liệu mẫu, dùng trong Cài đặt
src/app/settings/widget.tsx      Trang widget
```

Để phase 7 dùng lại: Android chỉ cần thêm `widget.android.ts` (cùng đuôi `.ts`) và các component Android. `widget-data.ts`, `WidgetSync` và `WidgetPreview` giữ nguyên; trang widget chỉ thêm phần cuối khi có Pro trên Android. Đây là ranh giới đã được kiểm bằng cách lần thử một nền tảng thứ hai.

## Files

- Tạo: 7 file trong sơ đồ trên.
- Sửa:
  - `app.json`, `package.json`;
  - `src/app/_layout.tsx` (đặt `<WidgetSync />`);
  - `src/app/settings/index.tsx` (hàng Widget);
  - `src/lib/db.ts` (`subscribeExpenses` và `useMonth`), `src/lib/pro.ts`, `src/lib/i18n.ts` (`monthLabel`).

## Steps

1. Chạy `npx expo install expo-widgets @expo/ui`, rồi thêm plugin vào `app.json`.
2. Sửa `monthLabel`, rồi viết `widget-data.ts`. Kiểm `propsAt` bằng tay với bốn ngày: hôm nay, ngày mai, ngày 1 tháng sau, và ngày 1/1 năm sau tính từ ngày 31/12.
3. Viết `SpendWidget.tsx`: hàm widget (trạng thái khoá trước, rồi hai cỡ), `initialProps` và `createWidget`. Đọc docs `@expo/ui` v58 cho tên component và modifier; typecheck sẽ bắt tên sai. Kiểm file chỉ import `expo-widgets` và `@expo/ui`.
4. Viết `widget.ios.ts`, `widget.ts` và `WidgetSync.tsx`; xuất `subscribeExpenses` (sửa cả `useMonth`) và `subscribePro`.
5. Viết `WidgetPreview.tsx` và trang `settings/widget.tsx`; thêm hàng Widget.
6. Làm development build cho iOS. Thêm widget ở cả hai cỡ, rồi kiểm theo Success criteria. Các dòng có "app tắt hẳn" chạy trên bản build `preview` (phase 1).

## Todo

- [x] Cài `expo-widgets` và `@expo/ui`, thêm plugin
- [x] `monthLabel(d, now)`; `widget-data.ts` với `propsAt` đúng cho hôm nay, ngày mai, đầu tháng và đầu năm
- [x] `SpendWidget.tsx` gồm hàm widget, `initialProps` và `createWidget`; hai cỡ, trạng thái khoá và đầu tháng, sáng và tối
- [x] `widget.ios.ts` (timeline 8 entry), `widget.ts`, `WidgetSync`
- [x] Hàng Widget, trang widget và `WidgetPreview` với dữ liệu mẫu
- [x] Typecheck và lint sạch
- [ ] So với board `Widgets`, `Widget` và `WidgetLocked` trên máy

## Success criteria

- Build iOS qua bước build của `ExpoWidgets` mà không lỗi `initialLayout`.
- Widget hiện đúng các board `Widgets` ở cả sáng lẫn tối, tiếng Việt lẫn tiếng Anh.
- Thêm một khoản chi trong app rồi về màn hình chính: widget đã có số mới.
- Trên bản `preview`, để máy qua nửa đêm mà không mở app: "Hôm nay" về 0 và các cột dịch sang trái. Qua ngày 1: tổng tháng về 0, tên tháng đổi. Entry của tháng 1 tính từ tháng 12 không có số năm.
- Chạm widget mở Home. Chạm + mở màn Thêm khoản chi, phía dưới là Home, kể cả khi app đang tắt hẳn (thử trên bản `preview`).
- Chưa có Pro: widget khoá, không có số tiền, cột có hình cố định; chạm vào mở sheet Spend Pro. Mua xong: widget mở khoá mà không cần làm gì thêm.
- Có Pro, máy khoá ở chế độ StandBy: số tiền và cột bị che.
- Đăng xuất: widget về trạng thái khoá.
- Trang Widget hiện dữ liệu mẫu, kể cả vào ngày 1 hay khi máy chưa có khoản chi nào.

## Risks

| Giả định | Dấu hiệu sai | Cách xử lý đã định |
|---|---|---|
| EAS tự đăng ký App Group và cấp chứng chỉ cho target widget | Build EAS lỗi về provisioning profile hoặc App Group | Đăng ký App Group trên Apple Developer và gắn cho cả hai identifier, rồi build lại |
| Runtime widget nhận đủ 8 entry timeline | Widget đứng ở một ngày cũ sau nửa đêm | Giảm còn 2 entry (lúc này và nửa đêm tới), chấp nhận số cũ nếu không mở app nhiều ngày |
| `@expo/ui` có đủ modifier cho số đo trên (`minimumScaleFactor`, `monospacedDigit`, `privacySensitive`, độ mờ từng cột) | Typecheck báo thiếu, hoặc widget khác board | Dùng phương án gần nhất có trong docs và ghi lại chỗ khác so với board |
| Không mở app quá 7 ngày là hiếm | Widget hiện ngày cũ | Chấp nhận; lần mở app sau tự sửa |

## Security

- Widget chỉ nhận số tổng đã tính sẵn; không có ghi chú hay tên danh mục.
- Chưa có Pro: snapshot không chứa số liệu nào, cột có hình cố định.
- Có Pro: số tiền và cột gắn `privacySensitive()`, nên bị che khi máy khoá (ví dụ StandBy).

## Verification

```bash
ak host gate -- npx tsc --noEmit
```

```bash
npx expo lint
```
