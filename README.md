# PMO 2027 – KALÀ KALÀ · The 1920's Lounge · On The Radio

Minisite quản lý dự án kiểu PMO, thay cho file Excel "PMO Dashboard 2027 ver11". Giữ nguyên logic tính toán của file Excel.

## Màn hình
- **Tổng quan**: số liệu chính, đường tiến độ kế hoạch so với thực tế, việc cần chú ý, phân bổ theo outlet và bộ phận.
- **Dự án**: danh sách dự án kèm sức khoẻ, mở ra thấy đủ cả đang triển khai và đã xong, lọc theo tình trạng, tìm theo tên; mỗi dự án có trang riêng (việc con, Gantt, ngân sách, trao đổi), "Chốt kế hoạch gốc", nhân bản, tạo từ mẫu (`templates.js`).
- **Công việc**, năm cách xem:
  - *Bảng*: sửa ngay trên ô, có hoàn tác; nhóm, sắp xếp, chọn cột, góc nhìn lưu sẵn, thêm nhanh, sửa nhiều việc cùng lúc.
  - *Kanban*: kéo thả để đổi trạng thái. *Lịch*: theo tháng.
  - *Gantt*: ngày, tuần, tháng; kéo để đổi ngày, việc trước và việc sau, đường găng, kế hoạch gốc.
  - *Khối lượng*: số việc của từng người trong 8 tuần, ngưỡng quá tải đặt ở Cài đặt.
- **Hồ sơ việc**: danh sách kiểm, việc phải xong trước, lặp lại (xong thì tự tạo kỳ sau), trao đổi có nhắc tên và trả lời theo tin gốc (`cm[].re` = `at` của tin gốc), nhật ký.
- **Việc của tôi**: việc phụ trách và việc chờ duyệt. Chuông ở đầu trang gom việc cần chú ý.
- **Báo cáo**: theo ngày, tuần (thứ Hai đến Chủ nhật), tháng, năm; tải ảnh dọc, ảnh ngang hoặc in PDF. Nhận định và đề xuất lưu ở `reports/<kỳ>` trong bảng `docs`. Tab **Hiệu quả**: điểm theo bộ phận và outlet, xếp loại A–D.
- **Cài đặt**: tham số, danh mục, người dùng, vai trò, nhập và xuất Excel.

Các trường mới nằm trong JSON của việc (`dep`, `lap`, `lapNext`, `ck`, `cm`, `bl`), không cần migration. Góc nhìn tự lưu nằm trong trình duyệt của từng máy.

## Cấu trúc
| File | Nội dung |
|---|---|
| `index.html` | Khung trang |
| `app.css` | Toàn bộ CSS |
| `templates.js` | 5 mẫu dự án |
| `logic.js` | Toàn bộ công thức (trạng thái hệ thống, số ngày trễ, cờ cảnh báo, kiểm tra dữ liệu, điểm hiệu quả, mã CV) – hàm thuần |
| `report.js` | Báo cáo ngày, tuần, tháng, năm: tính số liệu theo kỳ và vẽ tờ báo cáo |
| `app.js` | Các màn hình, form, nhập/xuất Excel, kết nối dữ liệu |
| `notify.js`, `sw.js` | Bật nhắc việc, nhận thông báo |
| `supabase/functions/pmo-notify/` | Phần gửi nhắc việc |
| `db-supabase.js` | Lớp dữ liệu Supabase, cùng giao diện với `claude.use("db")` |
| `config.js` | URL và anon key Supabase |
| `supabase/migrations/` | Bảng, phân quyền (RLS), hàm cấp mã CV, dữ liệu mẫu |
| `supabase/config.toml`, `supabase/seed.sql` | Cấu hình cho Supabase GitHub integration |
| `vendor/` | supabase-js 2.45.4 và SheetJS 0.18.5, html-to-image (tải khi xuất ảnh báo cáo), để trang không phụ thuộc CDN |
| `tests/logic.test.js` | 24 ca nghiệm thu: `node tests/logic.test.js` |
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

Mỗi bộ phận khối văn phòng có sẵn hai vai trò "Trưởng BP" và "Nhân viên" (cột `app_roles.bo_phan`): gán vai trò thì người dùng tự thuộc bộ phận đó (trigger `member_bp`). Kiểm thử: `tests/db_vai_tro_test.sql`.

Đăng nhập bằng mật khẩu, hoặc link qua email cho lần đầu. Dịch vụ email có sẵn của Supabase chỉ gửi 2 email mỗi giờ; dùng cho cả team cần cấu hình SMTP riêng.

`access.js` (đăng nhập, người dùng, vai trò) dùng chung với repo `roster-fnb`: sửa ở một nơi thì chép sang nơi còn lại. Các file migration `rev_*` thuộc app `doanh-thu-outlet`, để ở đây vì chung một dự án Supabase. Kiểm thử phân quyền: `tests/db_quyen_test.sql`.

## Nhắc việc (điện thoại và Zalo)
- Zalo đang tạm ẩn: đổi `ZALO` thành `true` trong `notify.js` để hiện lại.
- Khi app đang mở, tin mới liên quan hiện popup ở góc và có tiếng (`popNews` trong `app.js`), không cần quyền thông báo. Khi không mở app thì cần bật Web Push trên máy đó.
- `pg_cron` gọi Edge Function `pmo-notify` mỗi 5 phút; có trao đổi mới thì trigger `pmo_cm_now` gọi ngay. `plan.js` chọn tin cần gửi, `push.js` gửi Web Push, `zalo.js` gửi qua Zalo Bot chính thức.
- Nhắn ngay (7h đến 23h): việc mới giao, việc chờ duyệt, kết quả duyệt. Trao đổi báo ngay cả ban đêm cho người phụ trách, người được nhắc tên và người đã trao đổi trước đó. Tổng hợp mỗi sáng (giờ đặt trong Cài đặt), 16h nhắc lại việc hạn hôm nay. Người nhận xác định theo chức danh. Bỏ qua việc mẫu.
- Mỗi người bật ở chuông, "Cài nhắc việc". Quản trị dán Bot Token một lần ở cùng chỗ; token nằm trong schema riêng, không đọc ra được từ app.
- Bản deploy của `pmo-notify` là một dòng import theo mã commit: sửa file trong `supabase/functions/pmo-notify/` thì deploy lại với mã commit mới (`verify_jwt=false`, hàm tự kiểm tra khoá).
- Kiểm thử: `node tests/notify.test.mjs`.

## Giới hạn hiện tại
- Chưa nhắc việc qua email.
- Zalo Bot gói miễn phí: tối đa 50 người và 3.000 tin mỗi tháng (số liệu tháng 12/2026).
- Muốn viết trao đổi phải có quyền sửa việc đó, hoặc liên quan tới việc: phụ trách, phê duyệt, được nhắc tên, đã từng trao đổi (hàm `pmo_cm_add`, chỉ thêm tin, không sửa được việc).
- Bản trong Claude không có đăng nhập theo vai trò (ô "Bạn là" chỉ để lọc).
