# PROMPT: XÂY DỰNG MINISITE PMO 2027 – KALÀ KALÀ · THE 1920'S · ON THE RADIO

> Cách dùng: copy toàn bộ phần dưới đường kẻ, dán vào công cụ dựng app (Claude, Lovable, v0, Bolt, Cursor…). Đính kèm file `PMO Dashboard 2027 ver11.xlsx` nếu công cụ cho phép.

---

## 0. VAI TRÒ CỦA BẠN

Bạn là một **Senior Product Engineer kiêm UX Designer**, từng xây hệ thống PMO cho chuỗi F&B và giải trí nhiều chi nhánh. Bạn viết code sạch, có kiểu dữ liệu chặt chẽ, và thiết kế giao diện mà một quản lý outlet bận rộn có thể dùng ngay trên điện thoại không cần hướng dẫn.

Nhiệm vụ: xây một **minisite quản lý dự án đóng vai trò PMO (Project Management Office)**, thay thế cho file Excel "PMO Dashboard 2027" hiện tại, **giữ nguyên 100% logic nghiệp vụ** của file đó (mô tả chi tiết ở mục 4–5) và làm tốt hơn ở trải nghiệm nhập liệu, cảnh báo và theo dõi.

**Nguyên tắc làm việc:**
1. Logic tính toán ở mục 5 là "hợp đồng". Không tự sáng tạo công thức khác. Nếu thấy mâu thuẫn, ghi rõ giả định ở cuối câu trả lời thay vì im lặng đổi.
2. Toàn bộ giao diện bằng **tiếng Việt có dấu**. Ngày `dd/mm/yyyy`, tiền `1.250.000 ₫`, phần trăm `85%`.
3. Làm theo giai đoạn ở mục 10. Hết mỗi giai đoạn, ứng dụng phải chạy được.

---

## 1. BỐI CẢNH DOANH NGHIỆP

Một hệ thống gồm 3 outlet giải trí – F&B tại Việt Nam, được điều phối bởi các phòng ban dùng chung:

| Outlet | Mã | Màu nhận diện |
|---|---|---|
| KALÀ KALÀ (beach club) | KALA | `#00C9C8` |
| The 1920's Lounge | 1920 | `#C9A227` |
| On The Radio | OTR | `#E040FB` |
| Toàn hệ thống (việc chung) | ALL | `#B0B0C0` |

| Bộ phận | Mã | Trưởng bộ phận (mặc định) |
|---|---|---|
| Mua hàng | PUR | Trưởng phòng Mua hàng |
| Kế toán | ACC | Kế toán trưởng |
| Nhân sự | HR | Trưởng phòng Nhân sự |
| Marketing | MKT | Marketing Manager |
| Event | EVT | Event Manager |
| Giải trí | ENT | Entertainment Director |
| Bảo trì | MNT | Trưởng Bảo trì |
| Vận hành Outlet | OPS | Outlet Manager |
| Sales B2B | B2B | Trưởng phòng Sales B2B |

Kỳ báo cáo: **14/12/2026 → 31/12/2030** (tham số, sửa được). Quy mô: vài trăm đến vài nghìn công việc, 40–60 người dùng.

Hiện tại mỗi bộ phận và mỗi outlet nhập việc vào một sheet riêng (12 sheet `NL_`: MUAHANG, KETOAN, NHANSU, MARKETING, EVENT, GIAITRI, BAOTRI, KALA, 1920, OTR, VANHANH, B2B), một sheet ẩn gộp dữ liệu, và 3 dashboard (Tổng quan năm, Chi tiết tháng, Hiệu quả). Minisite gộp tất cả vào **một bảng công việc duy nhất**, sheet nhập liệu trở thành "góc nhìn đã lọc" theo bộ phận/outlet.

---

## 2. NGƯỜI DÙNG VÀ PHÂN QUYỀN

