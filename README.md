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
| `db-supabase.js` | Lớp dữ liệu Supabase, cùng giao diện với `claude.use("db")` |
| `config.js` | URL và anon key Supabase |
| `supabase/schema.sql` | Bảng, phân quyền (RLS), hàm cấp mã CV |
| `supabase/seed_du_lieu_mau.sql` | 30 việc mẫu cho Supabase |
| `vendor/` | supabase-js 2.45.4 và SheetJS 0.18.5, để trang không phụ thuộc CDN |
| `tests/logic.test.js` | 13 ca nghiệm thu: `node tests/logic.test.js` |
| `scripts/seed_du_lieu_mau.js` | 30 việc mẫu (đánh dấu `sample: true`) |
| `docs/PROMPT.md` | Prompt đặc tả gốc |

## Hai cách chạy
1. **Trong Claude** (artifact): dữ liệu lưu qua `claude.use("db")`. Không cần cấu hình.
2. **Tự host** (GitHub Pages + Supabase): đăng nhập bằng email, phân quyền thật theo vai trò ở tầng database.

App tự nhận ra đang chạy ở đâu: có `window.claude` thì dùng Claude, không có thì dùng Supabase.

## Cài bản tự host (khoảng 15 phút)
1. Tạo project miễn phí tại https://supabase.com (chọn region Singapore).
2. Vào **SQL Editor**, dán và chạy toàn bộ `supabase/schema.sql`.
3. Vẫn trong SQL Editor, thêm tài khoản quản trị đầu tiên (đổi email):
   ```sql
   insert into public.members(email, role, chuc_danh) values ('email-cua-anh@congty.vn', 'admin', 'CEO');
   ```
4. (Tuỳ chọn) chạy `supabase/seed_du_lieu_mau.sql` để có 30 việc mẫu.
5. Vào **Project Settings → API**, copy *Project URL* và *anon public key* dán vào `config.js`, commit lên nhánh `main`.
6. Vào **Authentication → URL Configuration**, đặt *Site URL* là địa chỉ GitHub Pages của repo (ví dụ `https://<tài-khoản>.github.io/pmo-2027-minisite/`).
7. Mỗi lần đẩy lên `main`, workflow `.github/workflows/pages.yml` chạy kiểm thử logic rồi tự đưa trang lên GitHub Pages.

### Thêm người dùng
Chạy trong SQL Editor (hoặc Table Editor → `members`):
```sql
insert into public.members(email, role, chuc_danh) values ('gm.kala@congty.vn', 'pic', 'GM KALÀ KALÀ');
```
| Vai trò | Quyền |
|---|---|
| `viewer` | Chỉ xem |
| `pic` | Xem tất cả, chỉ sửa việc mà mình là PIC |
| `editor` | Tạo, sửa, xoá mọi việc |
| `admin` | Như editor, thêm sửa cài đặt, danh mục và danh sách thành viên |

`chuc_danh` phải trùng đúng tên trong danh mục PIC / người phê duyệt. Người được giao duyệt (cột Người phê duyệt) sửa được việc đó để duyệt, trừ vai trò viewer.

## Giới hạn hiện tại
- Chưa có nhắc việc qua email / Zalo.
- Bản trong Claude không có đăng nhập theo vai trò (ô "Bạn là" chỉ để lọc).
