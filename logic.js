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
    { ten: "Sales B2B", ma: "B2B", truong: "Trưởng phòng Sales B2B" },
    { ten: "Training", ma: "TRN", truong: "Training Manager" },
    { ten: "Giám sát nội bộ", ma: "GSN", truong: "Trưởng BP Giám sát nội bộ" }
  ],
  nhoms: ["Chiến lược & Kế hoạch","Vận hành & Dịch vụ","Sự kiện & Show","Marketing & Truyền thông","Mua sắm & CAPEX","Nhân sự & Đào tạo","Tài chính & Ngân sách","Bảo trì & An toàn","Pháp lý & Giấy phép","Công nghệ & Hệ thống","Kinh doanh & B2B","F&B – Menu & Sản phẩm"],
  uus: [ { ma: "P1", mota: "Khẩn cấp & Quan trọng", w: 4 }, { ma: "P2", mota: "Quan trọng", w: 3 }, { ma: "P3", mota: "Bình thường", w: 2 }, { ma: "P4", mota: "Thấp", w: 1 } ],
  tts: ["Chưa bắt đầu","Đang xử lý","Tạm dừng","Hoàn thành","Hủy"],
  caps: ["Dự án","Hạng mục","Đầu việc"],
  pics: [
    ["Event Manager","Event","Toàn hệ thống"],["Event Executive","Event","Toàn hệ thống"],["Ent. Director","Giải trí","Toàn hệ thống"],["Artist Booking Executive","Giải trí","Toàn hệ thống"],
    ["Marketing Lead","Marketing","Toàn hệ thống"],["Content & Social Executive","Marketing","Toàn hệ thống"],["Purchasing Lead","Mua hàng","Toàn hệ thống"],["Thủ kho","Mua hàng","Toàn hệ thống"],
    ["Kế toán trưởng","Kế toán","Toàn hệ thống"],["Kế toán tổng hợp","Kế toán","Toàn hệ thống"],["HR Manager","Nhân sự","Toàn hệ thống"],["Training Executive","Training","Toàn hệ thống"],
    ["Trưởng Bảo trì","Bảo trì","Toàn hệ thống"],["Kỹ thuật âm thanh – ánh sáng","Bảo trì","Toàn hệ thống"],["Outlet Manager","Vận hành Outlet","Toàn hệ thống"],["GM KALÀ KALÀ","Vận hành Outlet","KALÀ KALÀ"],
    ["OM The 1920's Lounge","Vận hành Outlet","The 1920's Lounge"],["OM On The Radio","Vận hành Outlet","On The Radio"],["Ban Giám đốc","Vận hành Outlet","Toàn hệ thống"],["Giám đốc Dịch vụ","Vận hành Outlet","Toàn hệ thống"],
    ["Trưởng phòng Sales B2B","Sales B2B","Toàn hệ thống"],["Merchandise Lead","Marketing","Toàn hệ thống"],["CRM Executive","Marketing","Toàn hệ thống"],["Chuyên viên khách quốc tế","Marketing","Toàn hệ thống"],
    ["Training Manager","Training","Toàn hệ thống"],["IT/POS","Kế toán","Toàn hệ thống"],["Bếp trưởng bếp trung tâm","Vận hành Outlet","Toàn hệ thống"],["Bếp trưởng KALÀ","Vận hành Outlet","KALÀ KALÀ"],
    ["Bar trưởng KALÀ","Vận hành Outlet","KALÀ KALÀ"],["Reservation KALÀ","Vận hành Outlet","KALÀ KALÀ"],["Bar trưởng 1920","Vận hành Outlet","The 1920's Lounge"],["Head Chef & Bar Manager OTR","Vận hành Outlet","On The Radio"],
    ["Music Director OTR","Giải trí","On The Radio"],["Trưởng phòng Mua hàng","Mua hàng","Toàn hệ thống"],["Trưởng phòng Nhân sự","Nhân sự","Toàn hệ thống"],["Marketing Manager","Marketing","Toàn hệ thống"],["Entertainment Director","Giải trí","Toàn hệ thống"],
    ["Nhân viên Nhân sự","Nhân sự","Toàn hệ thống"],["Nhân viên Sales B2B","Sales B2B","Toàn hệ thống"],
    ["Trưởng BP Giám sát nội bộ","Giám sát nội bộ","Toàn hệ thống"],["Nhân viên Giám sát nội bộ","Giám sát nội bộ","Toàn hệ thống"]
  ].map(([ten, bp, outlet]) => ({ ten, bp, outlet })),
  duyets: ["CEO","COO","Ban Giám đốc","Giám đốc Khối Dịch vụ","Trưởng phòng Mua hàng","Kế toán trưởng","Trưởng phòng Nhân sự","Marketing Manager","Event Manager","Entertainment Director","Trưởng Bảo trì","Outlet Manager","Trưởng phòng Sales B2B","GM KALÀ KALÀ","OM The 1920's Lounge","OM On The Radio","HR Manager","Training Manager","Trưởng BP Giám sát nội bộ","Purchasing Lead","Marketing Lead","Merchandise Lead","Ent. Director","Music Director OTR","Head Chef & Bar Manager OTR","Bếp trưởng bếp trung tâm","Bếp trưởng KALÀ","Bar trưởng KALÀ","Bar trưởng 1920","Event Executive","Artist Booking Executive","Content & Social Executive","CRM Executive","Chuyên viên khách quốc tế"],
  p: { batDau: "2026-12-14", ketThuc: "2030-12-31", ghiDe: "", csNam: 15, csThang: 7, nguong: 3,
       w: [0.35, 0.25, 0.2, 0.1, 0.1], a: 90, b: 75, c: 60, muctieu: 85, tai: 4, nhac: 8 }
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