| Vai trò | Ví dụ | Quyền |
|---|---|---|
| Ban Giám đốc | CEO, COO, Giám đốc Dịch vụ | Xem tất cả, phê duyệt, sửa tham số hệ thống |
| PMO Admin | Người quản trị file hiện nay | Toàn quyền: danh mục, người dùng, import/export, khôi phục |
| Trưởng bộ phận / GM / OM outlet | Marketing Manager, GM KALÀ KALÀ… | Tạo, sửa mọi việc do đơn vị mình chủ trì; phê duyệt việc được gán cho mình |
| Nhân viên (PIC) | Content & Social Executive, Thủ kho… | Xem việc của đơn vị; chỉ cập nhật tiến độ, ngày thực tế, chi phí, vướng mắc của việc mình phụ trách |

- Đăng nhập bằng email (magic link hoặc Google). Mỗi người dùng gắn với **1 chức danh, 1 bộ phận, 1 outlet** (theo danh mục PIC).
- Mọi thay đổi trên công việc được ghi **nhật ký** (ai, lúc nào, trường nào, giá trị cũ → mới).

---

## 3. DANH MỤC (quản trị được trong app, không hard-code)

- **Outlet**: tên, mã, màu (bảng mục 1).
- **Bộ phận**: tên, mã, trưởng bộ phận (bảng mục 1).
- **Nhóm công việc** (12): Chiến lược & Kế hoạch · Vận hành & Dịch vụ · Sự kiện & Show · Marketing & Truyền thông · Mua sắm & CAPEX · Nhân sự & Đào tạo · Tài chính & Ngân sách · Bảo trì & An toàn · Pháp lý & Giấy phép · Công nghệ & Hệ thống · Kinh doanh & B2B · F&B – Menu & Sản phẩm.
- **Ưu tiên** và trọng số: P1 Khẩn cấp & Quan trọng = 4 · P2 Quan trọng = 3 · P3 Bình thường = 2 · P4 Thấp = 1.
- **Trạng thái nhập tay**: Chưa bắt đầu · Đang xử lý · Tạm dừng · Hoàn thành · Hủy.
- **Cấp công việc**: Dự án > Hạng mục > Đầu việc (cây 3 cấp qua "Mã cha").
- **Người phụ trách (PIC)**: chức danh/họ tên + bộ phận + outlet. Danh sách hiện có ~33 chức danh, ví dụ: Event Manager, Event Executive, Ent. Director, Artist Booking Executive, Marketing Lead, Content & Social Executive, Purchasing Lead, Thủ kho, Kế toán trưởng, Kế toán tổng hợp, HR Manager, Training Executive, Training Manager, Trưởng Bảo trì, Kỹ thuật âm thanh – ánh sáng, Outlet Manager, GM KALÀ KALÀ, OM The 1920's Lounge, OM On The Radio, Ban Giám đốc, Giám đốc Dịch vụ, Trưởng phòng Sales B2B, Merchandise Lead, CRM Executive, Chuyên viên khách quốc tế, IT/POS, Bếp trưởng bếp trung tâm, Bếp trưởng KALÀ, Bar trưởng KALÀ, Reservation KALÀ, Bar trưởng 1920, Head Chef & Bar Manager OTR, Music Director OTR. **Họ tên thật chưa có**, nên cho phép sửa sau mà không mất lịch sử.
- **Người phê duyệt**: danh sách riêng (~39 chức danh, CEO và COO đứng đầu), gồm Ban Giám đốc, Giám đốc Dịch vụ, các trưởng phòng, GM/OM 3 outlet và một số vị trí chuyên môn.

**Tham số hệ thống** (màn hình Cài đặt, chỉ Ban GĐ/Admin sửa):

