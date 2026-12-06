---
phase: 3
title: "Bộ icon danh mục"
status: in-progress
priority: P2
effort: "7h"
dependencies: [2]
---

# Phase 3: Bộ icon danh mục

## Goal

Người có Pro chọn được một trong bốn bộ icon và màu cho danh mục: Mặc định, Chất liệu Việt, Nhẹ nhàng và Emoji. Chọn xong, mọi chỗ có danh mục đổi ngay. Người chưa có Pro vẫn xem trước được các bộ.

## Context

- Canvas, trang "Màn hình và trạng thái": `IconSets`, `IconSetsLocked`, `IconSetsDark`, `ProIcons`, `SettingsViet`, `HomeViet`.
- Canvas, trang "Design system":
  - `DSCategories` ("Danh mục và bộ icon": 4 bộ, sáng và tối);
  - `DSComponents` ("Thẻ bộ icon");
  - `DSColors`.
- Canvas, trang "Đề xuất icon và màu", và báo cáo [261205-0209-research-category-icons-colors.md](../reports/261205-0209-research-category-icons-colors.md).
- Báo cáo API, mục 6 (Icon).
- Phần do phase trước tạo: pref `iconSet` với `usePrefs` và `setPref`, cùng các chuỗi mới (phase 1); `Row` và các thành phần khác trong `Settings.tsx`, `ProPill`, và trang `settings/index.tsx` (phase 2).
- Code hiện tại:
  - `src/lib/categories.ts`;
  - `src/components/ExpenseRow.tsx:38-39`;
  - `src/app/index.tsx:204-213` (chip và thanh tỉ lệ trong `CategoryRow`);
  - `src/app/expense.tsx:93-104` (bảng chọn danh mục).

## Key insights

- **Phạm vi:** bộ icon chỉ đổi icon và màu của danh mục. Các icon khác của app vẫn dùng SF Symbols và Material Symbols.
- **Bộ đang dùng:** `pro ? prefs.iconSet : 'def'`. Khi mất Pro (ví dụ đăng xuất), app vẫn nhớ bộ đã chọn và dùng lại khi có Pro.
- **Cách vẽ:** ba bộ mới vẽ bằng `react-native-svg` từ path đã trích sẵn. Không dùng `phosphor-react-native`, không dùng `expo-image`.
- **Dữ liệu icon** (đã kiểm với `@iconify-json/ph` 1.2.2 và `@iconify-json/fluent-emoji-flat` 1.2.6):
  - Phosphor fill: một `<path fill="currentColor">`, khung 256.
  - Phosphor duotone: `<g fill="currentColor">` bọc hai `<path>`; path nền có `opacity=".2"`; khung 256.
  - Fluent Emoji Flat: `<g fill="none">` bọc 2 đến 7 `<path fill="#…">`, khung 32. Riêng `house` có `fill-rule` và `clip-rule` kiểu `evenodd`. Không icon nào có gradient hay `transform`.
- **Icon cà phê của bộ Chất liệu Việt** là hình phin tự vẽ, vì Phosphor không có. Path ở cuối file này.

## Requirements

### Bộ và màu

| Bộ | Icon | Nền chip | Màu icon | Thanh tỉ lệ ở Home | Bảng chọn, khi chọn | Bảng chọn, khi không chọn |
|---|---|---|---|---|---|---|
| Mặc định (`def`) | SF và Material như hiện tại | màu danh mục, alpha `22` | màu danh mục | màu danh mục | nền màu danh mục, icon trắng | nền `fill`, icon `dim` |
| Chất liệu Việt (`viet`) | Phosphor fill | màu Việt | màu chữ trên nền đặc | màu Việt | nền màu Việt, icon màu chữ trên nền đặc | nền `fill`, icon `dim` |
| Nhẹ nhàng (`soft`) | Phosphor duotone | nền nhạt | mực | màu Việt | nền màu Việt, icon màu chữ trên nền đặc | nền `fill`, icon `dim` |
| Emoji (`emoji`) | Fluent Emoji Flat (màu có sẵn) | `fill` | giữ màu emoji | màu Việt | nền màu Việt | nền `fill` |

Màu "Việt", "chữ trên nền đặc", "nền nhạt" và "mực" lấy ở bảng dưới.

