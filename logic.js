/* PMO logic – các công thức lấy từ file PMO Dashboard 2027 ver11 */
(function (root) {
const DEF = {
  outlets: [
    { ten: "KALÀ KALÀ", ma: "KALA", mau: "#00C9C8" },
    { ten: "The 1920's Lounge", ma: "1920", mau: "#C9A227" },
    { ten: "On The Radio", ma: "OTR", mau: "#E040FB" },
    { ten: "Toàn hệ thống", ma: "ALL", mau: "#8A90A6" }
  ],
  bps: [
    { ten: "Mua hàng", ma: "PUR", truong: "Trưởng phòng Mua hàng" },
    { ten: "Kế toán", ma: "ACC", truong: "Kế toán trưởng" },
    { ten: "Nhân sự", ma: "HR", truong: "Trưởng phòng Nhân sự" },
    { ten: "Marketing", ma: "MKT", truong: "Marketing Manager" },
    { ten: "Event", ma: "EVT", truong: "Event Manager" },
    { ten: "Giải trí", ma: "ENT", truong: "Entertainment Director" },
    { ten: "Bảo trì", ma: "MNT", truong: "Trưởng Bảo trì" },
    { ten: "Vận hành Outlet", ma: "OPS", truong: "Outlet Manager" },
    { ten: "Sales B2B", ma: "B2B", truong: "Trưởng phòng Sales B2B" }
  ],
  nhoms: ["Chiến lược & Kế hoạch","Vận hành & Dịch vụ","Sự kiện & Show","Marketing & Truyền thông","Mua sắm & CAPEX","Nhân sự & Đào tạo","Tài chính & Ngân sách","Bảo trì & An toàn","Pháp lý & Giấy phép","Công nghệ & Hệ thống","Kinh doanh & B2B","F&B – Menu & Sản phẩm"],
  uus: [ { ma: "P1", mota: "Khẩn cấp & Quan trọng", w: 4 }, { ma: "P2", mota: "Quan trọng", w: 3 }, { ma: "P3", mota: "Bình thường", w: 2 }, { ma: "P4", mota: "Thấp", w: 1 } ],
  tts: ["Chưa bắt đầu","Đang xử lý","Tạm dừng","Hoàn thành","Hủy"],
  caps: ["Dự án","Hạng mục","Đầu việc"],
  pics: [
    ["Event Manager","Event","Toàn hệ thống"],["Event Executive","Event","Toàn hệ thống"],["Ent. Director","Giải trí","Toàn hệ thống"],["Artist Booking Executive","Giải trí","Toàn hệ thống"],
    ["Marketing Lead","Marketing","Toàn hệ thống"],["Content & Social Executive","Marketing","Toàn hệ thống"],["Purchasing Lead","Mua hàng","Toàn hệ thống"],["Thủ kho","Mua hàng","Toàn hệ thống"],
    ["Kế toán trưởng","Kế toán","Toàn hệ thống"],["Kế toán tổng hợp","Kế toán","Toàn hệ thống"],["HR Manager","Nhân sự","Toàn hệ thống"],["Training Executive","Nhân sự","Toàn hệ thống"],
    ["Trưởng Bảo trì","Bảo trì","Toàn hệ thống"],["Kỹ thuật âm thanh – ánh sáng","Bảo trì","Toàn hệ thống"],["Outlet Manager","Vận hành Outlet","Toàn hệ thống"],["GM KALÀ KALÀ","Vận hành Outlet","KALÀ KALÀ"],
    ["OM The 1920's Lounge","Vận hành Outlet","The 1920's Lounge"],["OM On The Radio","Vận hành Outlet","On The Radio"],["Ban Giám đốc","Vận hành Outlet","Toàn hệ thống"],["Giám đốc Dịch vụ","Vận hành Outlet","Toàn hệ thống"],
    ["Trưởng phòng Sales B2B","Sales B2B","Toàn hệ thống"],["Merchandise Lead","Marketing","Toàn hệ thống"],["CRM Executive","Marketing","Toàn hệ thống"],["Chuyên viên khách quốc tế","Marketing","Toàn hệ thống"],
    ["Training Manager","Nhân sự","Toàn hệ thống"],["IT/POS","Kế toán","Toàn hệ thống"],["Bếp trưởng bếp trung tâm","Vận hành Outlet","Toàn hệ thống"],["Bếp trưởng KALÀ","Vận hành Outlet","KALÀ KALÀ"],
    ["Bar trưởng KALÀ","Vận hành Outlet","KALÀ KALÀ"],["Reservation KALÀ","Vận hành Outlet","KALÀ KALÀ"],["Bar trưởng 1920","Vận hành Outlet","The 1920's Lounge"],["Head Chef & Bar Manager OTR","Vận hành Outlet","On The Radio"],
    ["Music Director OTR","Giải trí","On The Radio"]
  ].map(([ten, bp, outlet]) => ({ ten, bp, outlet })),
  duyets: ["CEO","COO","Ban Giám đốc","Giám đốc Khối Dịch vụ","Trưởng phòng Mua hàng","Kế toán trưởng","Trưởng phòng Nhân sự","Marketing Manager","Event Manager","Entertainment Director","Trưởng Bảo trì","Outlet Manager","Trưởng phòng Sales B2B","GM KALÀ KALÀ","OM The 1920's Lounge","OM On The Radio","HR Manager","Training Manager","Purchasing Lead","Marketing Lead","Merchandise Lead","Ent. Director","Music Director OTR","Head Chef & Bar Manager OTR","Bếp trưởng bếp trung tâm","Bếp trưởng KALÀ","Bar trưởng KALÀ","Bar trưởng 1920","Event Executive","Artist Booking Executive","Content & Social Executive","CRM Executive","Chuyên viên khách quốc tế"],
  p: { batDau: "2026-12-14", ketThuc: "2030-12-31", ghiDe: "", csNam: 15, csThang: 7, nguong: 3,
       w: [0.35, 0.25, 0.2, 0.1, 0.1], a: 90, b: 75, c: 60, muctieu: 85 }
};

const MS = 864e5;
const dn = s => { if (!s || typeof s !== "string") return null; const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s); if (!m) return null; const d = Date.UTC(+m[1], +m[2] - 1, +m[3]); return isNaN(d) ? null : d / MS; };
const ds = n => { const d = new Date(n * MS); return d.toISOString().slice(0, 10); };
const todayStr = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const d0Of = cfg => dn(cfg.p.ghiDe) ?? dn(todayStr());

/* Trường tự động của một công việc (mục 4.2) */
function derive(t, cfg, D0) {
  const p = cfg.p, N = dn(t.bdkh), O = dn(t.dlkh), P = dn(t.bdtt), Q = dn(t.httt);
  let sys;
  if (t.tt === "Hủy") sys = "Hủy";
  else if (Q != null) sys = Q <= O ? "Hoàn thành đúng hạn" : "Hoàn thành trễ";
  else if (N == null || O == null) sys = "Chưa đến hạn";
  else if (D0 > O) sys = "Quá hạn";
  else if (D0 >= N) sys = "Đang xử lý";
  else if (N <= D0 + (+p.csNam)) sys = "Sắp triển khai";
  else sys = "Chưa đến hạn";
  let tre = null;
  if (O != null && sys !== "Hủy") { if (Q != null) tre = Q - O; else if (D0 > O) tre = D0 - O; }
  let co = "Bình thường";
  if (sys === "Quá hạn") co = "Quá hạn";
  else if (["Đang xử lý", "Sắp triển khai", "Chưa đến hạn"].includes(sys) && O != null && O - D0 >= 0 && O - D0 <= +p.nguong) co = "Sắp đến hạn";
  const dungHan = sys === "Hoàn thành đúng hạn" ? 1 : sys === "Hoàn thành trễ" ? 0 : null;
  const u = cfg.uus.find(x => x.ma === t.uu); const w = u ? +u.w : 1;
  const ns = (t.nskh > 0 && t.cptt != null && t.cptt !== "") ? (t.cptt - t.nskh) / t.nskh : null;
  const xong = sys.startsWith("Hoàn thành");
  const tienHL = xong ? 1 : (+t.tien || 0);
  // Kiểm tra dữ liệu
  let loi = "OK";
  const bad = (s, n) => s && n == null;
  if (!t.outlet || !t.bp || !t.nhom || !t.uu || !t.bdkh || !t.dlkh) loi = "THIẾU DỮ LIỆU";
  else if (bad(t.bdkh, N) || bad(t.dlkh, O) || bad(t.bdtt, P) || bad(t.httt, Q)) loi = "LỖI NGÀY";
  else if (!cfg.outlets.some(o => o.ten === t.outlet) || !cfg.bps.some(b => b.ten === t.bp)) loi = "LỖI DANH MỤC";
  else if (O < N || (t.tt === "Hoàn thành" && Q == null) || (Q != null && t.tt !== "Hoàn thành") || (+t.tien === 1 && t.tt !== "Hoàn thành") || (P != null && Q != null && Q < P)) loi = "LỖI LOGIC";
  const o = new Date((N ?? 0) * MS);
  return { sys, tre, co, dungHan, w, ns, tienHL, tienW: tienHL * w, N, O, P, Q, loi,
    thang: N != null ? o.getUTCMonth() + 1 : null, nam: N != null ? o.getUTCFullYear() : null,
    soNgay: N != null && O != null ? O - N + 1 : null };
}

const grp = sys => sys.startsWith("Hoàn thành") ? "ht" : sys === "Đang xử lý" ? "dx" : sys === "Quá hạn" ? "qh" : sys === "Hủy" ? "huy" : "ct";

/* Điểm hiệu quả cho một tập việc (mục 5) – rows: [{t,d}], đã lọc theo deadline trong kỳ */
function score(rows, cfg) {
  const r = rows.filter(x => x.d.sys !== "Hủy");
  const C = r.length;
  if (!C) return { C: 0 };
  const D = r.filter(x => x.d.sys.startsWith("Hoàn thành")).length;
  const DH = r.filter(x => x.d.sys === "Hoàn thành đúng hạn").length;
  const QH = r.filter(x => x.d.sys === "Quá hạn").length;
  const treArr = r.filter(x => x.d.tre > 0).map(x => x.d.tre);
  const treTB = treArr.length ? treArr.reduce((a, b) => a + b, 0) / treArr.length : 0;
  const sw = r.reduce((a, x) => a + x.d.w, 0), stw = r.reduce((a, x) => a + x.d.tienW, 0);
  const tienW = sw ? stw / sw : 0;
  const p1 = r.filter(x => x.t.uu === "P1"), p1d = p1.filter(x => x.d.sys.startsWith("Hoàn thành")).length;
  const P1 = p1.length ? p1d / p1.length : 1;
  const cp = r.filter(x => x.t.cptt !== "" && x.t.cptt != null && +x.t.cptt >= 0);
  const sCP = cp.reduce((a, x) => a + (+x.t.cptt), 0), sNS = cp.reduce((a, x) => a + (+x.t.nskh || 0), 0);
  const NS = sNS > 0 ? Math.max(0, 1 - Math.abs(sCP - sNS) / sNS) : 1;
  const w = cfg.p.w;
  const E = D / C, F = DH / C;
  const L = Math.round(1000 * (w[0] * F + w[1] * E + w[2] * tienW + w[3] * P1 + w[4] * NS) + 1e-7) / 10;
  const p = cfg.p;
  const M = L >= p.a ? "A" : L >= p.b ? "B" : L >= p.c ? "C" : "D";
  return { C, D, E, F, QH, treTB, tienW, P1, NS, L, M };
}

/* Sức khoẻ của một tập việc: đỏ khi có việc P1 trễ, vàng khi có việc khác trễ hoặc đang chờ duyệt, còn lại xanh */
const waiting = r => (r.t.appr || "").startsWith("Chờ") && !r.d.sys.startsWith("Hoàn thành") && r.d.sys !== "Hủy";
function health(rows) {
  const r = rows.filter(x => x.d.sys !== "Hủy");
  if (!r.length) return null;
  const od = r.filter(x => x.d.sys === "Quá hạn"), p1 = od.filter(x => x.t.uu === "P1"), w = r.filter(waiting).length, mx = a => Math.max(...a.map(x => x.d.tre));
  if (p1.length) return { k: "do", l: "Nguy cơ", why: `${p1.length} việc P1 đang trễ, lâu nhất ${mx(p1)} ngày` };
  if (od.length) return { k: "va", l: "Cần chú ý", why: `${od.length} việc đang trễ, lâu nhất ${mx(od)} ngày` };
  if (w) return { k: "va", l: "Cần chú ý", why: `${w} việc chờ duyệt` };
  if (r.every(x => x.d.sys.startsWith("Hoàn thành"))) return { k: "xong", l: "Đã xong", why: `${r.length} việc đã xong` };
  return { k: "xa", l: "Đúng tiến độ", why: "Không có việc trễ" };
}
/* Dự án: việc gốc cấp Dự án hoặc Hạng mục, hoặc việc gốc có việc con. Ngân sách lấy số của việc gốc, việc gốc không ghi thì cộng việc con, để không tính hai lần. */
function projects(rows) {
  const by = new Map(rows.map(r => [r.t.id, r])), ch = new Map();
  for (const r of rows) if (r.t.parent && by.has(r.t.parent)) ch.set(r.t.parent, (ch.get(r.t.parent) || []).concat(r));
  const num = (r, k) => +r.t[k] || 0, rank = { do: 0, va: 1, xa: 2, xong: 3 };
  return rows.filter(r => !(r.t.parent && by.has(r.t.parent)) && r.d.sys !== "Hủy" && (r.t.cap === "Dự án" || r.t.cap === "Hạng mục" || ch.has(r.t.id))).map(r => {
    const kids = [], seen = new Set([r.t.id]);
    (function go(id) { for (const x of ch.get(id) || []) if (!seen.has(x.t.id)) { seen.add(x.t.id); if (x.d.sys !== "Hủy") kids.push(x); go(x.t.id); } })(r.t.id);
    const sum = k => num(r, k) || kids.reduce((s, x) => s + num(x, k), 0);
    return { r, kids, h: health([r, ...kids]), done: kids.filter(x => x.d.sys.startsWith("Hoàn thành")).length, plan: sum("nskh"), spent: sum("cptt") };
  }).sort((a, b) => rank[a.h.k] - rank[b.h.k] || (b.r.t.cap === "Dự án") - (a.r.t.cap === "Dự án") || (a.r.d.O ?? 1e9) - (b.r.d.O ?? 1e9));
}

/* Khoảng ngày của kỳ: loai = thang|quy|nam|toan; cắt tại D0 */
function kyRange(loai, nam, so, cfg, D0) {
  let a, b;
  if (loai === "toan") { a = dn(cfg.p.batDau); b = dn(cfg.p.ketThuc); }
  else if (loai === "nam") { a = Date.UTC(nam, 0, 1) / MS; b = Date.UTC(nam, 11, 31) / MS; }
  else if (loai === "quy") { a = Date.UTC(nam, (so - 1) * 3, 1) / MS; b = Date.UTC(nam, so * 3, 0) / MS; }
  else { a = Date.UTC(nam, so - 1, 1) / MS; b = Date.UTC(nam, so, 0) / MS; }
  b = Math.min(b, D0);
  return a > b ? null : [a, b];
}

function nextCode(bpMa, outMa, existingIds, stored) {
  const pre = bpMa + "-" + outMa + "-";
  let mx = stored || 0;
  for (const id of existingIds) if (id.startsWith(pre)) { const n = parseInt(id.slice(pre.length), 10); if (n > mx) mx = n; }
  return { code: pre + String(mx + 1).padStart(4, "0"), n: mx + 1 };
}

root.PMO = { DEF, dn, ds, todayStr, d0Of, derive, grp, score, waiting, health, projects, kyRange, nextCode, MS };
})(typeof window !== "undefined" ? window : globalThis);