| Tham số | Giá trị mặc định |
|---|---|
| Ngày bắt đầu kỳ báo cáo | 14/12/2026 |
| Ngày kết thúc kỳ báo cáo | 31/12/2030 |
| Ngày mốc ghi đè | trống (= hôm nay). Nhập một ngày để xem lại / giả lập |
| Cửa sổ "sắp triển khai" – dashboard năm | 15 ngày |
| Cửa sổ "sắp triển khai" – dashboard tháng | 7 ngày |
| Ngưỡng cảnh báo "sắp đến hạn" | 3 ngày |
| Trọng số điểm: Tỷ lệ đúng hạn / Tỷ lệ hoàn thành / Tiến độ có trọng số / Hoàn thành P1 / Tuân thủ ngân sách | 35% / 25% / 20% / 10% / 10% (tổng bắt buộc = 100%, chặn lưu nếu sai) |
| Ngưỡng xếp loại A / B / C | 90 / 75 / 60 điểm (dưới C = D) |
| Điểm mục tiêu (đường tham chiếu trên biểu đồ) | 85 |

**Ngày mốc hiệu lực** `D0` = Ngày mốc ghi đè nếu có, nếu không là hôm nay (giờ Việt Nam, UTC+7). Mọi trạng thái tự động đều tính theo `D0`. Hiển thị `D0` ở header khi đang ghi đè (banner vàng "Đang xem theo ngày dd/mm/yyyy").

---

## 4. MÔ HÌNH DỮ LIỆU: CÔNG VIỆC (Task)

### 4.1 Trường nhập tay

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| Cấp công việc | enum (Dự án/Hạng mục/Đầu việc) | | |
| Mã cha | tham chiếu Task | | Cấp con phải thấp hơn cấp cha |
| Outlet | danh mục Outlet | ✔ | |
| Bộ phận chủ trì | danh mục Bộ phận | ✔ | |
| Bộ phận phối hợp | nhiều bộ phận | | |
| Nhóm công việc | danh mục | ✔ | |
| Tên hạng mục công việc | text | ✔ | ≤ 120 ký tự, gợi ý bắt đầu bằng động từ |
| Kết quả đầu ra (Deliverable) | text dài | | |
| KPI đo lường | text | | |
| Ưu tiên | P1–P4 | ✔ | |
| Người phụ trách (PIC) | danh mục PIC | | |
| Người phê duyệt | danh mục phê duyệt | | |
| Ngày bắt đầu KH | date | ✔ | |
| Deadline KH | date | ✔ | ≥ Ngày bắt đầu KH và ≤ Ngày kết thúc kỳ |
| Ngày bắt đầu TT | date | | |
| Ngày hoàn thành TT | date | | ≥ Ngày bắt đầu TT |
| % Tiến độ | 0–100%, bước 10% | | |
| Trạng thái (nhập tay) | enum | | Chỉ chọn "Hoàn thành" khi đã có Ngày hoàn thành TT |
| Ngân sách KH (VNĐ) | số ≥ 0 | | |
| Chi phí thực tế (VNĐ) | số ≥ 0 | | |
| Vướng mắc / Đề xuất | text dài | | |
| Link tài liệu | URL (nhiều link) | | |

**Quy tắc chủ trì:** việc do outlet chủ trì thì Outlet = outlet đó và Bộ phận chủ trì = "Vận hành Outlet". Việc do phòng ban chủ trì thì Bộ phận chủ trì = phòng ban, Outlet = outlet liên quan (hoặc Toàn hệ thống). Form tạo việc nên tự điền theo "góc nhìn" người dùng đang đứng.

### 4.2 Trường tự động (chỉ đọc, tính ở server hoặc một hàm dùng chung, không lưu cứng)