### Màu theo danh mục

Các giá trị được tính từ `tokens.mjs` của bản thiết kế. Dùng nguyên giá trị.

| id | Việt sáng | Việt tối | Chữ trên nền đặc | Nhẹ nhàng: nền sáng | Mực sáng | Nền tối | Mực tối |
|---|---|---|---|---|---|---|---|
| food | `#C54730` | `#DF5C53` | `#FFFFFF` | `#FFE7E0` | `#C54730` | `#442320` | `#DF5C53` |
| coffee | `#7B4104` | `#925A20` | `#FFFFFF` | `#FFEADB` | `#7B4104` | `#3C2919` | `#A86E37` |
| transport | `#397DE0` | `#5394FA` | `#FFFFFF` | `#E0F0FF` | `#397DE0` | `#1E2E47` | `#5394FA` |
| shopping | `#D962A2` | `#AC3D86` | `#FFFFFF` | `#FFE5F2` | `#CF5999` | `#3F2334` | `#C05098` |
| home | `#237B02` | `#558E00` | `#FFFFFF` | `#E3F5DF` | `#237B02` | `#243318` | `#558E00` |
| bills | `#3A43AB` | `#5864AB` | `#FFFFFF` | `#E7EDFF` | `#3A43AB` | `#272C43` | `#6976BE` |
| health | `#06958E` | `#04A2A1` | `#FFFFFF` | `#D8F6F3` | `#06958E` | `#0F3434` | `#04A2A1` |
| fun | `#E8A847` | `#CA9400` | `#2B1D00` | `#FDECD5` | `#B37600` | `#3A2B0D` | `#CA9400` |
| learn | `#885892` | `#C07AD0` | `#FFFFFF` | `#F8E8FC` | `#885892` | `#39253D` | `#C07AD0` |
| other | `#857F79` | `#8E8881` | `#FFFFFF` | `#F0EEEC` | `#857F79` | `#2F2D2B` | `#8E8881` |

Màu chữ trên nền đặc giống nhau ở chế độ sáng và tối.

### Tên icon

| id | Phosphor fill (`viet`) | Phosphor duotone (`soft`) | Fluent Emoji Flat (`emoji`) |
|---|---|---|---|
| food | `bowl-steam-fill` | `bowl-steam-duotone` | `steaming-bowl` |
| coffee | phin tự vẽ | `coffee-duotone` | `hot-beverage` |
| transport | `moped-fill` | `moped-duotone` | `motor-scooter` |
| shopping | `tote-simple-fill` | `tote-simple-duotone` | `shopping-bags` |
| home | `house-line-fill` | `house-line-duotone` | `house` |
| bills | `file-text-fill` | `file-text-duotone` | `receipt` |
| health | `heartbeat-fill` | `heartbeat-duotone` | `pill` |
| fun | `popcorn-fill` | `popcorn-duotone` | `popcorn` |
| learn | `graduation-cap-fill` | `graduation-cap-duotone` | `graduation-cap` |
| other | `dots-three-outline-fill` | `dots-three-outline-duotone` | `package` |

### Kích thước icon trong chip

Hàng chip 38 và chip 28 theo hàm `at(size, px38)` của bản thiết kế, tức là làm tròn `size × px / 38`. Hàng chip 52 lấy thẳng từ canvas (22, 26 và 30); bộ Mặc định giữ cỡ 22 như `expense.tsx:98` hiện nay.

| Chỗ dùng | Chip | Mặc định | Phosphor | Emoji |
|---|---|---|---|---|
| Hàng khoản chi, hàng danh mục ở Home | 38 | 18 | 22 | 24 |
| Bảng chọn ở Thêm khoản chi | 52 | 22 | 26 | 30 |
| Thẻ bộ icon | 28 | 13 | 16 | 18 |

### Trang Bộ icon (`/settings/icons`, board `IconSets` và `IconSetsLocked`)

