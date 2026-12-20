# PMO 2027 – KALÀ KALÀ · The 1920's Lounge · On The Radio

Minisite quản lý dự án kiểu PMO, thay cho file Excel "PMO Dashboard 2027 ver11". Giữ nguyên logic tính toán của file Excel.

## Màn hình
- **Tổng quan**: KPI, phân bổ theo outlet / bộ phận, cơ cấu trạng thái, sắp triển khai 15 ngày, top 10 quá hạn, tra cứu mã CV.
- **Tháng**: lịch nhiệt, việc bắt đầu / đến hạn / đang chạy trong ngày, ma trận outlet × bộ phận, khối trễ hạn.
- **Hiệu quả**: điểm theo bộ phận và outlet (35% đúng hạn, 25% hoàn thành, 20% tiến độ có trọng số, 10% P1, 10% ngân sách), xếp loại A–D, xu hướng 12 tháng và theo năm.
- **Công việc**: bảng dạng cây (Dự án > Hạng mục > Đầu việc) hoặc Kanban, 12 góc nhìn tương ứng 12 sheet NL_, form nhập có kiểm tra dữ liệu, nhật ký thay đổi.
- **Gantt**, **Phê duyệt** (việc mới, xin dời deadline), **Danh mục & Cài đặt** (tham số, danh mục, nhập/xuất Excel, kiểm thử logic).

## Cấu trúc
| File | Nội dung |
|---|---|
| `index.html` | Giao diện, CSS |
| `logic.js` | Toàn bộ công thức (trạng thái hệ thống, số ngày trễ, cờ cảnh báo, kiểm tra dữ liệu, điểm hiệu quả, mã CV) – hàm thuần |
| `app.js` | Các màn hình, form, nhập/xuất Excel, kết nối dữ liệu |
| `tests/logic.test.js` | 13 ca nghiệm thu: `node tests/logic.test.js` |
| `scripts/seed_du_lieu_mau.js` | 30 việc mẫu (đánh dấu `sample: true`) |
| `docs/PROMPT.md` | Prompt đặc tả gốc |

## Chạy
Bản hiện tại chạy như một Claude artifact: dữ liệu lưu qua `claude.use("db")` (collection `tasks/<Mã CV>`, `config/main`, `seq/<BP-OUTLET>`), xuất file qua `claude.use("downloads")`. Mở `index.html` ở nơi khác thì giao diện vẫn hiện nhưng báo không kết nối được dữ liệu.

Muốn tự host: thay phần kết nối dữ liệu trong `app.js` (hàm `start`, `put`, `newCode`) bằng Supabase/Firebase. `logic.js` không phụ thuộc gì, dùng lại được nguyên vẹn.

## Giới hạn hiện tại
- Ô "Bạn là" chỉ để lọc việc theo chức danh, chưa phải đăng nhập theo vai trò.
- Chưa có nhắc việc qua email / Zalo.