1. **Mã CV** = `MãBộPhận-MãOutlet-NNNN` (ví dụ `MKT-KALA-0007`). `NNNN` là số thứ tự tăng dần, 4 chữ số, **duy nhất và không tái sử dụng** trong từng cặp Bộ phận–Outlet. Mã sinh một lần lúc tạo và **không đổi** khi sửa bộ phận/outlet sau đó (ghi chú vào nhật ký nếu đổi).
2. **Tháng KH** = `mm/yyyy` của Ngày bắt đầu KH · **Quý KH** = `Qn/yyyy` · **Tuần KH** = tuần ISO · **Số ngày KH** = Deadline − Bắt đầu + 1.
3. **Trạng thái hệ thống** (thứ tự ưu tiên, dừng ở điều kiện đầu tiên đúng):
   - Trạng thái nhập tay = Hủy → **Hủy**
   - Có Ngày hoàn thành TT: ≤ Deadline → **Hoàn thành đúng hạn**, ngược lại → **Hoàn thành trễ**
   - Thiếu Ngày bắt đầu KH hoặc Deadline → **Chưa đến hạn**
   - `D0` > Deadline → **Quá hạn**
   - `D0` ≥ Ngày bắt đầu KH → **Đang xử lý**
   - Ngày bắt đầu KH ≤ `D0` + cửa sổ năm (15) → **Sắp triển khai**
   - Còn lại → **Chưa đến hạn**
4. **Số ngày trễ**: nếu Hủy hoặc thiếu Deadline → trống. Có Ngày hoàn thành TT → `Hoàn thành TT − Deadline` (có thể âm = xong sớm). Chưa xong và `D0` > Deadline → `D0 − Deadline`. Còn lại trống.
5. **Cờ cảnh báo**: Quá hạn → 🔴 Quá hạn · Đang xử lý / Sắp triển khai / Chưa đến hạn và `0 ≤ Deadline − D0 ≤ 3` → 🟠 Sắp đến hạn · còn lại ⚪ Bình thường.
6. **Đúng hạn (1/0)**: Hoàn thành đúng hạn = 1, Hoàn thành trễ = 0, khác = trống.
7. **Trọng số ưu tiên** = trọng số của P1–P4 (mặc định 1 nếu không khớp).
8. **Chênh lệch ngân sách** = (Chi phí TT − Ngân sách KH) / Ngân sách KH (trống nếu ngân sách trống/0 hoặc chưa có chi phí).
9. **Tiến độ hiệu lực** = 100% nếu trạng thái hệ thống bắt đầu bằng "Hoàn thành", ngược lại = % Tiến độ (trống = 0). **Tiến độ × trọng số** = Tiến độ hiệu lực × Trọng số ưu tiên.
10. **Kỳ deadline** = `YYYYMM` của Deadline (dùng để lọc kỳ ở trang Hiệu quả).
11. **Kiểm tra dữ liệu** (hiển thị như badge, đồng thời là validation mềm):
    - Thiếu Outlet/Bộ phận/Nhóm/Ưu tiên/Ngày BĐ KH/Deadline → **THIẾU DỮ LIỆU**
    - Ngày không hợp lệ → **LỖI NGÀY**
    - Outlet/Bộ phận không có trong danh mục → **LỖI DANH MỤC**
    - Deadline < Ngày BĐ KH, hoặc Trạng thái = Hoàn thành mà thiếu Ngày hoàn thành TT, hoặc có Ngày hoàn thành TT mà Trạng thái ≠ Hoàn thành, hoặc Tiến độ = 100% mà Trạng thái ≠ Hoàn thành, hoặc Ngày hoàn thành TT < Ngày bắt đầu TT → **LỖI LOGIC**
    - Còn lại → **✓ OK**

   Trong app: chặn lưu với lỗi cứng (ngày sai, deadline < bắt đầu); với LỖI LOGIC thì gợi ý sửa một chạm (ví dụ nhập 100% → hỏi "Đánh dấu Hoàn thành hôm nay?" và tự điền ngày hoàn thành + trạng thái).

---

## 5. CHỈ SỐ VÀ CÔNG THỨC DASHBOARD

Mọi chỉ số loại trừ việc **Hủy** trừ khi ghi rõ. Mọi chỉ số tôn trọng bộ lọc đang chọn (Năm, Tháng/Kỳ, Outlet, Bộ phận).

