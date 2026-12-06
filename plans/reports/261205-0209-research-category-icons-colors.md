# Nghiên cứu: bộ icon và màu danh mục cho Spend

Thực hiện ngày 05/12/2026. Phạm vi là chỉ đổi icon và 10 màu danh mục. Bố cục, kích thước, chữ và luồng app giữ nguyên.

Bản vẽ so sánh nằm ở trang **Đề xuất icon và màu** trên canvas: <https://claude.ai/artifact/D3umXJaH4viCFyf1nNNehb#page-proposal>

## Kết luận

Nên chọn phương án A, gồm ba thay đổi:

1. **Một bộ icon cho cả iOS và Android: Phosphor (giấy phép MIT).**
   - Danh mục dùng nét Fill, màu trắng, đặt trên chip màu đặc.
   - Nút giao diện dùng nét Bold.
   - Thêm một icon phin cà phê vẽ riêng theo lưới 256 của Phosphor.
2. **Bảng màu mới "Chất liệu Việt".** Mỗi danh mục có một màu gợi từ một chất liệu quen thuộc, kèm bộ màu sáng và bộ màu tối riêng.
3. **Chip màu đặc thay cho nền pha 13%.** Chip vẫn tròn 38 px trong danh sách và 52 px ở ô chọn, chỉ đổi cách tô màu.

Phương án B (Phosphor Duotone trên nền nhạt) là lựa chọn dự phòng nếu muốn giữ cảm giác nhẹ như hiện tại. Phương án C (emoji) không nên chọn: màu của emoji không theo bảng màu của app.

## Vấn đề của bộ hiện tại

Bảng màu hiện tại đã được kiểm tra bằng bộ kiểm tra màu của skill dataviz (OKLCH, mô phỏng mù màu theo Machado 2009) trên nền trắng. Có bốn vấn đề:

- **Sức khỏe (`#FF453A`) và Mua sắm (`#FF375F`) gần như cùng một màu đỏ.** Hai màu chỉ cách nhau ΔE 5, trong khi mắt thường cần khoảng 15 mới phân biệt dễ.
- **Cà phê (`#AC8E68`) gần như xám.** Độ đậm màu chỉ 0,064, dưới mức tối thiểu 0,10.
- **Ba màu quá nhạt trên nền trắng.** Học tập (`#64D2FF`) đạt 1,7:1, Nhà cửa (`#30D158`) 2,0:1 và Ăn uống (`#FF9F0A`) 2,1:1. Mức tối thiểu cho thành phần đồ hoạ là 3:1.
- **Nền chip pha 13% màu làm danh sách nhợt.** Màu chỉ hiện ở icon nhỏ và thanh mảnh.

Ngoài ra, iOS dùng SF Symbols còn Android dùng Material Symbols, nên hai bản trông khác nhau.

## Bảng màu "Chất liệu Việt"

| Danh mục | Tên màu | Bản sáng | Bản tối | Icon trên chip |
|---|---|---|---|---|
| Ăn uống | Đỏ son (sơn mài) | `#C54730` | `#DF5C53` | trắng |
| Cà phê | Nâu cà phê | `#7B4104` | `#925A20` | trắng |
| Di chuyển | Lam men gốm | `#397DE0` | `#5394FA` | trắng |
| Mua sắm | Hồng sen | `#D962A2` | `#AC3D86` | trắng |
| Nhà cửa | Xanh lá chuối | `#237B02` | `#558E00` | trắng |
| Hóa đơn | Chàm | `#3A43AB` | `#5864AB` | trắng |
| Sức khỏe | Xanh ngọc | `#06958E` | `#04A2A1` | trắng |
| Giải trí | Vàng nghệ | `#E8A847` | `#CA9400` | nâu đậm `#2B1D00` |
| Học tập | Tím hoa sim | `#885892` | `#C07AD0` | trắng |
| Khác | Xám tro | `#857F79` | `#8E8881` | trắng |

Kết quả kiểm tra chín màu có sắc (không tính màu xám của mục Khác), xét mọi cặp màu:

| Tiêu chí | Bản sáng (nền `#FFFFFF`) | Bản tối (nền `#1C1C1E`) |
|---|---|---|
| Độ sáng và độ đậm màu | Đạt | Đạt |
| Mắt thường | Cặp gần nhất cách ΔE 15,3: đạt | Cặp gần nhất cách ΔE 15,8: đạt |
| Mù màu đỏ–lục | Cặp gần nhất ΔE 6,5 (Sức khỏe và Mua sắm) | Cặp gần nhất ΔE 6,3 (Nhà cửa và Cà phê) |
| Tương phản với nền | ≥ 3:1, trừ Vàng nghệ 2,1:1 | ≥ 3:1 cho cả chín màu |

