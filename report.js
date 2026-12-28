/* Báo cáo ngày, tuần, tháng, năm: phần tính là hàm thuần (compute), phần vẽ trả về HTML của tờ báo cáo (sheet). */
(function (root) {
const P = root.PMO;
const utc = n => new Date(n * P.MS), dowMon = n => (utc(n).getUTCDay() + 6) % 7;
const p2 = n => String(n).padStart(2, "0");
const dm = n => p2(utc(n).getUTCDate()) + "/" + p2(utc(n).getUTCMonth() + 1);
const dmy = n => dm(n) + "/" + utc(n).getUTCFullYear();
const month0 = (y, m) => Date.UTC(y, m, 1) / P.MS;

/* Tuần từ thứ Hai đến Chủ nhật, đánh số theo ISO; tháng theo dương lịch */
const KY = {
  ngay: { l: "Ngày", ky: "ngày", prev: "hôm trước", next: "hôm sau", trend: 7, tl: "7 ngày gần nhất" },
  tuan: { l: "Tuần", ky: "tuần", prev: "tuần trước", next: "tuần tới", trend: 8, tl: "8 tuần gần nhất" },
  thang: { l: "Tháng", ky: "tháng", prev: "tháng trước", next: "tháng tới", trend: 6, tl: "6 tháng gần nhất" },
  nam: { l: "Năm", ky: "năm", prev: "năm trước", next: "năm tới", trend: 12, tl: "theo từng tháng" }
};
function period(kind, day) {
  if (kind === "ngay") return { kind, a: day, b: day, no: utc(day).getUTCDate(), year: utc(day).getUTCFullYear(), name: `ngày ${dmy(day)}`, short: dm(day), file: `ngay_${P.ds(day)}` };
  if (kind === "nam") { const y = utc(day).getUTCFullYear(); return { kind, a: month0(y, 0), b: month0(y + 1, 0) - 1, no: y, year: y, name: `năm ${y}`, short: String(y), file: `nam_${y}` }; }
  if (kind === "thang") {
    const y = utc(day).getUTCFullYear(), m = utc(day).getUTCMonth(), a = month0(y, m), b = month0(y, m + 1) - 1;
    return { kind, a, b, no: m + 1, year: y, name: `tháng ${m + 1}/${y}`, short: `T${m + 1}`, file: `thang_${p2(m + 1)}_${y}` };
  }
  const a = day - dowMon(day), thu = a + 3, year = utc(thu).getUTCFullYear(), no = Math.floor((thu - month0(year, 0)) / 7) + 1;
  return { kind: "tuan", a, b: a + 6, no, year, name: `tuần ${no}`, short: dm(a), file: `tuan_${p2(no)}_${year}` };
}
const prevOf = p => period(p.kind, p.a - 1), nextOf = p => period(p.kind, p.b + 1);
/* Đầu tuần, đầu tháng thường gửi báo cáo của kỳ vừa xong */
function defaultDay(kind, D0) {
  if (kind === "thang") return utc(D0).getUTCDate() <= 7 ? period("thang", D0).a - 1 : D0;
  if (kind === "tuan") return dowMon(D0) <= 2 ? D0 - 7 : D0;
  return D0;
}

/* Việc xong sau ngày chốt thì tại ngày chốt vẫn là chưa xong; tiến độ lúc đó lấy từ nhật ký, không có thì để trống */
function asOf(t, end) {
  const q = P.dn(t.httt);
  if (q == null || q <= end) return t;
  let tien = null;
  for (const l of t.log || []) { const m = /% Tiến độ: (\d+)% → 100%/.exec(l.msg || ""); if (m) tien = +m[1] / 100; }
  return { ...t, httt: "", tt: "Đang xử lý", tien: tien ?? 0, tienNA: tien == null };
}

const byUu = (x, y) => String(x.t.uu).localeCompare(String(y.t.uu));
function core(tasks, cfg, p, D0) {
  const over = D0 > p.b, end = over ? p.b : D0, at = over ? p.b + 1 : D0;
  const live = tasks.map(t => asOf(t, end)).map(t => ({ t, d: P.derive(t, cfg, at) })).filter(r => r.d.sys !== "Hủy" && r.d.N != null && r.d.O != null);
  const done = live.filter(r => r.d.Q != null && r.d.Q >= p.a && r.d.Q <= end);
  const od = live.filter(r => r.d.sys === "Quá hạn");
  const run = live.filter(r => r.d.sys === "Đang xử lý" && r.d.N <= end);
  const soon = live.filter(r => r.d.Q == null && r.d.N > end && r.d.N <= p.b);
  // việc đến hạn đúng ngày đang xem mà chưa xong thì chưa tính là trễ
  const due = live.filter(r => r.d.O >= p.a && r.d.O <= end && (r.d.Q != null || r.d.sys === "Quá hạn"));
  const met = due.filter(r => r.d.Q != null && r.d.Q <= r.d.O).length;
  return { p, over, end, live, done, od, run, soon, due, met, rate: due.length ? met / due.length : null };
}
/* Việc gắn với chức danh đang đăng nhập: phụ trách, duyệt, việc con của các việc đó, hoặc đã từng cập nhật */
function relation(t, me, byId) {
  if (!me) return null;
  if (t.duyet === me && (t.appr || "").startsWith("Chờ")) return "Chờ duyệt";
  if (t.pic === me) return "Phụ trách";
  if (t.duyet === me) return "Người duyệt";
  for (let q = byId.get(t.parent), i = 0; q && i < 9; q = byId.get(q.parent), i++) if (q.pic === me || q.duyet === me) return "Việc con";
  return (t.log || []).some(l => l.by === me) ? "Đã cập nhật" : null;
}
function compute(tasks, cfg, p, D0, o = {}) {
  const c = core(tasks, cfg, p, D0), pv = core(tasks, cfg, prevOf(p), D0), nx = nextOf(p);
  const late = r => r.d.Q > r.d.O;
  c.done.sort((x, y) => byUu(x, y) || y.d.Q - x.d.Q); c.od.sort((x, y) => byUu(x, y) || y.d.tre - x.d.tre);
  c.odNew = c.od.filter(r => r.d.O >= p.a).length;
  c.prev = { done: pv.done.length, od: pv.od.length, rate: pv.rate };
  c.nx = nx;
  c.next = c.live.filter(r => r.d.Q == null && r.d.sys !== "Quá hạn").map(r => ({ ...r, due: r.d.O >= nx.a && r.d.O <= nx.b, start: r.d.N >= nx.a && r.d.N <= nx.b })).filter(r => r.due || r.start)
    .map(r => ({ ...r, day: r.start ? r.d.N : r.d.O })).sort((x, y) => byUu(x, y) || x.day - y.day);
  c.nextDue = c.next.filter(r => r.due).length;
  const scope = [["done", c.done], ["run", c.run], ["soon", c.soon], ["od", c.od]];
  c.total = scope.reduce((s, x) => s + x[1].length, 0);
  c.today = c.live.filter(r => r.d.O === c.end && r.d.Q == null && r.d.sys !== "Quá hạn"); // đến hạn đúng hôm nay, còn đang làm
  c.scope = scope.flatMap(([k, rs]) => rs.map(r => ({ ...r, k })));
  const stat = (g, rs) => {
    for (const [k] of scope) g[k] = 0; for (const r of rs) g[r.k]++; g.tot = rs.length;
    const id = new Set(rs.map(r => r.t.id)), mine = c.due.filter(r => id.has(r.t.id)), lt = rs.filter(r => r.d.tre > 0);
    g.s = P.score(mine, cfg); g.due = mine.length; g.today = c.today.filter(r => id.has(r.t.id)).length; g.met = mine.filter(r => r.d.Q != null && r.d.Q <= r.d.O).length; g.rate = g.due ? g.met / g.due : null;
    g.tre = lt.length ? lt.reduce((x, r) => x + r.d.tre, 0) / lt.length : 0; return g;
  };
  const inBp = (rs, n) => { const g = stat({ n }, rs.filter(r => r.t.bp === n)); g.coop = rs.filter(r => r.t.bp !== n && (r.t.bpph || []).includes(n)).length; return g; };
  c.outlets = cfg.outlets.map(x => { const rs = c.scope.filter(r => r.t.outlet === x.ten), g = stat({ n: x.ten }, rs); g.bps = cfg.bps.map(b => inBp(rs, b.ten)).filter(y => y.tot || y.coop).sort((y, z) => z.od - y.od || z.tot - y.tot); return g; });
  c.bps = cfg.bps.map(b => inBp(c.scope, b.ten));
  const byId = new Map((o.all || tasks).map(t => [t.id, t])), got = new Set(c.scope.map(r => r.t.id));
  const wait = c.live.filter(r => r.d.Q == null && !got.has(r.t.id) && o.me && r.t.duyet === o.me && (r.t.appr || "").startsWith("Chờ")).map(r => ({ ...r, k: "soon" }));
  c.mine = [...c.scope, ...wait].map(r => ({ ...r, rel: relation(r.t, o.me, byId) })).filter(r => r.rel);
  const rank = r => r.rel === "Chờ duyệt" ? 0 : { od: 1, run: 2, soon: 3, done: 4 }[r.k];
  c.mine.sort((x, y) => rank(x) - rank(y) || x.d.O - y.d.O);
  c.score = P.score(c.due, cfg);
  const all = c.scope;
  c.nskh = all.reduce((s, r) => s + (+r.t.nskh || 0), 0); c.cptt = all.reduce((s, r) => s + (+r.t.cptt || 0), 0);
  c.trend = []; for (let q = p.kind === "nam" ? period("thang", p.b) : p, i = 0; i < KY[p.kind].trend; i++, q = prevOf(q)) { const d = c.live.filter(r => r.d.Q != null && r.d.Q >= q.a && r.d.Q <= q.b); c.trend.unshift({ p: q, ok: d.filter(r => !late(r)).length, late: d.filter(late).length }); }
  c.sample = all.concat(c.next).filter(r => r.t.sample).length;
  return c;
}
function headline(c) {
  const d = c.done.length, o = c.od.length;
  if (d && o) return `Xong ${d} việc, còn ${o} việc quá hạn`;
  if (d) return `Xong ${d} việc, không có việc quá hạn`;
  if (o) return `Còn ${o} việc quá hạn cần xử lý`;
  return c.total ? `${c.total} việc đang theo kế hoạch` : "Chưa có việc trong kỳ này";
}

/* ---------- tờ báo cáo: cùng một HTML cho màn hình (bấm được) và cho ảnh; lớp .scr chỉ hiện trên màn hình ---------- */
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pc = v => v == null ? "–" : Math.round(v * 100) + "%";
const n1 = v => (Math.round(v * 10) / 10).toLocaleString("vi-VN");
const money = v => v >= 1e9 ? (Math.round(v / 1e7) / 100).toLocaleString("vi-VN") + " tỷ" : Math.round(v / 1e6).toLocaleString("vi-VN") + " triệu";
const inkOn = hex => { const h = /^#([0-9a-f]{6})/i.exec(hex || ""); if (!h) return "#fff"; const [r, g, b] = [0, 2, 4].map(i => { const v = parseInt(h[1].substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b > .2 ? "#0E2329" : "#fff"; };
const KINDS = [["done", "Hoàn thành", "#0B8054"], ["run", "Đang làm", "#1C68C6"], ["soon", "Sắp bắt đầu", "#A9BAC1"], ["od", "Quá hạn", "#D13B27"]];

function ring(rate) {
  const R = 50, C = 2 * Math.PI * R;
  return `<svg class="ring" viewBox="0 0 124 124" role="img" aria-label="Đúng hạn ${pc(rate)}"><circle cx="62" cy="62" r="${R}" fill="none" stroke="#1C626B" stroke-width="13"/>${rate ? `<circle cx="62" cy="62" r="${R}" fill="none" stroke="#1ED6D3" stroke-width="13" stroke-linecap="${rate < 1 ? "round" : "butt"}" stroke-dasharray="${rate * C} ${C}" transform="rotate(-90 62 62)"/>` : ""}<text x="62" y="66" text-anchor="middle" font-size="28" font-weight="750" fill="#fff">${pc(rate)}</text><text x="62" y="84" text-anchor="middle" font-size="13" fill="#BFE0E3">đúng hạn</text></svg>`;
}
const bar = g => `<span class="bar4">${KINDS.map(([k, l, col]) => g[k] ? `<i style="flex:${g[k]};background:${col}" title="${l}: ${g[k]}"></i>` : "").join("")}</span>`;
const legend = ks => `<div class="lg">${ks.map(([l, col]) => `<span><i style="background:${col}"></i>${l}</span>`).join("")}</div>`;

/* o: outlet, bp, scope, y, d, me, open (Set phần đang mở đủ), drill, acts(t) trả về nút thao tác */
function sheet(c, cfg, o = {}) {
  const p = c.p, K = KY[p.kind], ky = K.ky, big = p.kind === "thang" || p.kind === "nam", max = big ? 8 : 5, open = o.open || new Set(), acts = o.acts || (() => "");
  const out = n => cfg.outlets.find(x => x.ten === n) || { ten: n, ma: n, mau: "#50646E" };
  const ocol = n => { const x = out(n); return x.ma === "ALL" ? "#50646E" : x.mau; };
  const code = n => { const x = out(n), col = ocol(n); return `<span class="oc" style="background:${esc(col)};color:${inkOn(col)}">${x.ma === "ALL" ? "Chung" : esc(x.ma)}</span>`; };
  const prog = r => r.t.tienNA ? "" : "đã làm " + pc(r.d.tienHL);
  const item = (r, right, cls, meta, extra, rel) => `<li>${code(r.t.outlet)}<div class="tb"><button class="o" data-open="${esc(r.t.id)}">${esc(r.t.ten)}</button><span>${rel ? `<b class="rl">${rel}</b>, ` : ""}${esc([r.t.pic || "Chưa có người phụ trách", ...meta].filter(Boolean).join(", "))}</span>${extra || ""}${acts(r.t)}</div><em class="${cls}">${right}</em></li>`;
  const state = r => r.k === "od" ? [`Trễ ${r.d.tre} ngày`, "r"] : r.k === "done" ? (r.d.Q > r.d.O ? [`Xong, trễ ${r.d.Q - r.d.O} ngày`, "y"] : ["Xong đúng hạn", "g"]) : r.k === "run" ? [`Hạn ${dm(r.d.O)}`, "b"] : [`Bắt đầu ${dm(r.d.N)}`, "n"];
  const anyItem = r => { const [l, cl] = state(r); return item(r, l, cl, [r.k === "done" ? "xong " + dm(r.d.Q) : prog(r)], r.t.vuong && r.k !== "done" ? `<span class="vm">Vướng: ${esc(r.t.vuong)}</span>` : "", r.rel); };
  const block = (key, title, cls, rs, fn, empty) => { const full = open.has(key), n = full ? rs.length : max; return `<section class="${cls}"><h3>${title}<small>${rs.length} việc</small></h3>${rs.length ? `<ul>${rs.slice(0, n).map(fn).join("")}</ul>${rs.length > max ? `${full ? "" : `<p class="more img">và ${rs.length - max} việc khác</p>`}<button class="xm scr" data-rpx="${key}">${full ? "Thu gọn" : `Xem đủ ${rs.length} việc`}</button>` : ""}` : `<p class="more">${empty}</p>`}</section>`; };
  const delta = (now, was, good) => { const d = now - was; return !d ? `Bằng ${K.prev}` : `<b>${d > 0 ? "Tăng" : "Giảm"} ${Math.abs(d)}</b> so với ${K.prev}`; };
  const drill = (key, rs) => o.drill === key ? `<div class="dr scr">${rs.length ? `<ul>${rs.map(anyItem).join("")}</ul>` : `<p class="more">Không có việc nào.</p>`}</div>` : "";
  const tile = (k, col, ink, v, l, s) => `<button class="tl4" data-drill="${k}" aria-expanded="${o.drill === k}" style="background:${col};color:${ink}"><b>${v}</b><span>${l}</span><small>${s}</small></button>`;
  const by = k => c.scope.filter(r => r.k === k), nextDue = c.next.filter(r => r.due).map(r => ({ ...r, k: "run" }));
  const tiles = [["done", by("done")], ["run", by("run")], ["od", by("od")], ["next", nextDue]];
  const cnt = g => `<span class="gn">${g.od ? `<b>${g.od} quá hạn</b>` : ""}<span>${g.done}/${g.tot} xong</span></span>`;
  const outs = c.outlets.filter(g => g.tot), bps = c.bps.filter(g => g.tot || g.coop).sort((a, b) => b.od - a.od || b.tot - a.tot);
  const bprow = (g, on, extra) => { const key = `g:${on}|${g.n}`; return `<button class="gr4${extra ? " x" : ""}" data-drill="${esc(key)}" aria-expanded="${o.drill === key}"><span class="gl">${esc(g.n)}</span>${g.tot ? bar(g) + cnt(g) : `<span class="cp">Phối hợp ${g.coop} việc</span>`}${extra || ""}</button>${drill(key, c.scope.filter(r => (!on || r.t.outlet === on) && (r.t.bp === g.n || !g.tot && (r.t.bpph || []).includes(g.n))))}`; };
  const ocard = g => { const col = ocol(g.n); return `<div class="ot"><div class="oh" style="background:${esc(col)};color:${inkOn(col)}"><b>${esc(g.n)}</b><span>${g.rate == null ? g.today ? `${g.today} việc hạn chót hôm nay` : `Không có việc đến hạn trong ${ky}` : `<strong>${pc(g.rate)}</strong> đúng hạn`}</span></div><div class="os"><span><b>${g.done}/${g.tot}</b> việc xong</span><span${g.od ? ' class="bd"' : ""}><b>${g.od}</b> quá hạn</span><span><b>${g.tre ? n1(g.tre) : 0}</b> ngày trễ bình quân</span></div>${g.bps.map(b => bprow(b, g.n)).join("")}</div>`; };
  const tMax = Math.max(1, ...c.trend.map(x => x.ok + x.late)), any = c.trend.some(x => x.ok + x.late);
  const note = (t, title, cls) => t && t.trim() ? `<section class="wd ${cls}"><h3>${title}</h3><p class="txt">${esc(t.trim())}</p></section>` : "";
  const pair = c.done.length && c.next.length ? "" : "wd"; // một bên trống thì xếp trọn hàng, tránh ô trắng
  const nm = k => c.mine.filter(k).length, sum = [[nm(r => r.rel === "Chờ duyệt"), "chờ duyệt"], [nm(r => r.k === "od"), "quá hạn"], [nm(r => r.k === "run"), "đang làm"], [nm(r => r.k === "done"), "đã xong"]].filter(x => x[0]);
  const mine = !o.me ? `<section class="scr"><h3>Việc của tôi</h3><p class="more">Tài khoản chưa có chức danh nên chưa lọc được việc liên quan. Chọn chức danh ở góc phải phía trên, hoặc gán trong Cài đặt, mục Người dùng.</p></section>`
    : c.mine.length ? block("mine", `Việc của ${esc(o.me)}`, "me4", c.mine, anyItem).replace("<ul>", `<p class="ms">${sum.map(x => `<span><b>${x[0]}</b> ${x[1]}</span>`).join("")}</p><ul>`)
    : `<section class="me4 scr"><h3>Việc của ${esc(o.me)}</h3><p class="more">Trong ${ky} này không có việc nào do chức danh này phụ trách hoặc phê duyệt.</p></section>`;
  return `<article class="rp">
  <div class="mast"><div class="mm"><div><h1>Báo cáo ${p.name}</h1><p class="dt">${p.kind === "ngay" ? ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"][dowMon(p.a)] : `${dm(p.a)} đến ${dmy(p.b)}`}${o.scope ? `, ${esc(o.scope)}` : ""}${c.sample ? ` <span class="smp">Dữ liệu mẫu</span>` : ""}</p><p class="hl">${headline(c)}</p><p class="hs">${c.due.length || c.today.length ? `${c.due.length + c.today.length} việc đến hạn, ${c.met} việc xong đúng hạn${c.today.length ? `, ${c.today.length} việc hạn chót hôm nay` : ""}` : `Không có việc đến hạn trong ${ky}`}</p></div>${ring(c.rate)}</div>
  <div class="tiles">${tile("done", "#0B8054", "#fff", c.done.length, "Hoàn thành", delta(c.done.length, c.prev.done))}${tile("run", "#1C68C6", "#fff", c.run.length, "Đang làm", c.soon.length ? `${c.soon.length} việc sắp bắt đầu` : "Còn trong hạn")}${tile("od", "#D13B27", "#fff", c.od.length, "Quá hạn", delta(c.od.length, c.prev.od))}${tile("next", "#FFC83D", "#332400", c.nextDue, `Đến hạn ${K.next}`, p.kind === "ngay" ? dm(c.nx.a) : `${dm(c.nx.a)} đến ${dm(c.nx.b)}`)}</div></div>
  ${tiles.map(([k, rs]) => drill(k, rs)).join("")}
  <div class="gd">
  ${note(o.y, "Nhận định", "")}
  ${mine}
  ${block("od", "Quá hạn, cần xử lý", c.mine.length ? "bad" : "bad wd", c.od, r => item(r, `Trễ ${r.d.tre} ngày`, "r", ["hạn " + dm(r.d.O), prog(r)], r.t.vuong ? `<span class="vm">Vướng: ${esc(r.t.vuong)}</span>` : ""), "Không có việc nào quá hạn.")}
  ${outs.length ? `<section class="wd"><h3>Hiệu quả theo outlet và bộ phận liên quan</h3>${legend(KINDS.filter(k => c[k[0]].length).map(k => [k[1], k[2]]))}<div class="ots">${outs.map(ocard).join("")}</div></section>` : ""}
  ${bps.length && !o.bp && !o.outlet ? `<section class="${any ? "" : "wd"}"><h3>Hiệu quả theo bộ phận<small>điểm mục tiêu ${cfg.p.muctieu}</small></h3>${bps.map(g => bprow(g, "", `<span class="pt">${g.s.C ? `<b>${n1(g.s.L)}</b> loại ${g.s.M}` : "Chưa có điểm"}</span>`)).join("")}</section>` : ""}
  ${any ? `<section class="${bps.length && !o.bp && !o.outlet ? "" : "wd"}"><h3>Việc hoàn thành ${K.tl}</h3><div class="cols" style="grid-template-columns:repeat(${c.trend.length},1fr)">${c.trend.map(x => { const n = x.ok + x.late; return `<div title="${x.p.name}: ${x.ok} đúng hạn, ${x.late} trễ"><b>${n || ""}</b><div class="cb" style="height:${n / tMax * 84}px">${x.late ? `<i style="flex:${x.late};background:#E3A008"></i>` : ""}${x.ok ? `<i style="flex:${x.ok};background:#0B8054"></i>` : ""}</div><span class="${x.p.a === p.a && p.kind !== "nam" ? "on" : ""}">${x.p.short}</span></div>`; }).join("")}</div>${legend([["Đúng hạn", "#0B8054"], ["Trễ hạn", "#E3A008"]])}${p.kind === "tuan" ? `<p class="more">Mốc ngày là thứ Hai đầu tuần.</p>` : ""}
    ${big && c.nskh ? `<h3 class="h2nd">Ngân sách các việc trong ${ky}</h3><div class="bud"><div><span>Kế hoạch</span><b>${money(c.nskh)}</b></div><div><span>Đã chi</span><b>${money(c.cptt)}</b></div><div><span>Tỷ lệ đã chi</span><b>${pc(c.cptt / c.nskh)}</b></div></div>` : ""}</section>` : ""}
  ${block("done", `Đã hoàn thành trong ${ky}`, pair, c.done, r => { const l = r.d.Q - r.d.O; return item(r, l > 0 ? `Trễ ${l} ngày` : "Đúng hạn", l > 0 ? "y" : "g", ["xong " + dm(r.d.Q)]); }, `Chưa có việc hoàn thành trong ${ky}.`)}
  ${block("next", `Kế hoạch ${K.next}`, pair, c.next, r => item(r, r.start ? `Bắt đầu ${dm(r.d.N)}` : `Hạn ${dm(r.d.O)}`, r.start ? "b" : "y", [r.start ? "hạn " + dm(r.d.O) : prog(r)]), `Chưa có việc bắt đầu hoặc đến hạn ${K.next}.`)}
  ${note(o.d, "Đề xuất, xin ý kiến", "ask")}
  </div>
  <footer><span>${o.me ? "Người báo cáo: " + esc(o.me) : ""}</span><span>Số liệu tính đến ${c.over ? "hết " : ""}ngày ${dmy(c.end)}</span></footer></article>`;
}
root.PMOReport = { KY, period, prevOf, nextOf, defaultDay, asOf, compute, headline, sheet, dm, dmy };
})(typeof window !== "undefined" ? window : globalThis);