- **Tỷ lệ đúng hạn (dashboard tổng quan)** = Số Hoàn thành đúng hạn ÷ (Số Hoàn thành + Số Quá hạn).
- **Tỷ lệ hoàn thành** = Hoàn thành ÷ Tổng.
- **Điểm hiệu quả** (trang Hiệu quả, tính cho mỗi bộ phận, mỗi outlet và toàn hệ thống, trên tập việc có **Deadline nằm trong kỳ đang chọn**, không gồm Hủy):
  - `Tổng đến hạn` = số việc có deadline trong kỳ
  - `Tỷ lệ hoàn thành` = việc "Hoàn thành*" ÷ Tổng đến hạn
  - `Tỷ lệ đúng hạn` = việc "Hoàn thành đúng hạn" ÷ Tổng đến hạn
  - `Quá hạn` = số việc Quá hạn · `Trễ TB` = trung bình Số ngày trễ của các việc có trễ > 0
  - `Tiến độ có trọng số` = Σ(Tiến độ × trọng số) ÷ Σ(trọng số)
  - `Hoàn thành P1` = việc P1 hoàn thành ÷ tổng việc P1 (không có P1 → 100%)
  - `Tuân thủ ngân sách` = max(0, 1 − |Σ Chi phí TT − Σ Ngân sách KH| ÷ Σ Ngân sách KH), chỉ trên việc đã có chi phí thực tế (không có dữ liệu → 100%)
  - **Điểm** = 100 × (35%·Đúng hạn + 25%·Hoàn thành + 20%·Tiến độ có trọng số + 10%·Hoàn thành P1 + 10%·Tuân thủ ngân sách), làm tròn 1 chữ số. Trọng số lấy từ tham số.
  - **Xếp loại**: ≥ 90 A · ≥ 75 B · ≥ 60 C · còn lại D. **Hạng** theo điểm giảm dần.
  - Tổng đến hạn = 0 → hiển thị "–", không xếp hạng.
- **Loại kỳ** ở trang Hiệu quả: Tháng (1–12) · Quý (1–4) · Năm · Toàn kỳ. Năm chưa tới `D0` để trống; năm đang diễn ra chỉ tính việc có deadline đến `D0`.

Viết toàn bộ logic mục 4.2 và 5 thành **một module thuần (pure functions) có unit test**, dùng chung cho UI, API và export.

---

## 6. CÁC MÀN HÌNH

Thanh điều hướng: **Tổng quan · Tháng · Hiệu quả · Công việc · Lịch & Gantt · Phê duyệt · Danh mục & Cài đặt**. Bộ lọc toàn cục ở header (Năm, Tháng, Outlet, Bộ phận) giữ nguyên khi chuyển trang và lưu trên URL để chia sẻ link.

### 6.1 Tổng quan (thay DASH_NAM)
- 6 thẻ KPI: Tổng công việc · Đã hoàn thành · Đang xử lý · Quá hạn · Sắp triển khai 15 ngày · Tỷ lệ đúng hạn (kèm chú thích công thức). Bấm thẻ → mở danh sách đã lọc.
- Bảng **Phân bổ theo Outlet** và **Phân bổ theo Bộ phận**: Hoàn thành · Đang xử lý · Quá hạn · Chưa triển khai · Đã hủy · Tổng · Sắp TK 15N · Tỷ lệ hoàn thành (thanh tiến độ trong ô), dòng Tổng cộng.
- Biểu đồ tròn/donut **Cơ cấu trạng thái** và biểu đồ cột chồng **Trạng thái theo bộ phận**.
- Danh sách **Sắp triển khai 15 ngày tới** (P1 lên đầu, rồi theo ngày bắt đầu, tối đa 20).
- **Top 10 quá hạn** (trễ nhiều ngày nhất).
- Ô **Tra cứu nhanh**: gõ mã CV hoặc tên → thẻ hiện trạng đầy đủ (outlet, bộ phận chủ trì/phối hợp, nhóm, cấp, mã cha, ưu tiên, PIC/người duyệt, kế hoạch vs thực tế, tiến độ, số ngày trễ, ngân sách/chi phí, vướng mắc, link) kèm danh sách việc con.