- Mức mù màu của cả hai bản nằm ở mức sàn (6 đến 8). Mức này chấp nhận được vì chip luôn có icon và tên đi kèm.
- Thanh Vàng nghệ trên nền trắng chỉ đạt 2,1:1. Chấp nhận được vì thanh luôn đứng cạnh tên danh mục.
- Icon trắng trên chip đạt ít nhất 3:1 ở cả hai bản. Riêng chip Vàng nghệ dùng icon nâu đậm, đạt 7,9:1 (sáng) và 6,1:1 (tối).

Không chọn chín màu bằng mắt. Các màu được tìm tự động trong từng nhóm sắc màu đã định trước, rồi đối chiếu với bộ kiểm tra. Bản tối buộc giữ sắc màu gần bản sáng (lệch không quá 8°) để mỗi danh mục vẫn nhận ra được khi đổi chế độ.

## Bộ icon Phosphor

| Danh mục | Icon (Fill) | Ghi chú |
|---|---|---|
| Ăn uống | `bowl-steam` | Bát nóng bốc hơi, gợi bát phở |
| Cà phê | phin vẽ riêng | Có thể thay bằng `coffee` nếu muốn an toàn |
| Di chuyển | `moped` | Xe máy kiểu tay ga |
| Mua sắm | `tote-simple` | Rõ hơn `shopping-bag-open`, vốn trông như khay thư ở cỡ nhỏ |
| Nhà cửa | `house-line` | |
| Hóa đơn | `file-text` | `receipt` trông như bong bóng chat ở 22 px |
| Sức khỏe | `heartbeat` | |
| Giải trí | `popcorn` | |
| Học tập | `graduation-cap` | |
| Khác | `dots-three-outline` | |

| Nút giao diện | Hiện tại (iOS) | Phosphor |
|---|---|---|
| Tháng trước, tháng sau | `chevron.left/right` | `caret-left-bold`, `caret-right-bold` |
| Tài khoản | `person.fill` | `user-fill` |
| Thêm khoản chi | `plus` | `plus-bold` |
| Xoá khoản chi | `trash`, `trash.fill` | `trash-bold`, `trash-fill` |
| Xoá số cuối | `delete.left` | `backspace-bold` |
| Sao lưu | `icloud.fill` | `cloud-fill` |

Kích thước icon: 22 px trong chip 38, 26 px trong ô chọn 52, khoảng 19 px trong nút tròn 36. Logo Apple trên nút đăng nhập giữ nguyên theo quy định của Apple.

## Các phương án đã so sánh

Mười danh mục được dựng bằng chín bộ icon và đặt cạnh nhau trên chip thật của app. Ba hướng tốt nhất được vẽ trên tab Danh mục ở canvas.

| Bộ icon | Giấy phép | Nhận xét | Kết luận |
|---|---|---|---|
| Phosphor Fill (A) | MIT | Nét dày, đọc rõ ở 22 px, có `bowl-steam` và `moped`, có 6 độ đậm để dùng chung cho cả app | Chọn |
| Phosphor Duotone (B) | MIT | Thanh lịch, nhưng nét mảnh hơi yếu ở 22 px và vẫn là kiểu vòng nhạt cùng icon cùng màu | Dự phòng |
| Fluent Emoji Flat (C) | MIT | Vui mắt, nhưng màu emoji không theo bảng màu; mũ tốt nghiệp gần như mất trên nền tối | Không chọn |
| Solar Bold Duotone | CC BY 4.0 | Đẹp ở cỡ lớn nhưng thành khối mờ ở 22 px; bắt buộc ghi công | Không chọn |
| MingCute Fill | Apache 2.0 | Dễ thương, nhưng một số icon (Học tập, Giải trí) khó đoán | Không chọn |
| Streamline Plump | CC BY 4.0 | Rất mập, lệch tông với giao diện iOS mảnh; bắt buộc ghi công | Không chọn |
| Hugeicons (bản miễn phí) | MIT | Bản miễn phí chỉ có nét viền mảnh | Không chọn |
| Lucide | ISC | Mặc định của shadcn/ui và nhiều công cụ dựng giao diện, nên dễ trông giống hàng loạt app khác | Không chọn |