/* ===== Phụ thuộc, khối lượng, lặp lại (29/12/2026) ===== */
const isDone = t => t.tt === "Hoàn thành" || !!t.httt;
/* Việc phải xong trước mà chưa xong */
const blockers = (t, byId) => (t.dep || []).map(id => byId.get(id)).filter(x => x && x.tt !== "Hủy" && !isDone(x));
/* Có nối a phải chờ b được không: không được khi b đã chờ a, dù qua việc trung gian */
function depLoops(a, b, byId) {
  const seen = new Set(), go = id => { if (id === a) return true; if (seen.has(id)) return false; seen.add(id); return (byId.get(id)?.dep || []).some(go); };
  return go(b);
}
/* Việc id bị dời hạn: các việc chờ nó mà bắt đầu trước khi nó xong sẽ được đẩy lùi vừa đủ, giữ nguyên số ngày làm */
function pushPlan(id, byId) {
  const at = new Map(), out = new Map(), get = t => at.get(t.id) || { N: dn(t.bdkh), O: dn(t.dlkh) };
  const q = [id]; let guard = 0;
  while (q.length && guard++ < 5000) {
    const p = byId.get(q.shift()); if (!p) continue; const end = get(p).O; if (end == null) continue;
    for (const t of byId.values()) {
      if (!(t.dep || []).includes(p.id) || t.id === id || isDone(t) || t.tt === "Hủy") continue;
      const c = get(t); if (c.N == null || c.O == null || c.N > end) continue;
      const k = end + 1 - c.N, n = { N: c.N + k, O: c.O + k }; at.set(t.id, n); out.set(t.id, { id: t.id, bdkh: ds(n.N), dlkh: ds(n.O) }); q.push(t.id);
    }
  }
  return [...out.values()];
}
/* Đường găng của một nhóm việc: việc mà trễ một ngày là cả nhóm trễ một ngày. Chỉ tính khi nhóm có khai việc phụ thuộc */
function critical(rows) {
  const R = rows.filter(r => r.d.N != null && r.d.O != null && r.d.sys !== "Hủy"), by = new Map(R.map(r => [r.t.id, r]));
  if (!R.some(r => (r.t.dep || []).some(id => by.has(id)))) return new Set();
  const next = new Map(); for (const r of R) for (const id of r.t.dep || []) if (by.has(id)) next.set(id, (next.get(id) || []).concat(r));
  const end = Math.max(...R.map(r => r.d.O)), LF = new Map();
  const lf = (r, path) => { if (LF.has(r.t.id)) return LF.get(r.t.id); let v = end; for (const x of next.get(r.t.id) || []) if (!path.has(x.t.id)) v = Math.min(v, lf(x, new Set(path).add(x.t.id)) - (x.d.O - x.d.N) - 1); LF.set(r.t.id, v); return v; };
  const linked = r => next.has(r.t.id) || (r.t.dep || []).some(id => by.has(id));
  return new Set(R.filter(r => linked(r) && !isDone(r.t) && lf(r, new Set([r.t.id])) - r.d.O <= 0).map(r => r.t.id));
}
/* Số việc mỗi người phải làm trong từng tuần (thứ Hai đến Chủ nhật). Việc quá hạn chưa xong tính vào tuần này. Dự án không tính vì là mục cha. */
function load(rows, D0, weeks, nameOf) {
  const w0 = D0 - (new Date(D0 * MS).getUTCDay() + 6) % 7, W = [...Array(weeks)].map((_, i) => ({ a: w0 + i * 7, b: w0 + i * 7 + 6 })), M = new Map();
  for (const r of rows) {
    if (r.d.sys === "Hủy" || r.d.Q != null || r.t.cap === "Dự án" || r.d.N == null || r.d.O == null) continue;
    const n = nameOf ? nameOf(r) : r.t.pic || ""; if (!M.has(n)) M.set(n, { n, cells: W.map(() => []), od: 0, all: 0 });
    const m = M.get(n); m.all++; if (r.d.O < D0) m.od++;
    W.forEach((w, i) => { if (r.d.N <= w.b && r.d.O >= w.a || i === 0 && r.d.O < w.a) m.cells[i].push(r); });
  }
  return { W, rows: [...M.values()].sort((a, b) => Math.max(...b.cells.map(c => c.length)) - Math.max(...a.cells.map(c => c.length)) || b.all - a.all) };
}
const LAP = { tuan: "Hằng tuần", thang: "Hằng tháng", quy: "Hằng quý" };
/* Ngày của lần lặp kế tiếp: lùi đến kỳ đầu tiên chưa quá hạn, ngày cuối tháng không tràn sang tháng sau */
function nextDates(t, D0) {
  const N = dn(t.bdkh), O = dn(t.dlkh); if (N == null || O == null || !LAP[t.lap]) return null;
  const mv = (n, i) => { if (t.lap === "tuan") return n + 7 * i; const d = new Date(n * MS), m = d.getUTCMonth() + i * (t.lap === "quy" ? 3 : 1), last = new Date(Date.UTC(d.getUTCFullYear(), m + 1, 0)).getUTCDate(); return Date.UTC(d.getUTCFullYear(), m, Math.min(d.getUTCDate(), last)) / MS; };
  let i = 1; while (mv(O, i) < D0 && i < 600) i++;
  return { bdkh: ds(mv(O, i) - (O - N)), dlkh: ds(mv(O, i)) };
}
/* Đổi trạng thái và giữ các trường liên quan khớp nhau */
function setTT(v, tt, today) {
  const was = v.tt; v.tt = tt;
  if (tt === "Hoàn thành") { v.httt = v.httt || today; v.tien = 1; if (!v.bdtt) v.bdtt = v.bdkh && v.bdkh <= v.httt ? v.bdkh : v.httt; }
  else { v.httt = ""; if (+v.tien === 1 && was === "Hoàn thành") v.tien = .9; if (tt === "Đang xử lý" && !v.bdtt) v.bdtt = today; }
  return v;
}
/* Luỹ kế số việc phải xong theo kế hoạch và số việc đã xong thật */
function curve(rows, D0) {
  const R = rows.filter(r => r.d.sys !== "Hủy" && r.d.O != null); if (R.length < 3) return null;
  const a = Math.min(...R.map(r => Math.min(r.d.O, r.d.Q ?? r.d.O)), D0) - 1, b = Math.max(...R.map(r => r.d.O), D0), step = Math.max(1, Math.ceil((b - a) / 60)), pts = [];
  const at = x => ({ x, kh: R.filter(r => r.d.O <= x).length, tt: x <= D0 ? R.filter(r => r.d.Q != null && r.d.Q <= x).length : null });
  for (let x = a; x < b; x += step) { pts.push(at(x)); if (x < D0 && x + step > D0) pts.push(at(D0)); } pts.push(at(b));
  return { pts, total: R.length, now: at(D0) };
}

root.PMO = { DEF, isDone, blockers, depLoops, pushPlan, critical, load, LAP, nextDates, setTT, curve, dn, ds, todayStr, d0Of, derive, grp, score, waiting, health, projects, kyRange, nextCode, MS };
})(typeof window !== "undefined" ? window : globalThis);