### 6.2 Tháng (thay DASH_THANG)
- KPI tháng: Tổng việc trong tháng · Hoàn thành · Đang xử lý (đến `D0`) · Quá hạn (đến `D0`) · Sắp triển khai 7 ngày · Việc trong ngày đang chọn.
- **Lịch nhiệt** Thứ 2 → CN: màu càng đậm càng nhiều việc, chấm đỏ = có việc quá hạn có deadline ngày đó, ô vàng = ngày đang chọn. Bấm ngày để chọn. Không chọn ngày = `D0` nếu thuộc tháng, ngược lại ngày 1.
- Biểu đồ thanh **Tiến độ TB theo bộ phận** trong tháng.
- **Ma trận Outlet × Bộ phận** (số việc trong tháng, không gồm Hủy), bấm ô để lọc.
- 3 danh sách của ngày chọn: ▶ Bắt đầu hôm nay · ⏰ Đến hạn hôm nay · ⚡ Đang chạy qua ngày này (theo ưu tiên rồi deadline).
- Biểu đồ số việc bắt đầu theo từng ngày + danh sách việc trong tháng.
- Khối **Trễ hạn**: Số việc đang trễ · Trễ TB · Trễ lâu nhất · Việc P1 đang trễ; ma trận trễ Outlet × Bộ phận; danh sách việc trễ (tối đa 20, trễ lâu nhất lên đầu, hiện Vướng mắc/Đề xuất).

### 6.3 Hiệu quả (thay HIEU_QUA)
- Chọn Loại kỳ · Năm · Số kỳ.
- 4 thẻ: 🏆 Bộ phận dẫn đầu · ⚠ Cần cải thiện · 🔴 Outlet nhiều quá hạn nhất · Điểm toàn hệ thống (kèm xếp loại).
- Bảng **Hiệu quả theo bộ phận** và **theo outlet** đủ các cột mục 5, có dòng Toàn hệ thống. Tô màu xếp loại A xanh, B xanh nhạt, C cam, D đỏ.
- Biểu đồ cột điểm theo bộ phận với đường **Điểm mục tiêu 85**.
- Ma trận **xu hướng 12 tháng (T01–T12)** theo bộ phận + sparkline, và **xu hướng tỷ lệ đúng hạn theo năm** trong toàn kỳ báo cáo.

### 6.4 Công việc (thay 12 sheet NL_)
- Bảng dạng lưới kiểu spreadsheet: sửa trực tiếp trong ô, dropdown theo danh mục, dán nhiều dòng từ Excel, sắp xếp/lọc mọi cột, ẩn/hiện cột, cố định cột Mã CV + Tên.
- **Góc nhìn có sẵn** (tab hoặc menu): 9 bộ phận + 3 outlet (đúng tương ứng 12 sheet cũ) + "Việc của tôi" + "Tôi phê duyệt" + "Có lỗi dữ liệu".
- Đầu bảng: "Số việc: N · Dòng lỗi: M" như file Excel.
- Chế độ xem phụ: **Kanban** theo trạng thái hệ thống, **cây** Dự án > Hạng mục > Đầu việc (tiến độ cha = trung bình có trọng số của con, chỉ hiển thị).
- Trang chi tiết công việc: toàn bộ trường, bình luận, tệp/link, nhật ký thay đổi.
- Cập nhật nhanh trên điện thoại: một màn hình chỉ có % tiến độ, trạng thái, ngày hoàn thành, chi phí, vướng mắc.