Về chuyện "mùi AI", các dấu hiệu hay được nhắc đến là gradient tím xanh, emoji thay cho icon và bố cục mặc định. Danh sách này là ý kiến của người làm nghề, không phải nghiên cứu có kiểm chứng; riêng Lucide hay shadcn/ui chỉ là dấu hiệu yếu. Vì vậy đề xuất này tránh cả ba dấu hiệu trên:

- Không dùng màu mặc định của Apple hay Tailwind; bảng màu có tên và câu chuyện riêng.
- Không dùng gradient.
- Không dùng emoji làm icon.
- Có icon mang chất Việt: phin, bát phở, xe máy.

## Cách áp dụng vào code (khi anh duyệt)

1. Cài `react-native-svg` bằng `npx expo install react-native-svg`, rồi đối chiếu trang docs SDK 58 trước khi viết code. Đây là thư viện có mã native, nên nếu app chạy bằng development build thì phải build lại.
2. Tạo một module icon nhỏ trong dự án:
   - chứa đường vẽ SVG của khoảng 17 icon Phosphor cần dùng (lấy từ `@phosphor-icons/core`, MIT) và icon phin;
   - có một component `Icon` nhận `name`, `size`, `color`.

   Không nên phụ thuộc vào `phosphor-react-native`: đó là bản port của cộng đồng, không có hướng dẫn cho Expo, và kéo theo cả bộ icon.
3. Trong `src/lib/categories.ts`, thay `color` bằng hai màu sáng/tối và thay cặp `ios`/`android` bằng một tên icon.
4. Đổi chip ở `src/components/ExpenseRow.tsx` và `src/app/index.tsx` từ `${color}22` sang màu đặc với icon trắng; riêng Giải trí dùng icon `#2B1D00`. Thanh tỉ lệ và ô đang chọn ở `src/app/expense.tsx` lấy màu theo chế độ sáng/tối.
5. Thay các icon giao diện trong `src/app/index.tsx`, `src/app/expense.tsx`, `src/app/pro.tsx`, `src/components/ExpenseRow.tsx` và `src/components/Keypad.tsx`. Nút đăng nhập Apple trong `src/app/account.tsx` giữ nguyên.
6. Chạy `npx expo lint` và `npx tsc --noEmit`, rồi xem trên iOS và Android ở cả chế độ sáng và tối.

## Nguồn

- Phosphor core, giấy phép MIT: <https://github.com/phosphor-icons/core>
- `phosphor-react-native`, bản port của cộng đồng, cần `react-native-svg`: <https://www.npmjs.com/package/phosphor-react-native>
- Fluent Emoji, giấy phép MIT: <https://github.com/microsoft/fluentui-emoji>
- Solar, giấy phép CC BY 4.0: <https://www.figma.com/community/file/1166831539721848736>
- MingCute, giấy phép Apache 2.0: <https://github.com/Richard9394/MingCute>
- Streamline Plump, giấy phép CC BY 4.0: <https://github.com/webalys-hq/streamline-vectors>
- Hugeicons trên Iconify: <https://icon-sets.iconify.design/icon-sets/hugeicons/>
- Lucide: <https://github.com/lucide-icons/lucide>
- Dữ liệu icon dùng để so sánh (Iconify JSON): <https://github.com/iconify/icon-sets>
- Bảy dấu hiệu giao diện do AI tạo: <https://pages.thefountaininstitute.com/posts/7-tells-that-a-ui-is-ai-generated>
- WCAG 2.2, mục 1.4.11 về tương phản thành phần đồ hoạ: <https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html>
- Mô phỏng mù màu Machado 2009: <https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html>
- Không gian màu OKLab và OKLCH: <https://bottosson.github.io/posts/oklab/>

## Câu hỏi còn mở

- Anh chọn A (chip màu đặc) hay B (nền nhạt, gần hiện tại hơn)?
- Có giữ icon phin vẽ riêng không? Ở cỡ 22 px, phin khó nhận ra hơn cái cốc có sẵn của Phosphor. Nếu giữ, nên nhờ designer tinh chỉnh lại.
- Có áp dụng bộ icon mới cho cả Android, tức bỏ Material Symbols, không?
- Tên màu ("Đỏ son", "Chàm"…) chỉ để đặt tên trong code và design, hay anh muốn hiện ra đâu đó trong app?
