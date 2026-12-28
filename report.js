/* Báo cáo tuần, tháng: phần tính là hàm thuần (compute), phần vẽ trả về HTML của tờ báo cáo (sheet). */
(function (root) {
const P = root.PMO;
const utc = n => new Date(n * P.MS), dowMon = n => (utc(n).getUTCDay() + 6) % 7;
const p2 = n => String(n).padStart(2, "0");
const dm = n => p2(utc(n).getUTCDate()) + "/" + p2(utc(n).getUTCMonth() + 1);
const dmy = n => dm(n) + "/" + utc(n).getUTCFullYear();
const month0 = (y, m) => Date.UTC(y, m, 1) / P.MS;

/* Tuần từ thứ Hai đến Chủ nhật, đánh số theo ISO; tháng theo dương lịch */
function period(kind, day) {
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
  return dowMon(D0) <= 2 ? D0 - 7 : D0;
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
function compute(tasks, cfg, p, D0) {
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
  const group = (key, names) => names.map(n => { const g = { n, tot: 0 }; for (const [k, rs] of scope) { g[k] = rs.filter(r => r.t[key] === n).length; g.tot += g[k]; } const mine = c.due.filter(r => r.t[key] === n); g.s = P.score(mine, cfg); return g; });
  c.outlets = group("outlet", cfg.outlets.map(o => o.ten)); c.bps = group("bp", cfg.bps.map(b => b.ten));
  c.score = P.score(c.due, cfg);
  const all = scope.flatMap(x => x[1]);
  c.nskh = all.reduce((s, r) => s + (+r.t.nskh || 0), 0); c.cptt = all.reduce((s, r) => s + (+r.t.cptt || 0), 0);
  c.trend = []; for (let q = p, i = 0; i < 6; i++, q = prevOf(q)) { const d = c.live.filter(r => r.d.Q != null && r.d.Q >= q.a && r.d.Q <= q.b); c.trend.unshift({ p: q, ok: d.filter(r => !late(r)).length, late: d.filter(late).length }); }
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

/* ---------- tờ báo cáo ---------- */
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
const bar = g => `<div class="bar4">${KINDS.map(([k, l, col]) => g[k] ? `<i style="flex:${g[k]};background:${col}" title="${l}: ${g[k]}"></i>` : "").join("")}</div>`;
const legend = ks => `<div class="lg">${ks.map(([l, col]) => `<span><i style="background:${col}"></i>${l}</span>`).join("")}</div>`;

function sheet(c, cfg, o = {}) {
  const p = c.p, wk = p.kind === "tuan", ky = wk ? "tuần" : "tháng", max = wk ? 5 : 8, vs = (c.over ? "" : "cả ") + ky + " trước";
  const out = n => cfg.outlets.find(x => x.ten === n) || { ten: n, ma: n, mau: "#50646E" };
  const code = n => { const x = out(n), col = x.ma === "ALL" ? "#50646E" : x.mau; return `<span class="oc" style="background:${esc(col)};color:${inkOn(col)}">${x.ma === "ALL" ? "Chung" : esc(x.ma)}</span>`; };
  const item = (r, right, cls, meta, extra) => `<li>${code(r.t.outlet)}<div><b>${esc(r.t.ten)}</b><span>${esc([r.t.pic || "Chưa có người phụ trách", ...meta].join(", "))}</span>${extra || ""}</div><em class="${cls}">${right}</em></li>`;
  const block = (title, cls, rs, fn, empty) => `<section class="${cls}"><h3>${title}<small>${rs.length} việc</small></h3>${rs.length ? `<ul>${rs.slice(0, max).map(fn).join("")}</ul>${rs.length > max ? `<p class="more">và ${rs.length - max} việc khác</p>` : ""}` : `<p class="more">${empty}</p>`}</section>`;
  const delta = (now, was, good) => { const d = now - was; return !d ? `Bằng ${vs}` : `<b class="${(d > 0) === good ? "up" : "dn"}">${d > 0 ? "Tăng" : "Giảm"} ${Math.abs(d)}</b> so với ${vs}`; };
  const tile = (col, ink, v, l, s) => `<div style="background:${col};color:${ink}"><b>${v}</b><span>${l}</span><small>${s}</small></div>`;
  const outs = c.outlets.filter(g => g.tot), bps = c.bps.filter(g => g.tot).sort((a, b) => b.od - a.od || b.tot - a.tot);
  const tMax = Math.max(1, ...c.trend.map(x => x.ok + x.late)), any = c.trend.some(x => x.ok + x.late);
  const row = (g, lab) => `<div class="gr4"><div class="gl">${lab}</div>${bar(g)}<div class="gn">${g.od ? `<b>${g.od} quá hạn</b>` : ""}<span>${g.done}/${g.tot} xong</span></div></div>`;
  const note = (t, title, cls) => t && t.trim() ? `<section class="${cls}"><h3>${title}</h3><p class="txt">${esc(t.trim())}</p></section>` : "";
  return `<article class="rp">
  <div class="mast"><div class="mt"><span>Kính gửi Chủ tịch</span>${c.sample ? `<span class="smp">Dữ liệu mẫu</span>` : ""}</div>
    <div class="mm"><div><h1>Báo cáo ${p.name}</h1><p class="dt">${dm(p.a)} đến ${dmy(p.b)}${o.scope ? `<br>${esc(o.scope)}` : ""}</p><p class="hl">${headline(c)}</p><p class="hs">${c.due.length ? `${c.due.length} việc đến hạn, ${c.met} việc xong đúng hạn` : `Không có việc đến hạn trong ${ky}`}</p></div>${ring(c.rate)}</div>
  </div>
  <div class="brands">${(o.outlet ? cfg.outlets.filter(x => x.ten === o.outlet) : cfg.outlets.filter(x => x.ma !== "ALL")).map(x => `<span style="background:${esc(x.mau)};color:${inkOn(x.mau)}">${esc(x.ten)}</span>`).join("")}</div>
  <div class="tiles">${tile("#0B8054", "#fff", c.done.length, "Hoàn thành", delta(c.done.length, c.prev.done, true))}${tile("#1C68C6", "#fff", c.run.length, "Đang làm", c.soon.length ? `${c.soon.length} việc sắp bắt đầu` : "Còn trong hạn")}${tile("#D13B27", "#fff", c.od.length, "Quá hạn", delta(c.od.length, c.prev.od, false))}${tile("#FFC83D", "#332400", c.nextDue, `Đến hạn ${ky} tới`, `${dm(c.nx.a)} đến ${dm(c.nx.b)}`)}</div>
  ${note(o.y, "Nhận định", "")}
  ${block("Cần chú ý", "bad", c.od, r => item(r, `Trễ ${r.d.tre} ngày`, "r", ["hạn " + dm(r.d.O), ...(r.t.tienNA ? [] : ["đã làm " + pc(r.d.tienHL)])], r.t.vuong ? `<span class="vm">Vướng: ${esc(r.t.vuong)}</span>` : ""), "Không có việc nào quá hạn.")}
  ${block(`Đã hoàn thành trong ${ky}`, "", c.done, r => { const l = r.d.Q - r.d.O; return item(r, l > 0 ? `Trễ ${l} ngày` : "Đúng hạn", l > 0 ? "y" : "g", ["xong " + dm(r.d.Q)]); }, `Chưa có việc hoàn thành trong ${ky}.`)}
  ${c.total && !(o.outlet && o.bp) ? `<section><h3>Tiến độ công việc</h3>${legend(KINDS.filter(k => c[k[0]].length).map(k => [k[1], k[2]]))}${o.outlet ? "" : `<h4>Theo outlet</h4>` + outs.map(g => row(g, code(g.n) + (out(g.n).ma === "ALL" ? "Toàn hệ thống" : esc(g.n)))).join("")}${o.bp ? "" : `<h4>Theo bộ phận</h4>` + bps.map(g => row(g, esc(g.n))).join("")}</section>` : ""}
  ${!wk && c.score.C ? `<section><h3>Điểm hiệu quả<small>mục tiêu ${cfg.p.muctieu} điểm</small></h3><div class="sc"><b>${n1(c.score.L)}</b><span>Toàn hệ thống<br>Xếp loại ${c.score.M}</span></div>${c.bps.filter(g => g.s.C).sort((a, b) => b.s.L - a.s.L).map(g => `<div class="gr4 s"><div class="gl">${esc(g.n)}</div><div class="sb"><i style="width:${g.s.L}%"></i><s style="left:${cfg.p.muctieu}%"></s></div><div class="gn">${n1(g.s.L)} loại ${g.s.M}</div></div>`).join("")}</section>` : ""}
  ${any ? `<section><h3>Việc hoàn thành 6 ${ky} gần nhất</h3><div class="cols">${c.trend.map(x => { const n = x.ok + x.late; return `<div title="${x.p.name}: ${x.ok} đúng hạn, ${x.late} trễ"><b>${n || ""}</b><div class="cb" style="height:${n / tMax * 70}px">${x.late ? `<i style="flex:${x.late};background:#E3A008"></i>` : ""}${x.ok ? `<i style="flex:${x.ok};background:#0B8054"></i>` : ""}</div><span class="${x.p.a === p.a ? "on" : ""}">${x.p.short}</span></div>`; }).join("")}</div>${legend([["Đúng hạn", "#0B8054"], ["Trễ hạn", "#E3A008"]])}${wk ? `<p class="more">Mốc ngày là thứ Hai đầu tuần.</p>` : ""}</section>` : ""}
  ${!wk && c.nskh ? `<section><h3>Ngân sách các việc trong tháng</h3><div class="bud"><div><span>Kế hoạch</span><b>${money(c.nskh)}</b></div><div><span>Đã chi</span><b>${money(c.cptt)}</b></div><div><span>Đã chi trên kế hoạch</span><b>${pc(c.cptt / c.nskh)}</b></div></div></section>` : ""}
  ${block(`Kế hoạch ${ky} tới`, "", c.next, r => item(r, r.start ? `Bắt đầu ${dm(r.d.N)}` : `Hạn ${dm(r.d.O)}`, r.start ? "b" : "y", r.start ? ["hạn " + dm(r.d.O)] : ["đã làm " + pc(r.d.tienHL)]), `Chưa có việc bắt đầu hoặc đến hạn ${ky} tới.`)}
  ${note(o.d, "Xin ý kiến Chủ tịch", "ask")}
  <footer><span>${o.by ? "Người báo cáo: " + esc(o.by) : ""}</span><span>Số liệu tính đến ${c.over ? "hết " : ""}ngày ${dmy(c.end)}</span></footer></article>`;
}
root.PMOReport = { period, prevOf, nextOf, defaultDay, asOf, compute, headline, sheet, dm, dmy };
})(typeof window !== "undefined" ? window : globalThis);