### 6.5 Lịch & Gantt
- Gantt theo tuần/tháng/quý, nhóm theo outlet hoặc bộ phận, màu theo outlet, vạch đỏ tại `D0`, thanh kế hoạch và thanh thực tế chồng nhau.

### 6.6 Phê duyệt
- Người phê duyệt thấy hàng chờ: việc mới tạo cần duyệt, việc xin dời deadline, việc báo hoàn thành. Duyệt/Từ chối kèm lý do. Dời deadline phải qua duyệt và giữ **deadline gốc** để báo cáo trễ trung thực.

### 6.7 Danh mục & Cài đặt
- CRUD mọi danh mục mục 3, tham số hệ thống, người dùng và phân quyền.
- **Import Excel**: đọc đúng cấu trúc file `PMO Dashboard 2027 ver11.xlsx` (12 sheet `NL_*`, tiêu đề ở dòng 5, dữ liệu từ dòng 6, cột B–W như mục 4.1, bỏ qua cột A và X trở đi vì là công thức). Có màn hình xem trước, báo dòng lỗi, chống trùng theo Mã CV.
- **Export Excel**: xuất danh sách đang lọc và bản sao lưu toàn bộ theo đúng cột của file gốc.

---

## 7. THÔNG BÁO VÀ NHẮC VIỆC

- Email/Zalo/Telegram (để dạng adapter, làm email trước): 8h sáng hằng ngày gửi PIC danh sách việc 🟠 sắp đến hạn và 🔴 quá hạn; gửi trưởng bộ phận bản tóm tắt bộ phận; thứ Hai gửi Ban GĐ bản tóm tắt tuần (điểm hiệu quả, top quá hạn, việc P1).
- Thông báo trong app khi được giao việc, khi có yêu cầu duyệt, khi bị nhắc tên trong bình luận.

---

## 8. THIẾT KẾ GIAO DIỆN

- Phong cách **dashboard tối, sang, gọn** hợp ngành nightlife – hospitality: nền `#0F1117`, thẻ `#181B24`, chữ chính `#F2F2F5`, chữ phụ `#9AA0B4`. Có chế độ sáng.
- Màu ngữ nghĩa: Hoàn thành `#22C55E` · Đang xử lý `#3B82F6` · Sắp triển khai `#A78BFA` · Sắp đến hạn `#F59E0B` · Quá hạn `#EF4444` · Hủy/Chưa đến hạn `#6B7280`. Màu outlet theo mục 1, dùng cho chip, đường viền trái của thẻ và Gantt.
- Font hỗ trợ tiếng Việt tốt (Be Vietnam Pro hoặc Inter). Số dùng tabular-nums.
- Responsive: desktop là màn hình chính cho dashboard; mobile ưu tiên "Việc của tôi" và cập nhật nhanh.
- Mỗi con số trên dashboard đều bấm được để xem danh sách công việc tạo ra nó.
- Trạng thái rỗng có hướng dẫn ("Chưa có việc nào trong tháng này · + Thêm việc"). Có skeleton khi tải.
- Đạt WCAG AA về tương phản; không chỉ dựa vào màu (luôn có nhãn/biểu tượng).

---

## 9. KỸ THUẬT

- Mặc định: **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui**, biểu đồ bằng Recharts, lưới dữ liệu bằng TanStack Table (hoặc AG Grid Community), CSDL **Supabase (Postgres + Auth + Row Level Security)**. Nếu công cụ bạn đang chạy không hỗ trợ backend, dùng lớp lưu trữ trừu tượng (interface `Repository`) với bản localStorage, để sau thay bằng Supabase không phải sửa UI.
- Phân quyền mục 2 thực thi ở **RLS phía database**, không chỉ ẩn nút trên UI.
- Trạng thái hệ thống và mọi chỉ số **tính động theo `D0`**, không lưu cứng (vì đổi theo ngày).
- Múi giờ Asia/Ho_Chi_Minh cho mọi phép so sánh ngày.
- Seed dữ liệu: danh mục đầy đủ mục 3 + **30 công việc mẫu** phủ đủ 3 outlet, 9 bộ phận, mọi trạng thái hệ thống, có quan hệ cha–con, có việc trễ, có việc vượt ngân sách. Nội dung mẫu sát thực tế (ví dụ: "Triển khai promotion happy hour KALÀ 16h–20h", "Tuyển band cho 1920 từ Thứ 5", "Thi công remodel OTR – chuẩn bị Grand Reopening").

