// 30 việc mẫu (sample:true)
const T=[
// [bp, outlet, nhom, ten, uu, pic, duyet, bdkh, dlkh, bdtt, httt, tien, tt, nskh, cptt, cap, parentIdx, vuong]
["Vận hành Outlet","KALÀ KALÀ","Vận hành & Dịch vụ","Triển khai promotion happy hour KALÀ 16h–20h","P1","GM KALÀ KALÀ","COO","2026-12-10","2027-01-31","2026-12-12","",0.4,"Đang xử lý",80000000,35000000,"Dự án",null,""],
["Marketing","KALÀ KALÀ","Marketing & Truyền thông","Thiết kế bộ ấn phẩm promotion happy hour","P1","Content & Social Executive","Marketing Manager","2026-12-10","2026-12-15","2026-12-10","2026-12-14",1,"Hoàn thành",12000000,11500000,"Đầu việc",0,""],
["Vận hành Outlet","KALÀ KALÀ","Nhân sự & Đào tạo","Đào tạo nhân viên quầy bar về combo khuyến mãi","P2","Bar trưởng KALÀ","","2026-12-12","2026-12-16","2026-12-13","2026-12-18",1,"Hoàn thành",3000000,3000000,"Đầu việc",0,""],
["Marketing","KALÀ KALÀ","Marketing & Truyền thông","Chạy quảng cáo Facebook/TikTok cho happy hour","P2","Marketing Lead","","2026-12-15","2027-01-31","2026-12-16","",0.3,"Đang xử lý",40000000,15000000,"Đầu việc",0,""],
["Mua hàng","KALÀ KALÀ","Mua sắm & CAPEX","Ký hợp đồng bia cho chương trình khuyến mãi","P1","Purchasing Lead","Trưởng phòng Mua hàng","2026-12-05","2026-12-12","2026-12-06","",0.8,"Đang xử lý",0,"","Đầu việc",0,"Nhà cung cấp chưa chốt giá chiết khấu bậc 2"],
["Giải trí","The 1920's Lounge","Sự kiện & Show","Tuyển band cố định cho 1920 từ Thứ 5","P1","Ent. Director","Entertainment Director","2026-12-01","2026-12-16","2026-12-01","2026-12-15",1,"Hoàn thành",0,"","Hạng mục",null,""],
["Giải trí","The 1920's Lounge","Sự kiện & Show","Lên lịch DJ 23h Thứ 5–CN quý 1/2027","P2","Artist Booking Executive","","2026-12-15","2026-12-28","2026-12-16","",0.5,"Đang xử lý",60000000,"","Đầu việc",null,""],
["Bảo trì","The 1920's Lounge","Bảo trì & An toàn","Kiểm tra hệ thống âm thanh sân khấu 1920","P2","Kỹ thuật âm thanh – ánh sáng","","2026-12-08","2026-12-14","2026-12-09","",0.6,"Đang xử lý",15000000,9000000,"Đầu việc",null,"Chờ linh kiện loa sub thay thế"],
["Vận hành Outlet","The 1920's Lounge","F&B – Menu & Sản phẩm","Ra mắt menu cocktail signature mùa xuân","P2","Bar trưởng 1920","OM The 1920's Lounge","2027-01-05","2027-02-10","","",0,"Chưa bắt đầu",25000000,"","Hạng mục",null,""],
["Event","On The Radio","Sự kiện & Show","Tổ chức đêm Countdown 2027 tại OTR","P1","Event Manager","Giám đốc Dịch vụ","2026-12-01","2026-12-31","2026-12-02","",0.7,"Đang xử lý",150000000,90000000,"Dự án",null,""],
["Marketing","On The Radio","Marketing & Truyền thông","Bán vé sớm Countdown qua kênh online","P1","CRM Executive","","2026-12-05","2026-12-28","2026-12-06","",0.6,"Đang xử lý",10000000,6000000,"Đầu việc",9,""],
["Mua hàng","On The Radio","Mua sắm & CAPEX","Thuê thiết bị sân khấu Countdown","P1","Purchasing Lead","","2026-12-10","2026-12-22","2026-12-11","",0.5,"Đang xử lý",45000000,"","Đầu việc",9,""],
["Event","On The Radio","Sự kiện & Show","Tổ chức đêm Noel 24/12 tại OTR","P2","Event Executive","","2026-12-10","2026-12-24","2026-12-11","",0.8,"Đang xử lý",50000000,38000000,"Hạng mục",null,""],
["Vận hành Outlet","On The Radio","Chiến lược & Kế hoạch","Chuẩn bị Grand Reopening OTR sau remodel","P1","OM On The Radio","CEO","2027-01-15","2027-04-09","","",0,"Chưa bắt đầu",1200000000,"","Dự án",null,""],
["Bảo trì","On The Radio","Bảo trì & An toàn","Khảo sát hiện trạng điện nước trước thi công remodel","P2","Trưởng Bảo trì","","2026-12-28","2027-01-08","","",0,"Chưa bắt đầu",8000000,"","Đầu việc",13,""],
["Pháp lý & Giấy phép","On The Radio","Pháp lý & Giấy phép","Xin giấy phép sửa chữa cải tạo OTR","P1","OM On The Radio","","2026-12-01","2026-12-18","2026-12-03","",0.5,"Đang xử lý",5000000,"","Đầu việc",13,"Chờ phường xác nhận bản vẽ"],
["Kế toán","Toàn hệ thống","Tài chính & Ngân sách","Chốt ngân sách vận hành quý 1/2027","P1","Kế toán trưởng","CEO","2026-12-01","2026-12-20","2026-12-02","2026-12-19",1,"Hoàn thành",0,"","Hạng mục",null,""],
["Kế toán","Toàn hệ thống","Công nghệ & Hệ thống","Cập nhật mã khuyến mãi trên POS 3 outlet","P2","IT/POS","","2026-12-14","2026-12-17","2026-12-15","2026-12-16",1,"Hoàn thành",0,"","Đầu việc",null,""],
["Nhân sự","Toàn hệ thống","Nhân sự & Đào tạo","Tuyển 12 nhân viên phục vụ thời vụ Tết","P1","HR Manager","Trưởng phòng Nhân sự","2026-12-10","2027-01-10","2026-12-10","",0.4,"Đang xử lý",20000000,8000000,"Hạng mục",null,""],
["Nhân sự","Toàn hệ thống","Nhân sự & Đào tạo","Đào tạo an toàn cháy nổ cho toàn hệ thống","P3","Training Executive","","2027-01-12","2027-01-20","","",0,"Chưa bắt đầu",6000000,"","Đầu việc",null,""],
["Sales B2B","Toàn hệ thống","Kinh doanh & B2B","Chào gói tiệc tất niên cho 20 doanh nghiệp","P1","Trưởng phòng Sales B2B","COO","2026-12-01","2026-12-25","2026-12-01","",0.65,"Đang xử lý",15000000,7000000,"Hạng mục",null,""],
["Sales B2B","KALÀ KALÀ","Kinh doanh & B2B","Ký hợp đồng 3 tiệc tất niên tại KALÀ","P2","Trưởng phòng Sales B2B","","2026-12-10","2026-12-19","2026-12-10","",0.67,"Đang xử lý",0,"","Đầu việc",20,"Một khách xin dời sang tháng 1"],
["Marketing","Toàn hệ thống","Marketing & Truyền thông","Kế hoạch truyền thông Tết Đinh Mùi 2027","P2","Marketing Lead","Marketing Manager","2027-01-02","2027-01-25","","",0,"Chưa bắt đầu",70000000,"","Hạng mục",null,""],
["Marketing","Toàn hệ thống","Marketing & Truyền thông","Bộ souvenir merchandise 2027 cho 3 outlet","P3","Merchandise Lead","","2027-02-01","2027-03-31","","",0,"Chưa bắt đầu",180000000,"","Hạng mục",null,""],
["Mua hàng","Toàn hệ thống","Mua sắm & CAPEX","Kiểm kê kho cuối năm 2026","P2","Thủ kho","","2026-12-26","2026-12-31","","",0,"Chưa bắt đầu",0,"","Đầu việc",null,""],
["Bảo trì","KALÀ KALÀ","Bảo trì & An toàn","Bảo dưỡng máy phát điện KALÀ","P3","Trưởng Bảo trì","","2026-11-25","2026-12-05","2026-11-26","2026-12-04",1,"Hoàn thành",12000000,13500000,"Đầu việc",null,""],
["Vận hành Outlet","KALÀ KALÀ","Vận hành & Dịch vụ","Mở cửa 10h sáng và set up khu day chill","P1","GM KALÀ KALÀ","","2026-12-01","2026-12-14","2026-12-01","2026-12-14",1,"Hoàn thành",30000000,28000000,"Hạng mục",null,""],
["Giải trí","On The Radio","Sự kiện & Show","Chọn line-up nghệ sĩ Grand Reopening","P2","Music Director OTR","","2027-02-01","2027-03-15","","",0,"Chưa bắt đầu",200000000,"","Đầu việc",13,""],
["Vận hành Outlet","On The Radio","F&B – Menu & Sản phẩm","Mở bán trước 5 món mới và combo bia","P2","Head Chef & Bar Manager OTR","","2026-12-15","2026-12-23","2026-12-15","",0.7,"Đang xử lý",20000000,12000000,"Đầu việc",null,""],
["Event","The 1920's Lounge","Sự kiện & Show","Đêm nhạc jazz chủ đề Gatsby","P4","Event Executive","","2026-12-01","2026-12-12","","",0,"Hủy",30000000,"","Đầu việc",null,"Trùng lịch với band mới, dời sang quý 1"]
];
const bpMa={"Mua hàng":"PUR","Kế toán":"ACC","Nhân sự":"HR","Marketing":"MKT","Event":"EVT","Giải trí":"ENT","Bảo trì":"MNT","Vận hành Outlet":"OPS","Sales B2B":"B2B","Pháp lý & Giấy phép":"OPS"};
const oMa={"KALÀ KALÀ":"KALA","The 1920's Lounge":"1920","On The Radio":"OTR","Toàn hệ thống":"ALL"};
const seq={}; const out=[];
T.forEach(r=>{let [bp,outlet,nhom,ten,uu,pic,duyet,bdkh,dlkh,bdtt,httt,tien,tt,nskh,cptt,cap,pi,vuong]=r; if(bp==="Pháp lý & Giấy phép")bp="Vận hành Outlet";
 const pair=bpMa[bp]+"-"+oMa[outlet]; seq[pair]=(seq[pair]||0)+1; const id=pair+"-"+String(seq[pair]).padStart(4,"0");
 out.push({id,cap,parent:pi!=null?out[pi].id:"",outlet,bp,bpph:[],nhom,ten,deliv:"",kpi:"",uu,pic,duyet,bdkh,dlkh,bdtt,httt,tien,tt,nskh,cptt,vuong,link:"",appr:duyet?"Đã duyệt":"",sample:true,created:Date.parse("2026-12-14"),updated:Date.parse("2026-12-14"),log:[{at:Date.parse("2026-12-14"),by:"Dữ liệu mẫu",msg:"Tạo việc mẫu"}]});});
// vài việc chờ duyệt
out[8].appr="Chờ duyệt"; out[13].appr="Chờ duyệt"; out[18].appr="Chờ duyệt dời hạn"; out[18].dlDX="2027-01-20"; out[18].log.push({at:Date.parse("2026-12-19"),by:"HR Manager",msg:"Xin dời deadline 10/01/2027 → 20/01/2027 (chờ Trưởng phòng Nhân sự duyệt)"});
module.exports={tasks:out,seq};
if(require.main===module) console.log(JSON.stringify({n:out.length,seq},null,0));
