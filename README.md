# PMO 2027 – KALÀ KALÀ · The 1920's Lounge · On The Radio

Minisite quản lý dự án kiểu PMO, thay cho file Excel "PMO Dashboard 2027 ver11". Giữ nguyên logic tính toán của file Excel.

## Màn hình
- **Tổng quan**: KPI, phân bổ theo outlet / bộ phận, cơ cấu trạng thái, sắp triển khai 15 ngày, top 10 quá hạn, tra cứu mã CV.
- **Tháng**: lịch nhiệt, việc bắt đầu / đến hạn / đang chạy trong ngày, ma trận outlet × bộ phận, khối trễ hạn.
- **Báo cáo**: theo ngày, tuần (thứ Hai đến Chủ nhật), tháng, năm. Bấm được vào từng việc để mở, duyệt, đánh dấu xong; tải ảnh dọc, ảnh ngang hoặc in PDF. Nhận định và đề xuất lưu ở `reports/<kỳ>` trong bảng `docs`.
- **Hiệu quả**: điểm theo bộ phận và outlet (35% đúng hạn, 25% hoàn thành, 20% tiến độ có trọng số, 10% P1, 10% ngân sách), xếp loại A–D, xu hướng 12 tháng và theo năm.
- **Công việc**: bảng dạng cây (Dự án > Hạng mục > Đầu việc) hoặc Kanban, 12 góc nhìn tương ứng 12 sheet NL_, form nhập có kiểm tra dữ liệu, nhật ký thay đổi.
- **Gantt**, **Phê duyệt** (việc mới, xin dời deadline), **Danh mục & Cài đặt** (tham số, danh mục, nhập/xuất Excel, kiểm thử logic).

## Cấu trúc
| File | Nội dung |
|---|---|
| `index.html` | Giao diện, CSS |
| `logic.js` | Toàn bộ công thức (trạng thái hệ thống, số ngày trễ, cờ cảnh báo, kiểm tra dữ liệu, điểm hiệu quả, mã CV) – hàm thuần |
| `report.js` | Báo cáo ngày, tuần, tháng, năm: tính số liệu theo kỳ và vẽ tờ báo cáo |
| `app.js` | Các màn hình, form, nhập/xuất Excel, kết nối dữ liệu |
| `db-supabase.js` | Lớp dữ liệu Supabase, cùng giao diện với `claude.use("db")` |
| `config.js` | URL và anon key Supabase |
| `supabase/migrations/` | Bảng, phân quyền (RLS), hàm cấp mã CV, dữ liệu mẫu |
| `supabase/config.toml`, `supabase/seed.sql` | Cấu hình cho Supabase GitHub integration |
| `vendor/` | supabase-js 2.45.4 và SheetJS 0.18.5, html-to-image (tải khi xuất ảnh báo cáo), để trang không phụ thuộc CDN |
| `tests/logic.test.js` | 13 ca nghiệm thu: `node tests/logic.test.js` |
| `tests/report.test.js` | Số liệu báo cáo: `node tests/report.test.js` |
| `scripts/seed_du_lieu_mau.js` | 30 việc mẫu (đánh dấu `sample: true`) |
| `docs/PROMPT.md` | Prompt đặc tả gốc |

## Hai cách chạy
1. **Trong Claude** (artifact): dữ liệu lưu qua `claude.use("db")`. Không cần cấu hình.
2. **Tự host** (GitHub Pages + Supabase): đăng nhập bằng email, phân quyền thật theo vai trò ở tầng database.

App tự nhận ra đang chạy ở đâu: có `window.claude` thì dùng Claude, không có thì dùng Supabase.

## Cài bản tự host
Trang web: https://cpptam-blip.github.io/pmo-2027-minisite/ (GitHub Pages, nhánh `main`, thư mục gốc).

Repo đã nối với Supabase qua GitHub integration. Mỗi lần đẩy lên `main`, Supabase tự chạy các file mới trong `supabase/migrations/` (cần bật **Deploy to production** trong Supabase → Project Settings → Integrations → GitHub, Working directory để `.`).
- `20261220164222_pmo_init.sql`: bảng, phân quyền, hàm cấp mã CV.
- `20261220164346_pmo_du_lieu_mau.sql`: 30 việc mẫu (xoá được bằng nút trong Cài đặt).
- `supabase/seed.sql`: cùng dữ liệu mẫu, chỉ dùng cho nhánh thử (preview branch).

Việc làm tay một lần:
1. Supabase → **SQL Editor**, thêm tài khoản quản trị đầu tiên (đổi email):
   ```sql
   insert into public.members(email, role, chuc_danh) values ('email-cua-anh@congty.vn', 'admin', 'CEO');
   ```
2. Supabase → **Project Settings → API**: copy *Project URL* và *anon public key* dán vào `config.js`, đẩy lên `main`.
3. Supabase → **Authentication → URL Configuration**: *Site URL* = `https://cpptam-blip.github.io/pmo-2027-minisite/`.

### Người dùng và vai trò
Trong app: **Danh mục & Cài đặt → Người dùng / Vai trò** (cần quyền "Người dùng và vai trò"). Mỗi vai trò có danh sách quyền và danh sách outlet được tạo, sửa việc. Người dùng có thể giới hạn thêm theo bộ phận; `chuc_danh` dùng để nhận việc mình là PIC hoặc người phê duyệt. Quyền được kiểm tra ở database (RLS, bảng `members` và `app_roles`).

Đăng nhập bằng mật khẩu, hoặc link qua email cho lần đầu. Dịch vụ email có sẵn của Supabase chỉ gửi 2 email mỗi giờ; dùng cho cả team cần cấu hình SMTP riêng.

`access.js` (đăng nhập, người dùng, vai trò) dùng chung với repo `roster-fnb`: sửa ở một nơi thì chép sang nơi còn lại. Các file migration `rev_*` thuộc app `doanh-thu-outlet`, để ở đây vì chung một dự án Supabase. Kiểm thử phân quyền: `tests/db_quyen_test.sql`.

## Giới hạn hiện tại
- Chưa có nhắc việc qua email / Zalo.
- Bản trong Claude không có đăng nhập theo vai trò (ô "Bạn là" chỉ để lọc).