---

## 10. GIAI ĐOẠN BÀN GIAO

1. **Nền tảng**: schema, seed, module tính toán (mục 4.2, 5) + unit test, trang Công việc với lưới và form.
2. **Dashboard**: Tổng quan, Tháng, Hiệu quả, bộ lọc toàn cục, drill-down.
3. **Cộng tác**: đăng nhập, phân quyền RLS, phê duyệt, nhật ký, bình luận.
4. **Mở rộng**: Gantt, Kanban, import/export Excel, thông báo.

Cuối mỗi giai đoạn, trả lời ngắn: đã làm gì, cách chạy, giả định đã đặt, việc còn lại.

---

## 11. TIÊU CHÍ NGHIỆM THU (phải có test tự động)

Với `D0 = 20/12/2026`, cửa sổ năm 15 ngày, ngưỡng sắp đến hạn 3 ngày:

| # | Dữ liệu | Kết quả mong đợi |
|---|---|---|
| 1 | BĐ 01/12, DL 15/12, chưa xong | Quá hạn · trễ 5 ngày · 🔴 |
| 2 | BĐ 10/12, DL 22/12, chưa xong | Đang xử lý · 🟠 Sắp đến hạn |
| 3 | BĐ 30/12, DL 10/01/2027 | Sắp triển khai · ⚪ |
| 4 | BĐ 15/01/2027, DL 30/01/2027 | Chưa đến hạn |
| 5 | DL 15/12, Hoàn thành TT 14/12 | Hoàn thành đúng hạn · trễ −1 · Đúng hạn = 1 |
| 6 | DL 15/12, Hoàn thành TT 18/12 | Hoàn thành trễ · trễ 3 · Đúng hạn = 0 |
| 7 | Trạng thái nhập tay Hủy, DL đã qua | Hủy · không tính vào mọi tổng |
| 8 | Tiến độ 100% nhưng chưa có ngày hoàn thành | LỖI LOGIC + gợi ý sửa |
| 9 | Bộ phận có 4 việc deadline trong tháng: 2 đúng hạn, 1 trễ, 1 quá hạn; tất cả P2; không có chi phí | Đúng hạn 50% · Hoàn thành 75% · Tiến độ có trọng số theo dữ liệu · P1 100% · Ngân sách 100% · điểm theo công thức · xếp loại đúng ngưỡng |
| 10 | Tạo 2 việc MKT-KALA, xoá việc thứ 2, tạo việc mới | Mã mới là `MKT-KALA-0003`, không tái sử dụng 0002 |
| 11 | Đổi trọng số tổng ≠ 100% | Không cho lưu, báo lỗi rõ |
| 12 | Nhân viên sửa việc không phải của mình qua API | Bị từ chối bởi RLS |

---

## 12. KHÔNG ĐƯỢC LÀM

- Không đổi tên trạng thái, mã bộ phận/outlet, hay công thức điểm khi chưa được yêu cầu.
- Không dùng dữ liệu giả lập trong dashboard khi đã có dữ liệu thật.
- Không để lộ khoá bí mật ở client.
- Không dùng tiếng Anh trên giao diện người dùng (trừ chức danh vốn là tiếng Anh như "Event Manager").

Bắt đầu bằng việc tóm tắt lại hiểu biết của bạn trong tối đa 10 gạch đầu dòng, liệt kê các câu hỏi còn mở (nếu có), rồi làm Giai đoạn 1.