- **Đầu trang:** nút quay lại tròn 36 và tiêu đề `t.iconSet` 17/22/600 ở giữa.
- **Dòng giới thiệu:** `t.iconSetLead` 15/20/500 màu `dim`, cách dưới 16.
- **Bốn thẻ**, khoảng cách 10:
  - nền `card`, bo 22, padding 14 16 16;
  - tên bộ 17/22/600, mô tả 13/18/500 màu `dim`;
  - bên phải là nút chọn 24 (khi có Pro, hoặc ở thẻ Mặc định), hay nhãn PRO (khi chưa có Pro, ở ba bộ mới);
  - một hàng 10 chip 28, cách trên 12, giãn đều;
  - thẻ đang chọn có viền trong 2px màu `text`.
- **Khi có Pro:** chạm thẻ là chọn ngay (rung `tap`) và mọi màn đổi theo. Chú thích cuối trang là `t.iconSetNote`.
- **Khi chưa có Pro:**
  - thẻ Mặc định hiện là đang chọn;
  - chạm thẻ có nhãn PRO thì mở `/pro`;
  - chú thích là `t.iconSetLocked`, kèm nút `t.unlockPro` (cao 56, cách trên 16) mở `/pro`.
- **Hàng "Bộ icon danh mục"** nằm trong mục `t.appearance` ở Cài đặt:
  - giá trị là tên bộ đang dùng;
  - có nhãn PRO khi chưa có Pro, luôn có chevron;
  - luôn mở trang Bộ icon, để người chưa có Pro cũng xem trước được.

## Architecture

<!-- Updated: Red team 2026-12-05 - trích path một lần, không commit script sinh -->
- **`src/lib/category-glyphs.ts`**: 30 glyph cố định, trích một lần từ hai gói Iconify rồi commit. Không có script sinh trong repo và không thêm devDependency, vì chỉ có 10 danh mục cố định và không yêu cầu nào cần sinh lại.
  - Cách trích: tải `@iconify-json/ph@1.2.2` và `@iconify-json/fluent-emoji-flat@1.2.6` bằng `npm pack` vào một thư mục tạm ngoài repo. Một lệnh tạm đọc `icons.json`, lần theo `aliases`, rồi tách `<g fill>` và `<path d fill opacity fill-rule clip-rule>`. Gặp phần tử hay thuộc tính khác thì dừng và báo lỗi.
  - Kiểm giá trị trước khi ghi: `d` chỉ gồm lệnh path SVG, chữ số, dấu chấm, dấu phẩy, dấu trừ và khoảng trắng; `fill` là mã hex hoặc `currentColor`; `opacity` là số từ 0 đến 1. Ghi mọi chuỗi bằng `JSON.stringify`.
  - Đầu file ghi: nguồn (hai gói và đúng phiên bản trên), tên icon đã lấy cho từng danh mục, và thông báo bản quyền MIT của Phosphor Icons và Microsoft Fluent Emoji. Icon phin là path tự vẽ ở cuối phase này, ghi rõ là không lấy từ gói nào.
- **Kiểu dữ liệu:**

  ```ts
  export type Glyph = { box: 256 | 32; paths: readonly { d: string; fill?: string; opacity?: number; evenOdd?: true }[] };
  // Thiếu fill nghĩa là tô theo màu truyền vào.
  export const GLYPHS: Record<'fill' | 'duo' | 'emoji', Record<CategoryId, Glyph>>;
  ```

- **`src/lib/category-sets.ts`** (viết tay): chứa bảng màu và quy tắc ở trên. `IconSetId` lấy từ `prefs.ts`. Dùng `Record<IconSetId, …>` để typecheck báo lỗi nếu thiếu bộ nào.
- **`src/components/CategoryIcon.tsx`:**
  - `useCategoryLook()` trả `{ chip(id), glyph(id), bar(id), pick(id, active) }`, tính theo bộ đang dùng và `useColorScheme()`;
  - `CategoryBadge({ id, size })` và `CategoryGlyph({ set, id, size, color })`: bộ `def` vẽ bằng `Icon`, các bộ khác bằng `Svg` và `Path`;
  - cả hai bọc trong `React.memo`.
- **`src/lib/categories.ts`** giữ `id`, `name`, `color`, `ios`, `android`, và xuất thêm kiểu `CategoryId`.

## Files

- Tạo:
  - `src/lib/category-glyphs.ts` (trích một lần, có ghi nguồn);
  - `src/lib/category-sets.ts`;
  - `src/components/CategoryIcon.tsx`;
  - `src/app/settings/icons.tsx`.
