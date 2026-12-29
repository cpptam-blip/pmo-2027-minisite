/* Mẫu dự án. tu, den: số ngày so với ngày mốc (âm là trước). sau: thứ tự (từ 0) của các việc phải xong trước. Sửa nội dung mẫu ở đây. */
(function (root) {
const V = (ten, bp, nhom, uu, tu, den, sau, deliv) => ({ ten, bp, nhom, uu, tu, den, sau: sau || [], deliv: deliv || "" });
root.PMO_MAU = [
  { ma: "event", ten: "Sự kiện, show tại outlet", moc: "Ngày diễn ra", goi: "Tổ chức ", bp: "EVT", nhom: "Sự kiện & Show", viec: [
    V("Chốt ý tưởng, ngân sách và chỉ tiêu doanh thu", "EVT", "Sự kiện & Show", "P1", -35, -29, [], "Bản đề xuất đã duyệt"),
    V("Đặt nghệ sĩ, band, DJ và ký hợp đồng", "ENT", "Sự kiện & Show", "P1", -28, -21, [0], "Hợp đồng đã ký"),
    V("Xin giấy phép biểu diễn và thông báo địa phương", "EVT", "Pháp lý & Giấy phép", "P1", -28, -10, [0], "Giấy phép"),
    V("Thiết kế hình ảnh và mở truyền thông", "MKT", "Marketing & Truyền thông", "P2", -20, -14, [1], "Bộ ảnh, lịch đăng bài"),
    V("Mở đặt bàn và chăm khách cũ, khách đoàn", "OPS", "Kinh doanh & B2B", "P2", -13, -2, [3], "Danh sách bàn đã đặt"),
    V("Mua vật tư, trang trí, đồ uống", "PUR", "Mua sắm & CAPEX", "P2", -14, -4, [0], "Hàng về đủ theo danh sách"),
    V("Xếp ca và hướng dẫn nhân sự theo kịch bản", "OPS", "Nhân sự & Đào tạo", "P2", -7, -3, [0], "Bảng ca, phân vai"),
    V("Lắp đặt, kiểm tra âm thanh ánh sáng, chạy thử", "MNT", "Bảo trì & An toàn", "P1", -3, -1, [5], "Biên bản chạy thử"),
    V("Vận hành ngày diễn ra", "OPS", "Vận hành & Dịch vụ", "P1", 0, 0, [7]),
    V("Quyết toán, báo cáo kết quả và rút kinh nghiệm", "ACC", "Tài chính & Ngân sách", "P2", 1, 7, [8], "Báo cáo doanh thu, chi phí") ] },
  { ma: "menu", ten: "Ra mắt menu mới", moc: "Ngày bán chính thức", goi: "Ra mắt menu ", bp: "OPS", nhom: "F&B – Menu & Sản phẩm", viec: [
    V("Chọn món và định vị giá theo nhóm khách", "OPS", "F&B – Menu & Sản phẩm", "P1", -30, -25, [], "Danh sách món dự kiến"),
    V("Thử món, chốt công thức định lượng", "OPS", "F&B – Menu & Sản phẩm", "P1", -24, -15, [0], "Phiếu công thức"),
    V("Tính giá vốn và duyệt giá bán", "ACC", "Tài chính & Ngân sách", "P1", -14, -11, [1], "Bảng giá vốn"),
    V("Chốt nhà cung cấp và nguồn nguyên liệu", "PUR", "Mua sắm & CAPEX", "P2", -14, -7, [1], "Báo giá, lịch giao"),
    V("Chụp ảnh, thiết kế và in menu", "MKT", "Marketing & Truyền thông", "P2", -10, -4, [2], "Menu in và bản điện tử"),
    V("Cài món và giá lên phần mềm bán hàng", "ACC", "Công nghệ & Hệ thống", "P2", -10, -5, [2], "Món bán được trên máy"),
    V("Đào tạo phục vụ, bar và bếp", "TRN", "Nhân sự & Đào tạo", "P2", -6, -2, [1], "Danh sách đã qua kiểm tra"),
    V("Bán chính thức và theo dõi hai tuần đầu", "OPS", "Vận hành & Dịch vụ", "P2", 0, 14, [4, 5, 6], "Số bán, tỷ lệ giá vốn từng món") ] },
  { ma: "promo", ten: "Khuyến mãi, happy hour", moc: "Ngày bắt đầu chạy", goi: "Chương trình ", bp: "MKT", nhom: "Marketing & Truyền thông", viec: [
    V("Chốt cơ chế, khung giờ và chỉ tiêu", "MKT", "Chiến lược & Kế hoạch", "P1", -21, -16, [], "Tờ trình"),
    V("Kiểm tra giá vốn và điểm hòa vốn", "ACC", "Tài chính & Ngân sách", "P1", -15, -12, [0], "Bảng tính"),
    V("Làm việc với nhãn hàng tài trợ", "PUR", "Kinh doanh & B2B", "P2", -15, -8, [0], "Thỏa thuận tài trợ"),
    V("Thiết kế, viết bài và lên lịch quảng cáo", "MKT", "Marketing & Truyền thông", "P2", -11, -4, [1], "Bộ ảnh, lịch chạy"),
    V("Cài khuyến mãi lên phần mềm bán hàng", "ACC", "Công nghệ & Hệ thống", "P2", -11, -3, [1]),
    V("Hướng dẫn nhân viên cách mời khách", "OPS", "Nhân sự & Đào tạo", "P2", -3, -1, [0], "Kịch bản mời khách"),
    V("Chạy chương trình và đo kết quả tuần đầu", "OPS", "Vận hành & Dịch vụ", "P2", 0, 7, [3, 4, 5], "Báo cáo tuần đầu") ] },
  { ma: "tuyen", ten: "Tuyển dụng, đào tạo mùa cao điểm", moc: "Ngày nhân sự vào ca", goi: "Tuyển dụng ", bp: "HR", nhom: "Nhân sự & Đào tạo", viec: [
    V("Chốt số lượng, vị trí và ngân sách lương", "HR", "Nhân sự & Đào tạo", "P1", -35, -30, [], "Định biên đã duyệt"),
    V("Đăng tin và lọc hồ sơ", "HR", "Nhân sự & Đào tạo", "P2", -29, -18, [0]),
    V("Phỏng vấn và chốt danh sách", "OPS", "Nhân sự & Đào tạo", "P2", -17, -11, [1], "Danh sách nhận việc"),
    V("Hợp đồng, đồng phục, tài khoản chấm công", "HR", "Pháp lý & Giấy phép", "P2", -10, -5, [2]),
    V("Đào tạo quy trình, an toàn và phục vụ", "TRN", "Nhân sự & Đào tạo", "P1", -4, -1, [3], "Kết quả kiểm tra"),
    V("Kèm việc và đánh giá sau hai tuần", "OPS", "Nhân sự & Đào tạo", "P3", 0, 14, [4], "Phiếu đánh giá") ] },
  { ma: "baotri", ten: "Bảo trì, sửa chữa lớn", moc: "Ngày bắt đầu thi công", goi: "Bảo trì ", bp: "MNT", nhom: "Bảo trì & An toàn", viec: [
    V("Khảo sát hiện trạng và lập danh sách hạng mục", "MNT", "Bảo trì & An toàn", "P1", -28, -22, [], "Biên bản khảo sát"),
    V("Lấy báo giá và chọn đơn vị thi công", "PUR", "Mua sắm & CAPEX", "P2", -21, -11, [0], "Ít nhất 3 báo giá"),
    V("Duyệt ngân sách và ký hợp đồng", "ACC", "Tài chính & Ngân sách", "P1", -10, -5, [1], "Hợp đồng"),
    V("Sắp xếp khu vực và thông báo lịch cho khách", "OPS", "Vận hành & Dịch vụ", "P2", -4, -1, [2]),
    V("Thi công và giám sát", "MNT", "Bảo trì & An toàn", "P1", 0, 7, [3], "Nhật ký thi công"),
    V("Nghiệm thu, chạy thử và bàn giao", "MNT", "Bảo trì & An toàn", "P1", 8, 10, [4], "Biên bản nghiệm thu") ] }
];
})(typeof window !== "undefined" ? window : globalThis);