- Sửa:
  - `package.json` (`react-native-svg`);
  - `src/lib/categories.ts`, `src/components/ExpenseRow.tsx`, `src/app/index.tsx`, `src/app/expense.tsx`;
  - `src/app/settings/index.tsx`;
  - `src/components/Settings.tsx` (thêm `Radio` và `PageHeader`).

## Steps

1. Chạy `npx expo install react-native-svg`.
2. Trích 30 glyph như mục Architecture, ghi `category-glyphs.ts`, rồi xoá thư mục tạm. Kiểm file có 30 glyph, và icon coffee của bộ `fill` là hình phin.
3. Viết `category-sets.ts` và `CategoryIcon.tsx`.
4. Thay ba chỗ hiển thị danh mục:
   - chip ở `ExpenseRow.tsx:38-39`;
   - chip ở `index.tsx:204-205` và màu thanh ở `index.tsx:213`;
   - bảng chọn ở `expense.tsx:97-98`.
5. Thêm `Radio` và `PageHeader` vào `Settings.tsx` (phase 4 và phase 6 dùng lại). Viết `settings/icons.tsx`; thêm mục Giao diện và hàng Bộ icon vào Cài đặt.
6. Làm development build mới (vì `react-native-svg` có mã native) và so với các board ở mục Context.

## Todo

- [x] Cài `react-native-svg`
- [x] `category-glyphs.ts` có 30 glyph đã kiểm giá trị, đầu file ghi nguồn, phiên bản và giấy phép
- [x] `category-sets.ts` và `CategoryIcon.tsx`
- [x] Ba chỗ hiển thị danh mục dùng bộ đang chọn
- [x] Trang Bộ icon và hàng Bộ icon trong Cài đặt
- [x] Khi chưa có Pro: luôn dùng bộ Mặc định nhưng vẫn nhớ lựa chọn
- [x] Typecheck và lint sạch
- [ ] So với board trên máy, cả sáng và tối

## Success criteria

- Có Pro, chọn Chất liệu Việt: Home, danh sách theo ngày, tab danh mục và màn Thêm khoản chi đổi ngay, khớp với board `HomeViet` và `SettingsViet`.
- Đăng xuất: mọi chỗ về bộ Mặc định. Đăng nhập lại có Pro: bộ đã chọn trở lại.
- Ở chế độ dev, dùng `seed` để có tháng nhiều khoản chi: cuộn danh sách không giật hơn rõ rệt so với bộ Mặc định.

## Risks

| Giả định | Dấu hiệu sai | Cách xử lý đã định |
|---|---|---|
| SVG nhiều path không làm chậm danh sách dài | Cuộn bị giật ở bộ Emoji (mỗi icon tới 7 path) | Memo theo `(set, id, size, color)`. Nếu vẫn giật, chuyển bộ Emoji sang ảnh PNG sinh sẵn ở 2x và 3x |
| Màu trong bảng trùng với màu đã duyệt | Khác màu so với canvas | Lấy lại từ board `DSCategories`, vì canvas là nguồn gốc |

## Ghi chú giấy phép

Phosphor Icons và Fluent Emoji dùng giấy phép MIT, nên phải giữ thông báo bản quyền khi phân phối. Phase này ghi thông báo vào đầu `category-glyphs.ts`. Việc có thêm trang ghi công trong app hay không là câu hỏi 5 trong [plan.md](./plan.md).

## Path của icon phin

Vẽ trên lưới 256 của Phosphor theo kiểu fill, với `fill-rule="evenodd"`, tô theo màu truyền vào:

```
M120 20h16a8 8 0 0 1 8 8v4h22a10 10 0 0 1 10 10v2a10 10 0 0 1-10 10H90a10 10 0 0 1-10-10v-2a10 10 0 0 1 10-10h22v-4a8 8 0 0 1 8-8ZM90 66h76l-5 34h45a10 10 0 0 1 0 20H50a10 10 0 0 1 0-20h45ZM58 134h140a10 10 0 0 1 9.9 11.5l-11.1 72.8A20 20 0 0 1 177 235H79a20 20 0 0 1-19.8-16.7L48.1 145.5A10 10 0 0 1 58 134ZM68.4 152l3.7 26h111.8l3.7-26Z
```
