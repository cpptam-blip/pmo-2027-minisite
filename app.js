{
const P = window.PMO;
let CFG = JSON.parse(JSON.stringify(P.DEF));
const TASKS = new Map();
let db = null, usr = null, uid = null, canWrite = true, loaded = false, cfgLoaded = false;
const SELF = !window.claude && !!window.PMO_SUPABASE; let SB = null, ME = null, GATE = false, cfgTab = "danh-muc";
const PERMS = { view: "Xem công việc", create: "Thêm việc, nhập Excel", edit: "Sửa mọi việc", edit_own: "Sửa việc mình phụ trách", approve: "Phê duyệt việc được giao", delete: "Xoá việc", settings: "Sửa tham số và danh mục", users: "Người dùng và vai trò" };
const can = p => canWrite && (!SELF || !!ME && ME.perms.includes(p));
const outOk = o => !SELF || !!ME && (ME.outs.includes("*") || ME.outs.includes(o));
const myOuts = () => CFG.outlets.map(o => o.ten).filter(outOk);
const $ = id => document.getElementById(id);
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fD = s => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";
const fDn = n => n == null ? "" : fD(P.ds(n));
const fM = v => (v === "" || v == null || isNaN(v)) ? "" : Math.round(+v).toLocaleString("vi-VN") + " ₫";
const pc = v => (v === "–" || v == null || isNaN(v)) ? "–" : Math.round(v * 100) + "%";
const n1 = v => (v == null || isNaN(v)) ? "–" : (Math.round(v * 10) / 10).toLocaleString("vi-VN");
const SYS = { ht: "Hoàn thành", dx: "Đang xử lý", qh: "Quá hạn", ct: "Chưa triển khai", huy: "Đã hủy" };
const SC = { ht: "var(--ht)", dx: "var(--dx)", qh: "var(--qh)", ct: "var(--ct)", huy: "var(--huy)" };
const sysCls = s => "s-" + P.grp(s);
const coCls = c => c === "Quá hạn" ? "s-qh" : c === "Sắp đến hạn" ? "s-sd" : "muted";
const ocol = name => (CFG.outlets.find(o => o.ten === name) || {}).mau || "#888";
const ochip = name => `<span class="chip"><i style="background:${esc(ocol(name))}"></i>${esc(name)}</span>`;
const st = Object.assign({ view: "tong-quan", nam: "", thang: "", outlet: "", bp: "", q: "", cv: "all", cvSys: "", cvUu: "", mode: "bang", day: null, hqLoai: "thang", hqNam: null, hqSo: null, pj: "", pjH: "", lim: 300 }, JSON.parse(lsGet("pmo.st") || "{}"));
st.me = lsGet("pmo.me") || "";
if (st.cv !== "loi") st.cv = "all"; // bản cũ có thẻ Việc của tôi, Tôi phê duyệt trong trang này
let D0 = P.d0Of(CFG);

function toast(m) { const t = $("toast"); t.textContent = m; t.style.display = "block"; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = "none", 3200); }
function ask(html, okLabel, onOk) {
  $("mbx").innerHTML = html + `<div class="row" style="margin-top:16px;justify-content:flex-end"><button data-m="no">Thôi</button><button class="pri" data-m="ok">${esc(okLabel)}</button></div>`;
  $("modal").classList.add("open");
  $("mbx").onclick = e => { const b = e.target.closest("[data-m]"); if (!b) return; $("modal").classList.remove("open"); if (b.dataset.m === "ok") onOk(); };
}

/* ---------- dữ liệu ---------- */
function all() { D0 = P.d0Of(CFG); return [...TASKS.values()].map(t => ({ t, d: P.derive(t, CFG, D0) })); }
function byFilter(rs, period = true) {
  return rs.filter(({ t, d }) => (!st.outlet || t.outlet === st.outlet) && (!st.bp || t.bp === st.bp) &&
    (!period || ((!st.nam || d.nam === +st.nam) && (!st.thang || d.thang === +st.thang))));
}
const sortCode = (a, b) => a.t.id.localeCompare(b.t.id);

/* ---------- khung chung ---------- */
function years() { const a = +CFG.p.batDau.slice(0, 4), b = +CFG.p.ketThuc.slice(0, 4), r = []; for (let y = a; y <= b && r.length < 10; y++) r.push(y); return r; }
function opts(list, val, first) { return (first != null ? `<option value="">${esc(first)}</option>` : "") + list.map(x => { const v = typeof x === "object" ? x.v : x, l = typeof x === "object" ? x.l : x; return `<option value="${esc(v)}"${String(v) === String(val) ? " selected" : ""}>${esc(l)}</option>`; }).join(""); }
function fillBar() {
  $("fNam").innerHTML = opts(years(), st.nam, "Toàn kỳ");
  $("fThang").innerHTML = opts([...Array(12)].map((_, i) => ({ v: i + 1, l: "Tháng " + String(i + 1).padStart(2, "0") })), st.thang, "Cả năm");
  $("fOutlet").innerHTML = opts(CFG.outlets.map(o => o.ten), st.outlet, "Mọi outlet");
  $("fBp").innerHTML = opts(CFG.bps.map(b => b.ten), st.bp, "Mọi bộ phận");
  const names = [...new Set([...CFG.duyets, ...CFG.pics.map(p => p.ten)])];
  $("meSel").innerHTML = opts(names, st.me, "Chọn chức danh");
  $("accN").textContent = st.me || "Tài khoản";
  const n = [["fNam", "nam"], ["fThang", "thang"], ["fOutlet", "outlet"], ["fBp", "bp"]].filter(([id, k]) => { $(id).classList.toggle("act", !!st[k]); return st[k]; }).length;
  $("fClr").hidden = !n; $("fTog").textContent = n ? `Bộ lọc (${n})` : "Bộ lọc";
  // chỉ hiện bộ lọc có tác dụng ở màn hình đang mở
  $("fbar").hidden = ["cua-toi", "phe-duyet", "danh-muc"].includes(st.view);
  for (const id of ["fNam", "fThang", "fBp"]) $(id).parentElement.hidden = st.view === "hieu-qua" || ["bao-cao", "du-an"].includes(st.view) && id !== "fBp";
  const ov = !!P.dn(CFG.p.ghiDe);
  $("d0").className = "d0" + (ov ? " ov" : "");
  $("d0").innerHTML = (ov ? "Đang xem theo ngày mốc " : "Ngày mốc ") + "<b>" + fDn(D0) + "</b>";
}
for (const [id, k] of [["fNam", "nam"], ["fThang", "thang"], ["fOutlet", "outlet"], ["fBp", "bp"]]) $(id).addEventListener("change", e => { st[k] = e.target.value; st.lim = 300; save(); render(); });
$("meSel").addEventListener("change", e => { st.me = e.target.value; lsSet("pmo.me", st.me); render(); });
$("fTog").addEventListener("click", e => e.target.setAttribute("aria-expanded", $("fbar").classList.toggle("show")));
document.addEventListener("click", e => { if (!e.target.closest("#acc") || e.target.closest("#acc a")) $("acc").open = false; if (!e.target.closest("#gsBox")) gsClose(); });
document.addEventListener("toggle", e => { if (e.target.id === "dsB") st.det = e.target.open; }, true);
function save() { const { day, pick, rpAt, ...rest } = st; lsSet("pmo.st", JSON.stringify(rest)); window.claude?.hot?.snapshot?.(() => ({ st })); }

const VIEWS = ["tong-quan", "du-an", "cong-viec", "thang", "gantt", "cua-toi", "phe-duyet", "bao-cao", "hieu-qua", "danh-muc"];
/* Mục chính có trang con; địa chỉ cũ (#thang, #gantt, #phe-duyet, #hieu-qua) vẫn mở đúng trang */
const SUBS = { "cong-viec": [["cong-viec", "Bảng", "bang"], ["cong-viec", "Kanban", "kanban"], ["thang", "Lịch"], ["gantt", "Gantt"]], "cua-toi": [["cua-toi", "Việc của tôi"], ["phe-duyet", "Mọi việc chờ duyệt"]], "bao-cao": [["bao-cao", "Báo cáo kỳ"], ["hieu-qua", "Hiệu quả"]] };
const secOf = v => Object.keys(SUBS).find(k => SUBS[k].some(x => x[0] === v)) || v;
function route() { const h = location.hash.slice(1); st.view = VIEWS.includes(h) ? h : "tong-quan"; render(); }
addEventListener("hashchange", route);
function go(v, patch) { Object.assign(st, patch || {}); if (location.hash.slice(1) !== v) location.hash = v; else render(); save(); }

function render() {
  if (SELF && !db && GATE) return;
  document.body.classList.remove("gate");
  if (st.view === "danh-muc" && $("axs") && $("axs").dataset.tab === cfgTab) return fillBar(); // dữ liệu việc đổi thì không vẽ lại bảng đang sửa
  D0 = P.d0Of(CFG);
  if (st.view === "bao-cao" && loaded && /^rp_[yd]$/.test(document.activeElement?.id)) return rpDraw(); // đang gõ thì chỉ vẽ lại tờ báo cáo, không đụng ô nhập
  fillBar();
  const sec = secOf(st.view), subs = SUBS[sec];
  document.querySelectorAll("#nav a").forEach(a => { const on = a.dataset.v === sec; a.classList.toggle("on", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
  $("subn").hidden = !subs;
  if (subs) $("subn").innerHTML = subs.map(([v, l, m]) => { const on = v === st.view && (!m || (st.mode === "kanban" ? "kanban" : "bang") === m); return `<a href="#${v}"${m ? ` data-mode="${m}"` : ""}${on ? ' class="on" aria-current="page"' : ""}>${l}</a>`; }).join("");
  const pend = [...TASKS.values()].filter(t => (t.appr || "").startsWith("Chờ") && (!st.me || t.duyet === st.me)).length;
  $("nApr").hidden = !pend; $("nApr").textContent = pend;
  $("ro").style.display = canWrite ? "none" : "block";
  const f = document.activeElement, fid = f && f.id && $("main").contains(f) ? f.id : null, sel = fid && f.selectionStart;
  const v = { "tong-quan": vTong, "du-an": vDA, "cua-toi": vToi, "thang": vThang, "bao-cao": vRp, "hieu-qua": vHQ, "cong-viec": vCV, "gantt": vGantt, "phe-duyet": vApr, "danh-muc": vCfg }[st.view];
  $("main").innerHTML = (!loaded ? `<p class="msg warn" id="ldmsg">Đang tải dữ liệu dùng chung…</p>` : "") + v();
  if ($("axs")) { $("axs").dataset.tab = cfgTab; ACCESS.settings($("axs"), cfgTab, { sb: SB, app: "pmo", table: "members", me: ME.email, role: ME.role, perms: PERMS, outlets: CFG.outlets.map(o => o.ten), toast, fields: [{ k: "chuc_danh", label: "Chức danh", options: () => [...new Set([...CFG.duyets, ...CFG.pics.map(o => o.ten)])] }, { k: "bo_phan", label: "Bộ phận", empty: "Tất cả", options: () => CFG.bps.map(b => b.ten) }] }); }
  if (fid && $(fid)) { $(fid).focus(); try { $(fid).setSelectionRange(sel, sel); } catch (e) {} }
}

/* ---------- bảng việc dùng chung ---------- */
function list(rs, cols, emptyMsg) {
  if (!rs.length) return `<div class="empty">${esc(emptyMsg || "Không có việc nào")}</div>`;
  const C = {
    uu: ["Ưu tiên", r => esc(r.t.uu)], out: ["Outlet", r => ochip(r.t.outlet)], bp: ["Bộ phận", r => esc(r.t.bp)],
    ten: ["Việc", r => `<span class="nm">${esc(r.t.ten)}</span><span class="id">${esc(r.t.id)}</span>`], pic: ["PIC", r => esc(r.t.pic)], bd: ["Ngày BĐ", r => fD(r.t.bdkh)], dl: ["Deadline", r => fD(r.t.dlkh)],
    tien: ["Tiến độ", r => `<div class="pr"><div class="bar" style="flex:1"><i style="width:${Math.round(r.d.tienHL * 100)}%;background:${SC[P.grp(r.d.sys)]}"></i></div><span>${pc(r.d.tienHL)}</span></div>`],
    sys: ["Trạng thái", r => `<span class="tag ${sysCls(r.d.sys)}">${esc(r.d.sys)}</span>`], tre: ["Trễ (ngày)", r => r.d.tre > 0 ? `<b class="s-qh">${r.d.tre}</b>` : ""],
    vm: ["Vướng mắc / Đề xuất", r => esc(r.t.vuong)]
  };
  cols = ["ten", ...cols.filter(c => c !== "ma" && c !== "ten")];
  return `<div class="scroll tl"><table><thead><tr>${cols.map(c => `<th${c === "tre" ? ' class="n"' : ""}>${C[c][0]}</th>`).join("")}</tr></thead><tbody>${rs.map(r => `<tr class="click" tabindex="0" data-open="${esc(r.t.id)}">${cols.map(c => `<td class="c-${c}${c === "tre" ? " n" : ""}${c === "bd" || c === "dl" ? " nw" : ""}">${C[c][1](r)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function emptyAll() {
  return `<div class="card empty"><h2>Chưa có công việc nào</h2><p>Thêm việc đầu tiên, hoặc nhập từ file Excel PMO Dashboard ở mục Cài đặt.</p><div class="row" style="justify-content:center">${can("create") ? `<button class="pri" data-act="new">Thêm việc</button><button data-go="danh-muc">Nhập Excel</button>` : ""}</div></div>`;
}

/* ---------- TỔNG QUAN ---------- */
const stack = (g, big) => `<div class="stack${big ? " big" : ""}">${Object.keys(SYS).map(k => g[k] ? `<i style="flex:${g[k]};background:${SC[k]}" title="${SYS[k]}: ${g[k]}"></i>` : "").join("")}</div>`;
function distTable(rs, key, names) {
  const rowsH = names.map(n => {
    const g = { ht: 0, dx: 0, qh: 0, ct: 0, huy: 0 }; let sk = 0;
    rs.filter(r => r.t[key] === n).forEach(r => { g[P.grp(r.d.sys)]++; if (r.d.sys === "Sắp triển khai") sk++; });
    const tot = g.ht + g.dx + g.qh + g.ct + g.huy, base = tot - g.huy;
    return { n, g, tot, sk, rate: base ? g.ht / base : null };
  });
  const T = rowsH.reduce((a, r) => { for (const k in r.g) a.g[k] += r.g[k]; a.tot += r.tot; a.sk += r.sk; return a; }, { g: { ht: 0, dx: 0, qh: 0, ct: 0, huy: 0 }, tot: 0, sk: 0 });
  const tb = T.tot - T.g.huy;
  const tr = (r, lab, f) => `<tr${f ? "" : ` class="click" data-flt="${key}" data-val="${esc(r.n)}"`}><td>${lab}</td><td style="min-width:140px">${stack(r.g)}</td>${["ht", "dx", "qh", "ct", "huy"].map(k => `<td class="n">${r.g[k] || ""}</td>`).join("")}<td class="n"><b>${r.tot}</b></td><td class="n">${r.sk || ""}</td><td class="n">${r.rate == null ? "–" : pc(r.rate)}</td></tr>`;
  return `<div class="scroll"><table><thead><tr><th>${key === "outlet" ? "Outlet" : "Bộ phận"}</th><th>Cơ cấu</th><th class="n">Hoàn thành</th><th class="n">Đang xử lý</th><th class="n">Quá hạn</th><th class="n">Chưa làm</th><th class="n">Đã hủy</th><th class="n">Tổng</th><th class="n">Bắt đầu trong ${CFG.p.csNam} ngày</th><th class="n">Tỷ lệ xong</th></tr></thead><tbody>${rowsH.map(r => tr(r, key === "outlet" ? ochip(r.n) : esc(r.n))).join("")}</tbody><tfoot>${tr({ ...T, rate: tb ? T.g.ht / tb : null }, "Tổng cộng", true)}</tfoot></table></div>`;
}
const hl = h => h ? `<span class="hl h-${h.k}">${h.l}</span>` : "";
const money = v => !v ? "" : v >= 1e9 ? (Math.round(v / 1e7) / 100).toLocaleString("vi-VN") + " tỷ" : v >= 1e6 ? (Math.round(v / 1e5) / 10).toLocaleString("vi-VN") + " triệu" : Math.round(v).toLocaleString("vi-VN") + " ₫";
const kpi = (k, l, v, s, at) => `<${at ? "button" : "div"} class="kpi k-${k}"${at ? " " + at : ""}><div class="l">${l}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ""}</${at ? "button" : "div"}>`;
const aprBtns = t => canAprT(t) ? `<div class="ab"><button data-q="ok" data-id="${esc(t.id)}">Duyệt</button><button data-q="no" data-id="${esc(t.id)}">Từ chối</button></div>` : "";
const aprWhat = t => t.dlDX ? `Xin dời hạn đến ${fD(t.dlDX)}` : t.appr;
/* Dòng việc gọn: tên là nút mở hồ sơ, bên phải là một ý chính */
const li = (r, sub, right, extra) => `<li class="ln1"><div class="t"><button class="o" data-open="${esc(r.t.id)}">${esc(r.t.ten)}</button><span>${sub}</span></div>${right || ""}${extra || ""}</li>`;
const box = (h, note, rows, empty, more) => `<section class="card"><h2>${h}${note ? `<small>${note}</small>` : ""}</h2>${rows.length ? `<ul class="lst">${rows.join("")}</ul>${more || ""}` : `<p class="muted" style="margin:0">${empty}</p>`}</section>`;
const daysTo = O => O === D0 ? "Hôm nay" : `Còn ${O - D0} ngày`;

function vTong() {
  if (loaded && !TASKS.size) return `<h1>Tổng quan PMO</h1>` + emptyAll();
  const A = all(), rs = byFilter(A), live = rs.filter(r => r.d.sys !== "Hủy");
  const od = live.filter(r => r.d.sys === "Quá hạn").sort((a, b) => b.d.tre - a.d.tre), done = live.filter(r => r.d.sys.startsWith("Hoàn thành")), dh = done.filter(r => r.d.sys === "Hoàn thành đúng hạn").length;
  const pend = live.filter(P.waiting).sort((a, b) => (b.t.duyet === st.me) - (a.t.duyet === st.me) || a.t.uu.localeCompare(b.t.uu)), p1 = od.filter(r => r.t.uu === "P1").length, base = done.length + od.length;
  const per = st.thang ? "Tháng " + st.thang + (st.nam ? "/" + st.nam : "") : st.nam ? "Năm " + st.nam : "Toàn kỳ";
  const head = !live.length ? "Chưa có việc trong bộ lọc này" : od.length || pend.length ? [od.length && `${od.length} việc quá hạn`, pend.length && `${pend.length} việc chờ quyết định`].filter(Boolean).join(", ") : `Không có việc quá hạn, ${done.length}/${live.length} việc đã xong`;
  const ids = new Set(rs.map(r => r.t.id)), pj = P.projects(A).filter(x => x.h.k !== "xong" && [x.r, ...x.kids].some(r => ids.has(r.t.id)));
  const ot = CFG.outlets.map(o => { const x = live.filter(r => r.t.outlet === o.ten); return { n: o.ten, x, h: P.health(x) }; }).filter(o => o.h);
  const ms = live.filter(r => r.d.Q == null && r.t.cap !== "Đầu việc" && r.d.O >= D0 && r.d.O <= D0 + 30).sort((a, b) => a.d.O - b.d.O);
  return `<h1>${esc(head)}</h1><p class="sub">${esc(per)}, ${esc(st.outlet || "mọi outlet")}, ${esc(st.bp || "mọi bộ phận")}</p>
  <div class="kpis k4">${kpi("gold", "Tỷ lệ đúng hạn", base ? pc(dh / base) : "–", `${dh} trên ${base} việc xong hoặc quá hạn`)}${kpi("qh" + (od.length ? " hot" : ""), "Quá hạn", od.length, p1 ? `${p1} việc P1` : "Không có việc P1", 'data-kpi="qh"')}${kpi("acc", "Chờ quyết định", pend.length, "Duyệt mới hoặc dời hạn", 'data-go="phe-duyet"')}${kpi("ht", "Hoàn thành", `${done.length}<em>/${live.length}</em>`, `${dh} đúng hạn`, 'data-kpi="ht"')}</div>
  <div class="g2">${box("Sức khoẻ theo outlet", "", ot.map(o => `<li class="ln1"><div class="t"><button class="o" data-oh="${esc(o.n)}" data-s="${/trễ,/.test(o.h.why) ? "qh" : ""}">${ochip(o.n)}</button><span>${o.h.why}</span></div>${hl(o.h)}</li>`), "Chưa có việc trong bộ lọc này.")}
  ${box("Cần quyết định", pend.length ? pend.length + " việc" : "", pend.slice(0, 5).map(r => li(r, `${esc(aprWhat(r.t))}, người duyệt: ${esc(r.t.duyet || "chưa chọn")}`, "", aprBtns(r.t))), "Không có việc nào chờ duyệt.", pend.length > 5 ? `<button class="lnk" data-go="phe-duyet">Xem cả ${pend.length} việc</button>` : "")}</div>
  <section class="card"><h2>Dự án trọng điểm<small>${pj.length} dự án, hạng mục đang chạy</small></h2>${pj.length ? pj.slice(0, 6).map(x => pjRow(x)).join("") + `<button class="lnk" data-go="du-an">Xem trang Dự án</button>` : `<p class="muted" style="margin:0">Chưa có dự án nào đang chạy trong bộ lọc này.</p>`}</section>
  <div class="g2">${box("Việc trễ lâu nhất", "", od.slice(0, 5).map(r => li(r, `${esc(r.t.outlet)}, ${esc(r.t.pic || "chưa có PIC")}`, `<b class="r s-qh">Trễ ${r.d.tre} ngày</b>`)), "Không có việc nào quá hạn.", od.length > 5 ? `<button class="lnk" data-kpi="qh">Xem cả ${od.length} việc trễ</button>` : "")}
  ${box("Mốc 30 ngày tới", "dự án và hạng mục", ms.slice(0, 6).map(r => li(r, `${esc(r.t.outlet)}, ${daysTo(r.d.O).toLowerCase()}`, `<b class="r">${fDn(r.d.O).slice(0, 5)}</b>`)), "Không có mốc nào trong 30 ngày tới.")}</div>
  <details class="card more" id="dsB"${st.det ? " open" : ""}><summary>Bảng số liệu theo outlet và bộ phận</summary>${distTable(rs, "outlet", CFG.outlets.map(o => o.ten))}<div style="height:20px"></div>${distTable(rs, "bp", CFG.bps.map(b => b.ten))}</details>`;
}

/* ---------- DỰ ÁN ---------- */
function pjRow(x, full) {
  const { r, h } = x, t = r.t, open = full && st.pj === t.id;
  const pct = Math.round(r.d.tienHL * 100), use = x.plan ? x.spent / x.plan : null;
  return `<article class="pj${open ? " open" : ""}"><div class="pjr"><div class="t"><button class="o" data-pj="${esc(t.id)}"${full ? ` aria-expanded="${open}"` : ""}>${esc(t.ten)}</button><span>${ochip(t.outlet)}${esc(t.pic || "Chưa có PIC")}</span></div>
  <div class="ph">${hl(h)}<span>${h.why}</span></div><div class="pp"><div class="pr"><div class="bar" style="flex:1"><i style="width:${pct}%"></i></div><span>${pct}%</span></div><small>${x.kids.length ? `${x.done}/${x.kids.length} việc con xong` : "Chưa có việc con"}</small></div>
  ${full ? `<div class="pb">${x.plan ? `<b>${money(x.plan)}</b><small${use > 1 ? ' class="s-qh"' : ""}>đã chi ${x.spent ? pc(use) : "0%"}</small>` : x.spent ? `<b>${money(x.spent)}</b><small>đã chi, chưa có kế hoạch</small>` : `<small>Chưa có ngân sách</small>`}</div>` : ""}<div class="pd"><b>${fDn(r.d.O).slice(0, 5) || "–"}</b><small>${r.d.O == null ? "chưa có hạn" : r.d.Q != null ? "đã xong" : r.d.O < D0 ? `trễ ${D0 - r.d.O} ngày` : daysTo(r.d.O).toLowerCase()}</small></div></div>
  ${open ? `<div class="pjd">${t.vuong ? `<p><b>Vướng mắc:</b> ${esc(t.vuong)}</p>` : ""}${x.kids.length ? list([...x.kids].sort((a, b) => (b.d.tre > 0 && b.d.sys === "Quá hạn") - (a.d.tre > 0 && a.d.sys === "Quá hạn") || a.d.O - b.d.O), ["ten", "pic", "uu", "dl", "tien", "sys"]) : `<p class="muted">Dự án này chưa có việc con. Tách thành việc con thì sức khoẻ và tiến độ sẽ sát hơn.</p>`}<div class="row" style="margin-top:12px"><button data-open="${esc(t.id)}">${canEditT(t) ? "Cập nhật dự án" : "Xem hồ sơ dự án"}</button></div></div>` : ""}</article>`;
}
function vDA() {
  if (loaded && !TASKS.size) return `<h1>Dự án</h1>` + emptyAll();
  const L = P.projects(all()).filter(x => { const a = [x.r, ...x.kids]; return (!st.outlet || a.some(r => r.t.outlet === st.outlet)) && (!st.bp || a.some(r => r.t.bp === st.bp)); });
  const n = k => L.filter(x => x.h.k === k).length, show = L.filter(x => st.pjH ? x.h.k === st.pjH : x.h.k !== "xong" || x.r.t.id === st.pj);
  const G = [["Dự án", show.filter(x => x.r.t.cap === "Dự án")], ["Hạng mục", show.filter(x => x.r.t.cap !== "Dự án")]].filter(g => g[1].length);
  const f = (k, c, l, s) => kpi(c, l, n(k), s, `data-pjh="${k}" aria-pressed="${st.pjH === k}"`);
  return `<div class="row"><h1 style="flex:1">${n("do") ? `${n("do")} dự án, hạng mục có nguy cơ` : L.length ? "Không có dự án nào có nguy cơ" : "Dự án"}</h1>${can("create") ? `<button class="pri" data-act="newPj">Thêm dự án</button>` : ""}</div><p class="sub">${esc(st.outlet || "Mọi outlet")}, ${esc(st.bp || "mọi bộ phận")}. Bấm một dòng để xem việc con.</p>
  <div class="kpis k4">${f("do", "qh" + (n("do") ? " hot" : ""), "Nguy cơ", "Có việc P1 đang trễ")}${f("va", "gold", "Cần chú ý", "Có việc trễ hoặc chờ duyệt")}${f("xa", "ht", "Đúng tiến độ", "Không có việc trễ")}${f("xong", "ct", "Đã xong", st.pjH === "xong" ? "Đang xem" : "Bấm để xem")}</div>
  ${G.length ? G.map(([l, x]) => `<section class="card"><h2>${l}<small>${x.length}</small></h2>${x.map(y => pjRow(y, true)).join("")}</section>`).join("") : `<div class="card calm">Không có dự án nào trong nhóm này.</div>`}
  <p class="note">Tiến độ là số người phụ trách tự nhập ở dự án. Ngân sách lấy ở dự án, nếu dự án chưa ghi thì cộng từ việc con.</p>`;
}

/* ---------- VIỆC CỦA TÔI ---------- */
function aprCard(r) {
  const t = r.t;
  return `<div class="card apr"><div><div class="row small muted">${ochip(t.outlet)}<span>${esc(t.id)}</span></div><h2>${esc(t.ten)}</h2><p style="margin:0 0 6px"><b class="s-sd">${esc(aprWhat(t))}</b>, người duyệt là ${esc(t.duyet || "chưa chọn")}</p><div class="small muted">${esc(t.bp)}, ${esc(t.pic || "chưa có PIC")}, ${esc(t.uu)}. Kế hoạch ${fD(t.bdkh)} đến ${fD(t.dlkh)}.${t.lyDo ? " Lý do: " + esc(t.lyDo) : ""}</div></div>
  <div class="row">${canAprT(t) ? `<input id="ly_${esc(t.id)}" aria-label="Ghi chú phê duyệt" placeholder="Ghi chú (bắt buộc khi từ chối)"><button class="pri" data-apr="ok" data-id="${esc(t.id)}">Duyệt</button><button class="dan" data-apr="no" data-id="${esc(t.id)}">Từ chối</button>` : ""}<button class="ghost" data-open="${esc(t.id)}">Xem chi tiết</button></div></div>`;
}
function vToi() {
  if (!st.me) return `<h1>Việc của tôi</h1><div class="card calm">Chưa biết bạn giữ chức danh nào. Chọn chức danh ở menu tài khoản góc trên, hoặc nhờ quản trị gán trong Cài đặt, mục Người dùng.</div>`;
  const byId = TASKS, A = all().filter(r => r.d.sys !== "Hủy").map(r => ({ ...r, rel: R.relation(r.t, st.me, byId) })).filter(r => r.rel);
  const ap = A.filter(r => P.waiting(r) && r.t.duyet === st.me), W = A.filter(r => !ap.includes(r) && r.d.Q == null && r.rel !== "Đã cập nhật").sort((a, b) => a.d.O - b.d.O);
  const G = [["Quá hạn", W.filter(r => r.d.sys === "Quá hạn")], ["Đến hạn trong 7 ngày", W.filter(r => r.d.O >= D0 && r.d.O <= D0 + 7)], ["Đang làm", W.filter(r => r.d.O > D0 + 7 && r.d.N <= D0)], ["Sắp bắt đầu", W.filter(r => r.d.O > D0 + 7 && r.d.N > D0)], ["Thiếu ngày kế hoạch", W.filter(r => r.d.O == null || r.d.O > D0 + 7 && r.d.N == null)]].filter(g => g[1].length);
  const done = A.filter(r => r.d.Q != null && r.d.Q > D0 - 30).length;
  const state = r => r.d.sys === "Quá hạn" ? `<b class="r s-qh">Trễ ${r.d.tre} ngày</b>` : r.d.O == null ? "" : `<b class="r">${r.d.N > D0 ? "Bắt đầu " + dShort(r.d.N) : daysTo(r.d.O)}</b>`;
  return `<h1>${ap.length || W.length ? [ap.length && `${ap.length} việc chờ bạn duyệt`, W.length && `${W.length} việc cần theo dõi`].filter(Boolean).join(", ") : "Bạn không có việc nào đang chờ"}</h1><p class="sub">${esc(st.me)}. Gồm việc bạn phụ trách, việc bạn là người duyệt và việc con của các việc đó${done ? `. ${done} việc đã xong trong 30 ngày qua` : ""}.</p>
  ${ap.map(aprCard).join("")}
  ${G.map(([l, x]) => box(l, x.length + " việc", x.map(r => li(r, `<b class="rl">${r.rel}</b>${esc([r.t.outlet, r.t.pic || "chưa có PIC", r.t.uu, "đã làm " + pc(r.d.tienHL)].join(", "))}${r.t.vuong ? `<br>Vướng: ${esc(r.t.vuong)}` : ""}`, state(r))))).join("")}
  ${!ap.length && !G.length ? `<div class="card calm">Chưa có việc nào giao cho chức danh này. <a href="#cong-viec">Xem toàn bộ công việc</a></div>` : ""}`;
}

/* ---------- TÌM NHANH (không phân biệt dấu) ---------- */
const plain = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
function gsDraw() {
  const q = plain($("gs").value).trim(), w = q.split(/\s+/), hit = s => { const p = plain(s); return w.every(x => p.includes(x)); };
  $("gsr").hidden = !q; if (!q) return;
  const ts = [...TASKS.values()].filter(t => hit(t.ten + " " + t.id)).sort((a, b) => (b.cap === "Dự án") - (a.cap === "Dự án")), who = [...new Set([...TASKS.values()].map(t => t.pic).filter(Boolean))].filter(hit);
  $("gsr").innerHTML = ts.slice(0, 7).map(t => `<button data-open="${esc(t.id)}"><b>${esc(t.ten)}</b><span>${esc([t.cap, t.outlet, t.pic].filter(Boolean).join(", "))}</span></button>`).join("") + who.slice(0, 3).map(p => `<button data-who="${esc(p)}"><b>${esc(p)}</b><span>Xem việc của người này</span></button>`).join("") || `<p>Không tìm thấy việc, dự án hay người nào.</p>`;
}
function gsClose() { $("gsr").hidden = true; $("gs").value = ""; }

/* ---------- THÁNG ---------- */
function vThang() {
  const y = +st.nam || new Date(D0 * P.MS).getUTCFullYear(), m = +st.thang || new Date(D0 * P.MS).getUTCMonth() + 1;
  const a = Date.UTC(y, m - 1, 1) / P.MS, b = Date.UTC(y, m, 0) / P.MS;
  let day = st.day != null && st.day >= a && st.day <= b ? st.day : (D0 >= a && D0 <= b ? D0 : a);
  const base = byFilter(all(), false).filter(r => r.d.N != null && r.d.O != null);
  const mo = base.filter(r => r.d.sys !== "Hủy" && r.d.N <= b && r.d.O >= a);
  const cnt = k => mo.filter(r => P.grp(r.d.sys) === k).length;
  const sk7 = mo.filter(r => r.d.N > D0 && r.d.N <= D0 + (+CFG.p.csThang) && !r.d.sys.startsWith("Hoàn")).length;
  const act = d => mo.filter(r => r.d.N <= d && r.d.O >= d);
  const today = act(day);
  // lịch
  const first = (new Date(a * P.MS).getUTCDay() + 6) % 7; let mx = 1; const cells = [];
  for (let d = a; d <= b; d++) { const n = act(d).length; mx = Math.max(mx, n); cells.push({ d, n, od: mo.some(r => r.d.sys === "Quá hạn" && r.d.O === d), s: mo.filter(r => r.d.N === d).length }); }
  const cal = `<div class="cal">${["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"].map(x => `<div class="h">${x}</div>`).join("")}${"<span></span>".repeat(first)}${cells.map(c => `<button data-day="${c.d}" class="${c.d === day ? "sel" : ""}" style="background:color-mix(in srgb,var(--heat) ${Math.round(c.n / mx * 80) + 6}%,var(--card))" aria-label="Ngày ${fDn(c.d)}: ${c.n} việc"><span class="dd">${new Date(c.d * P.MS).getUTCDate()}${c.s ? `<span class="p"> +${c.s}</span>` : ""}</span><span class="c">${c.n || ""}</span>${c.od ? '<span class="dot"></span>' : ""}</button>`).join("")}</div>`;
  const bpProg = CFG.bps.map(bp => { const r = mo.filter(x => x.t.bp === bp.ten); const v = r.length ? r.reduce((s, x) => s + x.d.tienHL, 0) / r.length : null; return `<div class="hb"><span>${esc(bp.ten)}</span><div class="t">${v != null ? `<i style="width:${v * 100}%;background:var(--heat)"></i>` : ""}</div><b class="n">${v == null ? "–" : pc(v)}</b></div>`; }).join("");
  const matrix = (rs) => `<div class="scroll"><table class="mx"><thead><tr><th>Outlet</th>${CFG.bps.map(x => `<th>${esc(x.ma)}</th>`).join("")}<th>Tổng</th></tr></thead><tbody>${CFG.outlets.map(o => { const r = rs.filter(x => x.t.outlet === o.ten); return `<tr><td>${ochip(o.ten)}</td>${CFG.bps.map(bp => { const n = r.filter(x => x.t.bp === bp.ten).length; return `<td>${n ? `<a href="#cong-viec" data-cell="${esc(o.ten)}|${esc(bp.ten)}">${n}</a>` : ""}</td>`; }).join("")}<td><b>${r.length}</b></td></tr>`; }).join("")}</tbody><tfoot><tr><td>Tổng cộng</td>${CFG.bps.map(bp => `<td>${rs.filter(x => x.t.bp === bp.ten).length || ""}</td>`).join("")}<td>${rs.length}</td></tr></tfoot></table></div>`;
  const wd = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"][(new Date(day * P.MS).getUTCDay() + 6) % 7];
  const byPr = (x, y) => x.t.uu.localeCompare(y.t.uu) || x.d.O - y.d.O;
  const od = base.filter(r => r.d.sys === "Quá hạn").sort((x, y) => y.d.tre - x.d.tre);
  const odAvg = od.length ? od.reduce((s, r) => s + r.d.tre, 0) / od.length : 0;
  return `<h1>Tháng ${String(m).padStart(2, "0")}/${y}: ${mo.length} việc, ${cnt("qh")} quá hạn</h1><p class="sub">Việc có thời gian kế hoạch giao với tháng này · ${esc(st.outlet || "mọi outlet")} · ${esc(st.bp || "mọi bộ phận")}. Đổi tháng ở thanh lọc phía trên.</p>
  <div class="kpis">
    <div class="kpi k-acc"><div class="l">Tổng việc trong tháng</div><div class="v">${mo.length}</div></div>
    <div class="kpi k-ht"><div class="l">Đã hoàn thành</div><div class="v">${cnt("ht")}</div></div>
    <div class="kpi k-dx"><div class="l">Đang xử lý</div><div class="v">${cnt("dx")}</div><div class="s">tính đến ngày mốc</div></div>
    <div class="kpi k-qh"><div class="l">Quá hạn</div><div class="v">${cnt("qh")}</div><div class="s">tính đến ngày mốc</div></div>
    <div class="kpi k-ct"><div class="l">Sắp triển khai ${CFG.p.csThang} ngày</div><div class="v">${sk7}</div></div>
    <div class="kpi k-gold"><div class="l">Việc trong ngày ${fDn(day)}</div><div class="v">${today.length}</div></div>
  </div>
  <div class="two">
    <div class="card"><h2>Lịch công việc</h2>${cal}<p class="note">Số đậm là việc đang chạy, +n là việc bắt đầu, chấm đỏ là ngày có việc quá hạn. Bấm một ngày để xem danh sách bên dưới.</p></div>
    <div class="card"><h2>Tiến độ trung bình theo bộ phận</h2>${bpProg}</div>
  </div>
  ${dayBox(day, wd, a, b, mo.filter(r => r.d.O === day).sort(byPr), mo.filter(r => r.d.N === day && r.d.O !== day).sort(byPr), today.filter(r => r.d.N < day && r.d.O > day).sort(byPr))}
  <div class="card"><h2>Số việc trong tháng theo outlet và bộ phận</h2>${matrix(mo)}</div>
  <div class="card"><h2>Việc trễ hạn</h2><p class="small muted" style="margin:-8px 0 10px">Theo bộ lọc outlet / bộ phận, mọi thời điểm</p>
    <div class="kpis"><div class="kpi k-qh"><div class="l">Số việc đang trễ</div><div class="v">${od.length}</div></div><div class="kpi k-gold"><div class="l">Trễ trung bình</div><div class="v">${n1(odAvg)}</div><div class="s">ngày / việc</div></div><div class="kpi k-ct"><div class="l">Trễ lâu nhất</div><div class="v">${od[0]?.d.tre || 0}</div><div class="s">ngày</div></div><div class="kpi k-qh"><div class="l">Việc P1 đang trễ</div><div class="v">${od.filter(r => r.t.uu === "P1").length}</div></div></div>
    ${matrix(od)}</div>
  ${lateBox(od)}`;
}
/* Một dòng việc: thanh thời gian từ ngày bắt đầu đến hạn, phần tô là tiến độ, vạch đứng là ngày đang xem */
const oTag = n => { const o = CFG.outlets.find(x => x.ten === n) || { ma: n, mau: "#50646E" }; return `<span class="ocd" style="background:${o.ma === "ALL" ? "var(--tCt)" : esc(o.mau)};color:${o.ma === "ALL" ? "#fff" : "#0E2329"}">${o.ma === "ALL" ? "Chung" : esc(o.ma)}</span>`; };
const dShort = n => fDn(n).slice(0, 5);
function dayRow(r, day) {
  const { t, d } = r, k = P.grp(d.sys), at = d.O > d.N ? Math.max(0, Math.min(1, (day - d.N) / (d.O - d.N))) : 1;
  const st1 = d.sys === "Quá hạn" ? `Trễ ${d.tre} ngày` : d.sys.startsWith("Hoàn thành") ? (d.tre > 0 ? `Xong, trễ ${d.tre} ngày` : "Xong đúng hạn") : d.O === D0 ? "Đến hạn hôm nay" : D0 < d.N ? "Chưa bắt đầu" : `Còn ${d.O - D0} ngày`;
  return `<li class="dr1">${oTag(t.outlet)}<div class="t"><button class="o" data-open="${esc(t.id)}">${esc(t.ten)}</button><span>${esc([t.uu, t.bp, t.pic || "Chưa có PIC"].join(", "))}</span></div>
  <div class="tm" title="Tiến độ ${pc(d.tienHL)}"><div class="tk1"><i style="width:${Math.round(d.tienHL * 100)}%;background:${SC[k]}"></i><s style="left:${at * 100}%"></s></div><div class="te"><span>${dShort(d.N)}</span><b>${pc(d.tienHL)}</b><span>${dShort(d.O)}</span></div></div><span class="pl1 p-${k}">${st1}</span></li>`;
}
function dayBox(day, wd, a, b, due, beg, run) {
  const G = [["Đến hạn trong ngày", "k-qh", due], ["Bắt đầu trong ngày", "k-ht", beg], ["Đang làm", "k-dx", run]], has = G.filter(g => g[2].length), no = G.filter(g => !g[2].length).map(g => g[0].toLowerCase());
  const nav = (d, l) => `<button data-day="${d}"${d < a || d > b ? " disabled" : ""}>${l}</button>`;
  return `<section class="dayb"><div class="dh"><div class="dn">${new Date(day * P.MS).getUTCDate()}</div><div class="dt1"><h2>${wd}, ${fDn(day)}</h2><p>${due.length + beg.length + run.length ? `${due.length} việc đến hạn, ${beg.length} việc bắt đầu, ${run.length} việc đang làm` : "Không có việc nào trong ngày này"}</p></div><div class="row">${nav(day - 1, "Ngày trước")}${nav(day + 1, "Ngày sau")}</div></div>
  ${has.map(([l, c, rs]) => `<div class="dg"><h3 class="${c}">${l}<span>${rs.length}</span></h3><ul>${rs.map(r => dayRow(r, day)).join("")}</ul></div>`).join("")}
  ${has.length ? `<p class="note">${no.length ? `Ngày này không có việc ${no.map(x => x.replace(" trong ngày", "")).join(", ")}. ` : ""}Vạch đứng trên thanh là ngày đang xem, phần tô màu là tiến độ.</p>` : ""}</section>`;
}
function lateBox(od) {
  if (!od.length) return `<div class="card calm">Không có việc nào đang trễ.</div>`;
  const mx = od[0].d.tre, G = [["Trễ trên 10 ngày", x => x > 10, "l3"], ["Trễ 5 đến 10 ngày", x => x >= 5 && x <= 10, "l2"], ["Trễ dưới 5 ngày", x => x < 5, "l1"]], show = od.slice(0, 20), nv = od.filter(r => !r.t.vuong).length;
  return `<section class="card late"><div class="lh"><h2>Danh sách việc đang trễ</h2><p>${od.length} việc${nv ? `, ${nv} việc chưa ghi vướng mắc` : ""}</p></div>${G.map(([l, f, c]) => { const rs = show.filter(r => f(r.d.tre)); return rs.length ? `<h3 class="${c}">${l}<span>${od.filter(r => f(r.d.tre)).length} việc</span></h3><ul>${rs.map(({ t, d }) => `<li class="lr ${c}"><div class="ln"><b>${d.tre}</b><span>ngày</span></div><div class="t"><button class="o" data-open="${esc(t.id)}">${esc(t.ten)}</button><span>${oTag(t.outlet)}${esc([t.uu, t.bp].join(", "))}</span><div class="lb1"><i style="width:${d.tre / mx * 100}%"></i></div></div><div class="lw"><span>Phụ trách</span><b>${esc(t.pic || "Chưa có")}</b></div><div class="lw v"><span>Vướng mắc</span>${t.vuong ? `<b>${esc(t.vuong)}</b>` : `<em>Chưa ghi</em>`}</div><div class="lw e"><span>Hạn ${dShort(d.O)}</span><b>${pc(d.tienHL)} xong</b></div></li>`).join("")}</ul>` : ""; }).join("")}${od.length > show.length ? `<button class="lnk" data-kpi="qh">Xem cả ${od.length} việc trễ</button>` : ""}</section>`;
}

/* ---------- HIỆU QUẢ ---------- */
function vHQ() {
  const y0 = new Date(D0 * P.MS).getUTCFullYear();
  const loai = st.hqLoai, nam = +st.hqNam || y0, so = +st.hqSo || (loai === "quy" ? Math.ceil((new Date(D0 * P.MS).getUTCMonth() + 1) / 3) : new Date(D0 * P.MS).getUTCMonth() + 1);
  const rg = P.kyRange(loai, nam, so, CFG, D0);
  const A = all().filter(r => (!st.outlet || r.t.outlet === st.outlet));
  const inR = (rs, g) => g ? rs.filter(r => r.d.O != null && r.d.O >= g[0] && r.d.O <= g[1]) : [];
  const R = inR(A, rg);
  const mk = (key, names) => { const L = names.map(n => ({ n, s: P.score(R.filter(r => r.t[key] === n), CFG) })); const rk = L.filter(x => x.s.C).sort((a, b) => b.s.L - a.s.L); rk.forEach((x, i) => x.rank = i + 1); return L; };
  const B = mk("bp", CFG.bps.map(b => b.ten)), O = mk("outlet", CFG.outlets.map(o => o.ten)), S = P.score(R, CFG);
  const tbl = (L, lab) => `<div class="scroll"><table><thead><tr><th>${lab}</th><th class="n">Tổng đến hạn</th><th class="n">Đã HT</th><th class="n">Tỷ lệ HT</th><th class="n">Đúng hạn</th><th class="n">Quá hạn</th><th class="n">Trễ TB</th><th class="n">Tiến độ TS</th><th class="n">HT P1</th><th class="n">Ngân sách</th><th class="n">Điểm</th><th>Loại</th><th class="n">Hạng</th></tr></thead><tbody>${[...L, { n: "Toàn hệ thống", s: S, tot: 1 }].map(x => { const s = x.s, e = !s.C; return `<tr${x.tot ? ' style="font-weight:700"' : ""}><td>${x.tot || lab === "Bộ phận" ? esc(x.n) : ochip(x.n)}</td><td class="n">${s.C || 0}</td><td class="n">${e ? "–" : s.D}</td><td class="n">${e ? "–" : pc(s.E)}</td><td class="n">${e ? "–" : pc(s.F)}</td><td class="n">${e ? "–" : s.QH}</td><td class="n">${e ? "–" : n1(s.treTB)}</td><td class="n">${e ? "–" : pc(s.tienW)}</td><td class="n">${e ? "–" : pc(s.P1)}</td><td class="n">${e ? "–" : pc(s.NS)}</td><td class="n"><b>${e ? "–" : n1(s.L)}</b></td><td>${e ? "–" : `<span class="tag g-${s.M}" style="border:0">${s.M}</span>`}</td><td class="n">${x.tot ? "–" : x.rank || "–"}</td></tr>`; }).join("")}</tbody></table></div>`;
  const rk = B.filter(x => x.s.C).sort((a, b) => b.s.L - a.s.L), oq = [...O].sort((a, b) => (b.s.QH || 0) - (a.s.QH || 0))[0];
  const tg = +CFG.p.muctieu;
  const bars = B.map(x => `<div class="hb"><span>${esc(x.n)}</span><div class="t">${x.s.C ? `<i style="width:${x.s.L}%;background:${x.s.L >= tg ? "var(--ht)" : x.s.L >= CFG.p.c ? "var(--tGold)" : "var(--qh)"}"></i>` : ""}<s style="left:${tg}%"></s></div><b class="n">${x.s.C ? n1(x.s.L) : "–"}</b></div>`).join("");
  const trend = CFG.bps.map(bp => { const cells = [...Array(12)].map((_, i) => { const g = P.kyRange("thang", nam, i + 1, CFG, D0); const s = P.score(inR(A, g).filter(r => r.t.bp === bp.ten), CFG); return s.C ? `<td class="g-${s.M}">${n1(s.L)}</td>` : "<td></td>"; }); return `<tr><td>${esc(bp.ten)}</td>${cells.join("")}</tr>`; }).join("");
  const ys = years();
  const ytr = [...CFG.bps.map(b => b.ten), null].map(bp => `<tr${bp ? "" : ' style="font-weight:700"'}><td>${esc(bp || "Toàn hệ thống")}</td>${ys.map(yy => { const g = P.kyRange("nam", yy, 0, CFG, D0); const s = P.score(inR(A, g).filter(r => !bp || r.t.bp === bp), CFG); return `<td>${s.C ? pc(s.F) : ""}</td>`; }).join("")}</tr>`).join("");
  const soOpts = loai === "quy" ? [1, 2, 3, 4].map(i => ({ v: i, l: "Quý " + i })) : [...Array(12)].map((_, i) => ({ v: i + 1, l: "Tháng " + (i + 1) }));
  return `<h1>${S.C ? `Điểm toàn hệ thống ${n1(S.L)}, xếp loại ${S.M}` : "Chưa có việc đến hạn trong kỳ này"}</h1><p class="sub">Tính trên việc có deadline trong kỳ, không gồm hủy, cắt tại ngày mốc ${fDn(D0)}. Điểm = ${CFG.p.w.map((w, i) => Math.round(w * 100) + "% " + ["đúng hạn", "hoàn thành", "tiến độ có trọng số", "hoàn thành P1", "tuân thủ ngân sách"][i]).join(" + ")}.</p>
  <div class="row" style="margin-bottom:18px;align-items:end">
    <label class="small muted">Loại kỳ <select id="hqLoai">${opts([{ v: "thang", l: "Tháng" }, { v: "quy", l: "Quý" }, { v: "nam", l: "Năm" }, { v: "toan", l: "Toàn kỳ" }], loai)}</select></label>
    ${loai !== "toan" ? `<label class="small muted">Năm <select id="hqNam">${opts(ys, nam)}</select></label>` : ""}
    ${loai === "thang" || loai === "quy" ? `<label class="small muted">Kỳ <select id="hqSo">${opts(soOpts, so)}</select></label>` : ""}
    <span class="small muted">${rg ? "Từ " + fDn(rg[0]) + " đến " + fDn(rg[1]) : "Kỳ chưa tới ngày mốc"}</span>
  </div>
  <div class="kpis k4">
    <div class="kpi k-acc"><div class="l">Điểm toàn hệ thống</div><div class="v">${S.C ? n1(S.L) : "–"}</div><div class="s">${S.C ? "Xếp loại " + S.M + " · mục tiêu " + tg : ""}</div></div>
    <div class="kpi k-ht"><div class="l">Bộ phận dẫn đầu</div><div class="v t">${rk[0] ? esc(rk[0].n) : "–"}</div><div class="s">${rk[0] ? n1(rk[0].s.L) + " điểm" : ""}</div></div>
    <div class="kpi k-gold"><div class="l">Cần cải thiện</div><div class="v t">${rk.length > 1 ? esc(rk[rk.length - 1].n) : "–"}</div><div class="s">${rk.length > 1 ? n1(rk[rk.length - 1].s.L) + " điểm" : ""}</div></div>
    <div class="kpi k-qh"><div class="l">Outlet nhiều quá hạn nhất</div><div class="v t">${oq && oq.s.QH ? esc(oq.n) : "–"}</div><div class="s">${oq && oq.s.QH ? oq.s.QH + " việc" : ""}</div></div>
  </div>
  <div class="card"><h2>Điểm theo bộ phận</h2>${bars}<p class="note">Vạch dọc là điểm mục tiêu ${tg}. Xếp loại: A ≥ ${CFG.p.a}, B ≥ ${CFG.p.b}, C ≥ ${CFG.p.c}, dưới đó D.</p></div>
  <div class="card"><h2>Hiệu quả theo bộ phận</h2>${tbl(B, "Bộ phận")}</div>
  <div class="card"><h2>Hiệu quả theo outlet</h2>${tbl(O, "Outlet")}</div>
  <div class="card"><h2>Xu hướng điểm 12 tháng năm ${nam}</h2><div class="scroll"><table class="mx"><thead><tr><th>Bộ phận</th>${[...Array(12)].map((_, i) => `<th>T${String(i + 1).padStart(2, "0")}</th>`).join("")}</tr></thead><tbody>${trend}</tbody></table></div></div>
  <div class="card"><h2>Tỷ lệ hoàn thành đúng hạn theo năm</h2><div class="scroll"><table class="mx"><thead><tr><th>Bộ phận</th>${ys.map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${ytr}</tbody></table></div><p class="note">Năm chưa tới ngày mốc để trống. Năm đang diễn ra chỉ tính việc có deadline đến ngày mốc.</p></div>`;
}

/* ---------- BÁO CÁO ---------- */
const R = window.PMOReport, NOTES = new Map(), DRAFT = new Map();
function rpNow() {
  const kind = R.KY[st.rpKind] ? st.rpKind : "tuan", cur = R.period(kind, D0);
  let p = R.period(kind, st.rpAt ? P.dn(st.rpAt) ?? D0 : R.defaultDay(kind, D0)); if (p.a > D0) p = cur;
  const oma = st.outlet && CFG.outlets.find(o => o.ten === st.outlet)?.ma, bma = st.bp && CFG.bps.find(b => b.ten === st.bp)?.ma;
  const key = [kind, P.ds(p.a), oma, bma].filter(Boolean).join("-");
  return { kind, p, cur, key, file: ["Bao_cao", p.file, oma, bma].filter(Boolean).join("_") + ".png" };
}
const rpNote = key => DRAFT.get(key) || NOTES.get(key) || {};
const rpOpen = new Set(); let rpDrill = null;
const meName = () => st.me || "";
function rpData(n) { const all = [...TASKS.values()]; return R.compute(all.filter(t => (!st.outlet || t.outlet === st.outlet) && (!st.bp || t.bp === st.bp || (t.bpph || []).includes(st.bp))), CFG, n.p, D0, { me: meName(), all }); }
function rpActs(t0) {
  const t = TASKS.get(t0.id), id = esc(t0.id), b = []; if (!t) return "";
  if ((t.appr || "").startsWith("Chờ") && canAprT(t)) b.push(`<button data-q="ok" data-id="${id}">${t.dlDX ? "Duyệt dời hạn " + fD(t.dlDX).slice(0, 5) : "Duyệt"}</button><button data-q="no" data-id="${id}">Từ chối</button>`);
  if (canEditT(t)) { if (!t.httt && t.tt !== "Hủy" && t.bdkh <= P.ds(D0)) b.push(`<button data-q="done" data-id="${id}">Đã xong</button>`); b.push(`<button data-open="${id}">Cập nhật</button>`); }
  return b.length ? `<div class="ac scr">${b.join("")}</div>` : "";
}
function rpSheet(n, c, img) { const x = rpNote(n.key); return R.sheet(c, CFG, { y: x.y, d: x.d, me: meName(), outlet: st.outlet, bp: st.bp, open: rpOpen, drill: img ? null : rpDrill, acts: img ? null : rpActs, scope: [st.outlet, st.bp && "Bộ phận " + st.bp].filter(Boolean).join(", ") }); }
function rpDraw() { const n = rpNow(); if ($("rpIn")) $("rpIn").innerHTML = rpSheet(n, rpData(n)); }
function vRp() {
  if (loaded && !TASKS.size) return `<h1>Báo cáo</h1>` + emptyAll();
  const n = rpNow(), c = rpData(n), x = rpNote(n.key), dis = can("create") ? "" : " disabled", list = [];
  const cap = p => p.name[0].toUpperCase() + p.name.slice(1) + (n.kind === "tuan" ? `, ${R.dm(p.a)} đến ${R.dmy(p.b)}` : "");
  if (n.kind !== "ngay") { for (let p = n.cur, i = 0; i < { tuan: 26, thang: 18, nam: 4 }[n.kind]; i++, p = R.prevOf(p)) list.push(p); if (!list.some(p => p.a === n.p.a)) list.push(n.p); }
  const nx = R.nextOf(n.p), seg = (k, on, l) => `<button data-act="${k}" aria-pressed="${on}">${l}</button>`;
  return `<div class="row"><h1 style="flex:1 1 200px">Báo cáo</h1><button class="pri" data-act="rpPng">Tải ảnh</button>${canShareRp() ? `<button data-act="rpShare">Chia sẻ ảnh</button>` : ""}<button data-act="rpPrint">In / PDF</button></div>
  <div class="card rpc"><div class="tabs2" role="group" aria-label="Loại báo cáo">${Object.keys(R.KY).map(k => `<button data-rpk="${k}" aria-pressed="${n.kind === k}">${R.KY[k].l}</button>`).join("")}</div>
    <div class="rpn"><button data-rpat="${P.ds(R.prevOf(n.p).a)}">Trước</button>${n.kind === "ngay" ? `<input type="date" id="rpAt" aria-label="Ngày báo cáo" value="${P.ds(n.p.a)}" max="${P.ds(D0)}">` : `<select id="rpAt" aria-label="Kỳ báo cáo">${opts(list.map(p => ({ v: P.ds(p.a), l: cap(p) })), P.ds(n.p.a))}</select>`}<button data-rpat="${P.ds(nx.a)}"${nx.a > D0 ? " disabled" : ""}>Sau</button></div>
    <div class="tabs2" role="group" aria-label="Khổ ảnh">${seg("rpDoc", !st.rpWide, "Ảnh dọc")}${seg("rpNgang", !!st.rpWide, "Ảnh ngang")}</div>
    <button data-act="rpNote" aria-expanded="${!!st.rpNote}">${st.rpNote ? "Đóng phần ghi chú" : x.y || x.d ? "Sửa nhận định, đề xuất" : "Viết nhận định, đề xuất"}</button>
    ${st.rpNote ? `<div class="rpnt"><label>Nhận định<textarea id="rp_y" rows="3" maxlength="900"${dis}>${esc(x.y || "")}</textarea></label><label>Đề xuất, xin ý kiến<textarea id="rp_d" rows="3" maxlength="900"${dis}>${esc(x.d || "")}</textarea></label><p class="note">Lưu riêng cho từng kỳ, người xem PMO đều đọc được. Ô để trống thì không hiện trong báo cáo.</p></div>` : ""}
    ${c.sample ? `<p class="note rpnt">Báo cáo đang có việc mẫu nên có nhãn "Dữ liệu mẫu". Nhãn tự mất khi xoá việc mẫu ở mục Cài đặt.</p>` : ""}
  </div><div class="rpb" id="rpBox"><div id="rpIn">${rpSheet(n, c)}</div></div>`;
}
function rpQuick(id, q) {
  const t = TASKS.get(id); if (!t) return;
  if (q === "ok") return ask(`<h2>Duyệt việc này?</h2><p>${esc(t.ten)}${t.dlDX ? `. Hạn mới: ${fD(t.dlDX)}` : ""}</p>`, "Duyệt", () => approve(id, true));
  if (q === "no") return ask(`<h2>Từ chối việc này?</h2><p>${esc(t.ten)}</p><label class="small">Lý do<input id="ly_${esc(id)}"></label>`, "Từ chối", () => approve(id, false));
  const v = JSON.parse(JSON.stringify(t)), now = P.ds(D0); v.httt = now; if (!v.bdtt) v.bdtt = v.bdkh && v.bdkh <= now ? v.bdkh : now; v.tt = "Hoàn thành"; v.tien = 1;
  if (hardErr(v).length) return openTask(id);
  ask(`<h2>Đánh dấu đã xong?</h2><p>${esc(t.ten)}. Ngày hoàn thành: ${fD(now)}.</p>`, "Đã xong", async () => { addLog(v, diff(t, v).join("; ")); if (await put(v)) toast("Đã cập nhật " + id); });
}
const canShareRp = () => { try { return matchMedia("(pointer:coarse)").matches && !!navigator.canShare?.({ files: [new File(["x"], "x.png", { type: "image/png" })] }); } catch (e) { return false; } };
async function saveRp() {
  if (!db) return;
  for (const [key, x] of [...DRAFT]) {
    try { await db.doc("reports/" + key).set({ y: x.y || "", d: x.d || "", by: st.me || "", updated: Date.now() }); NOTES.set(key, x); if (DRAFT.get(key) === x) DRAFT.delete(key); }
    catch (e) { toast("Không lưu được nội dung nhận định. Ảnh vẫn dùng nội dung đang nhập."); return; }
  }
}
function loadH2I() { return window.htmlToImage ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/html-to-image.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function rpBlob(n, W = st.rpWide ? 1120 : 640) {
  await loadH2I();
  const box = document.createElement("div"); box.className = "rpshot"; box.style.width = W + "px"; box.innerHTML = rpSheet(n, rpData(n), true); document.body.append(box);
  try {
    await document.fonts.ready;
    const el = box.firstElementChild, o = { pixelRatio: W > 640 ? 2 : 2.25, width: W, height: el.offsetHeight, backgroundColor: "#EAF2F4" };
    if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await window.htmlToImage.toBlob(el, o); // Safari nạp font ở lần vẽ đầu, lần sau mới đúng
    const b = await window.htmlToImage.toBlob(el, o); if (!b) throw new Error("empty"); return b;
  } finally { box.remove(); }
}
async function rpExport(btn, share) {
  if (!loaded) return toast("Đang tải dữ liệu, thử lại sau vài giây.");
  const n = rpNow(), t = btn.textContent; btn.disabled = true; btn.textContent = "Đang tạo ảnh…";
  try {
    const b = await rpBlob(n), f = share && new File([b], n.file, { type: "image/png" });
    if (f) await navigator.share({ files: [f] });
    else { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = n.file; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast("Đã tải " + n.file); }
  } catch (e) { if (e?.name !== "AbortError") toast(e?.name === "NotAllowedError" ? "Bấm Chia sẻ ảnh thêm một lần nữa." : "Không tạo được ảnh. Thử lại hoặc dùng In / PDF."); }
  btn.disabled = false; btn.textContent = t;
}

/* ---------- CÔNG VIỆC ---------- */
function cvRows() {
  let rs = byFilter(all());
  const v = st.cv;
  if (v === "loi") rs = rs.filter(r => r.d.loi !== "OK");
  if (st.cvSys) rs = rs.filter(r => st.cvSys === "sd" ? r.d.co === "Sắp đến hạn" : st.cvSys === "sk" ? r.d.sys === "Sắp triển khai" : P.grp(r.d.sys) === st.cvSys);
  if (st.cvUu) rs = rs.filter(r => r.t.uu === st.cvUu);
  const q = (st.q || "").trim().toLowerCase();
  if (q) rs = rs.filter(r => [r.t.id, r.t.ten, r.t.pic, r.t.deliv, r.t.vuong].join(" ").toLowerCase().includes(q));
  // sắp xếp cây: cha rồi con
  const ids = new Set(rs.map(r => r.t.id)), kids = {}, roots = [];
  rs.sort(sortCode).forEach(r => { if (r.t.parent && ids.has(r.t.parent) && r.t.parent !== r.t.id) (kids[r.t.parent] = kids[r.t.parent] || []).push(r); else roots.push(r); });
  const out = [], seen = new Set();
  const walk = (r, dp) => { if (seen.has(r.t.id)) return; seen.add(r.t.id); r.dp = dp; out.push(r); (kids[r.t.id] || []).forEach(k => walk(k, dp + 1)); };
  roots.forEach(r => walk(r, 0)); rs.forEach(r => walk(r, 0));
  return out;
}
function vCV() {
  const rs = cvRows(), err = rs.filter(r => r.d.loi !== "OK").length;
  const tabs = [["all", "Tất cả"], ["loi", "Có lỗi dữ liệu"]];
  const sysF = [{ v: "dx", l: "Đang xử lý" }, { v: "qh", l: "Quá hạn" }, { v: "sd", l: "Sắp đến hạn" }, { v: "sk", l: "Sắp triển khai" }, { v: "ct", l: "Chưa triển khai" }, { v: "ht", l: "Hoàn thành" }, { v: "huy", l: "Hủy" }];
  let body;
  if (loaded && !TASKS.size) body = emptyAll();
  else if (st.mode === "kanban") {
    const cols = ["ct", "dx", "qh", "ht", "huy"];
    body = `<div class="kb">${cols.map(k => { const it = rs.filter(r => P.grp(r.d.sys) === k); return `<div class="col c-k${k}"><div class="hd">${SYS[k]}<span>${it.length}</span></div>${it.slice(0, 80).map(r => `<button class="it" data-open="${esc(r.t.id)}"><span class="small">${ochip(r.t.outlet)}</span><div class="nm" style="margin:4px 0 6px">${esc(r.t.ten)}</div><div class="small muted">${esc(r.t.pic || "Chưa có PIC")}</div><div class="small muted">Hạn ${fD(r.t.dlkh)}, ${esc(r.t.uu)}</div><div class="pr" style="margin-top:6px"><div class="bar" style="flex:1"><i style="width:${Math.round(r.d.tienHL * 100)}%;background:${SC[P.grp(r.d.sys)]}"></i></div><span>${pc(r.d.tienHL)}</span></div></button>`).join("")}</div>`; }).join("")}</div>`;
  } else {
    const show = rs.slice(0, st.lim);
    body = rs.length ? `<div class="scroll tl card pad"><table><thead><tr><th>Việc</th><th>Outlet</th><th>Bộ phận</th><th>PIC</th><th>Ưu tiên</th><th>Bắt đầu</th><th>Deadline</th><th style="min-width:120px">Tiến độ</th><th>Trạng thái</th></tr></thead><tbody>${show.map(r => `<tr class="click" tabindex="0" data-open="${esc(r.t.id)}"><td class="c-ten" style="padding-left:${r.dp * 22}px;min-width:260px"><span class="nm">${esc(r.t.ten)}</span><span class="id">${esc(r.t.id)}${r.dp ? ", việc con" : ""}</span></td><td>${ochip(r.t.outlet)}</td><td>${esc(r.t.bp)}</td><td>${esc(r.t.pic)}</td><td>${esc(r.t.uu)}</td><td class="nw c-bd">${fD(r.t.bdkh)}</td><td class="nw c-dl">${fD(r.t.dlkh)}</td><td class="c-tien"><div class="pr"><div class="bar" style="flex:1"><i style="width:${Math.round(r.d.tienHL * 100)}%;background:${SC[P.grp(r.d.sys)]}"></i></div><span>${pc(r.d.tienHL)}</span></div></td><td><span class="tag ${sysCls(r.d.sys)}">${esc(r.d.sys)}${r.d.tre > 0 ? ", " + r.d.tre + " ngày" : ""}</span>${r.d.co === "Sắp đến hạn" ? `<div class="small s-sd">Sắp đến hạn</div>` : ""}${(r.t.appr || "").startsWith("Chờ") ? `<div class="small s-sd">${esc(r.t.appr)}</div>` : ""}${r.d.loi === "OK" ? "" : `<div class="small s-qh">${esc(r.d.loi)}</div>`}</td></tr>`).join("")}</tbody></table></div>${rs.length > st.lim ? `<div class="row" style="justify-content:center"><button data-act="more">Xem thêm ${Math.min(300, rs.length - st.lim)} việc</button></div>` : ""}` : `<div class="card empty">Không có việc khớp bộ lọc.</div>`;
  }
  return `<div class="row"><h1 style="flex:1">Công việc</h1>${can("create") ? `<button class="pri" data-act="new">Thêm việc</button>` : ""}<button data-act="export">Xuất Excel</button></div>
  <p class="sub">${rs.length} việc${err ? `, <b class="s-qh">${err} việc có lỗi dữ liệu</b>` : ""}</p>
  ${err || st.cv === "loi" ? `<div class="tabs">${tabs.map(([v, l]) => `<button data-cv="${esc(v)}" class="${st.cv === v ? "on" : ""}">${esc(l)}</button>`).join("")}</div>` : ""}
  <div class="row flt" style="margin-bottom:12px"><input id="q" aria-label="Tìm công việc" placeholder="Tìm mã, tên, PIC, vướng mắc…" value="${esc(st.q)}" style="max-width:320px"><select id="cvSys" aria-label="Trạng thái" style="width:auto">${opts(sysF, st.cvSys, "Mọi trạng thái")}</select><select id="cvUu" aria-label="Ưu tiên" style="width:auto">${opts(CFG.uus.map(u => ({ v: u.ma, l: u.ma + " · " + u.mota })), st.cvUu, "Mọi ưu tiên")}</select></div>
  ${body}`;
}

/* ---------- GANTT ---------- */
function vGantt() {
  const y = +st.nam || new Date(D0 * P.MS).getUTCFullYear(), m = +st.thang || new Date(D0 * P.MS).getUTCMonth() + 1;
  const span = st.thang ? 3 : (st.nam ? 12 : 4);
  const a = Date.UTC(y, (st.thang || st.nam ? m : new Date(D0 * P.MS).getUTCMonth() + 1) - 1 - (st.nam && !st.thang ? m - 1 : 0), 1) / P.MS;
  const sY = new Date(a * P.MS).getUTCFullYear(), sM = new Date(a * P.MS).getUTCMonth();
  const b = Date.UTC(sY, sM + span, 0) / P.MS, W = b - a + 1, x = d => Math.max(0, Math.min(100, (d - a) / W * 100));
  const rs = byFilter(all(), false).filter(r => r.d.N != null && r.d.O != null && r.d.N <= b && r.d.O >= a && r.d.sys !== "Hủy")
    .sort((p, q) => p.t.outlet.localeCompare(q.t.outlet) || p.d.N - q.d.N).slice(0, 200);
  const months = [...Array(span)].map((_, i) => { const d = Date.UTC(sY, sM + i, 1) / P.MS; return `<span style="left:${x(d)}%">T${new Date(d * P.MS).getUTCMonth() + 1}/${new Date(d * P.MS).getUTCFullYear()}</span>`; }).join("");
  let last = "";
  const rows = rs.map(r => { const c = ocol(r.t.outlet); const hd = r.t.outlet !== last ? (last = r.t.outlet, `<div class="gr o" style="--o:${esc(c)}"><div class="lb"><b>${ochip(r.t.outlet)}</b></div><div></div></div>`) : "";
    const ae = r.d.Q ?? (r.d.P != null ? Math.min(D0, b) : null);
    return hd + `<div class="gr"><button class="lb" data-open="${esc(r.t.id)}" title="${esc(r.t.id + " " + r.t.ten)}">${esc(r.t.ten)}</button><div class="tr">${D0 >= a && D0 <= b ? `<s class="gn" style="left:${x(D0)}%"></s>` : ""}<i class="pl" style="left:${x(r.d.N)}%;width:${Math.max(.6, x(r.d.O + 1) - x(r.d.N))}%;background:${esc(c)}"></i>${r.d.P != null && ae != null ? `<i class="ac" style="left:${x(r.d.P)}%;width:${Math.max(.6, x(ae + 1) - x(r.d.P))}%;background:${r.d.sys === "Quá hạn" ? "var(--qh)" : "var(--ink)"}"></i>` : ""}</div></div>`; }).join("");
  return `<h1>Gantt ${span} tháng từ T${sM + 1}/${sY}</h1><p class="sub">Thanh trên là kế hoạch, thanh dưới là thực tế và chuyển đỏ khi quá hạn. Vạch đỏ là ngày mốc. Chọn năm, tháng để đổi khoảng thời gian; hiện tối đa 200 việc.</p>
  <div class="card">${rs.length ? `<div class="gr"><div></div><div class="gh">${months}</div></div><div class="gantt">${rows}</div>` : `<div class="empty">Không có việc trong khoảng này.</div>`}</div>`;
}

/* ---------- PHÊ DUYỆT ---------- */
function vApr() {
  const rs = all().filter(P.waiting).sort((a, b) => (b.t.duyet === st.me) - (a.t.duyet === st.me) || sortCode(a, b));
  return `<h1>${rs.length ? rs.length + " việc chờ phê duyệt" : "Không có việc chờ duyệt"}</h1><p class="sub">Của mọi người duyệt, việc chờ bạn duyệt nằm trên cùng.</p>
  ${rs.map(aprCard).join("")}`;
}
async function approve(id, ok) {
  const t0 = TASKS.get(id); if (!t0) return; const note = ($("ly_" + id)?.value || "").trim();
  if (!ok && !note) { toast("Nhập lý do từ chối trước."); return; }
  const t = JSON.parse(JSON.stringify(t0));
  let msg;
  if (t.appr === "Chờ duyệt dời hạn") {
    if (ok) { t.dlGoc = t.dlGoc || t.dlkh; msg = `Duyệt dời deadline ${fD(t.dlkh)} → ${fD(t.dlDX)}`; t.dlkh = t.dlDX; } else msg = `Từ chối dời deadline sang ${fD(t.dlDX)}`;
    t.dlDX = ""; t.appr = "Đã duyệt";
  } else { t.appr = ok ? "Đã duyệt" : "Từ chối"; msg = ok ? "Phê duyệt việc" : "Từ chối việc"; }
  if (note) msg += ": " + note;
  addLog(t, msg); await put(t); toast(msg);
}

/* ---------- CÀI ĐẶT ---------- */
function vCfg() {
  const p = CFG.p, dis = can("settings") ? "" : " disabled";
  const tabs = SELF && can("users") ? `<div class="tabs">${[["danh-muc", "Danh mục"], ["users", "Người dùng"], ["roles", "Vai trò"]].map(([k, l]) => `<button data-cfgtab="${k}" class="${k === cfgTab ? "on" : ""}">${l}</button>`).join("")}</div>` : "";
  if (tabs && cfgTab !== "danh-muc") return `<h1>Cài đặt</h1>${tabs}<div id="axs"></div>`;
  const ta = (id, v, h) => `<label class="w2">${h}<textarea id="${id}" rows="6"${dis}>${esc(v)}</textarea></label>`;
  const nSample = [...TASKS.values()].filter(t => t.sample).length;
  return `<h1>Cài đặt</h1><p class="sub">Thay đổi ở đây áp dụng cho mọi người dùng ngay khi lưu.</p>${tabs}
  <div class="card"><h2>Tham số hệ thống</h2><div class="form">
    <label>Ngày bắt đầu kỳ báo cáo<input type="date" id="p_batDau" value="${esc(p.batDau)}"${dis}></label>
    <label>Ngày kết thúc kỳ báo cáo<input type="date" id="p_ketThuc" value="${esc(p.ketThuc)}"${dis}></label>
    <label>Ngày mốc ghi đè (để trống = hôm nay)<input type="date" id="p_ghiDe" value="${esc(p.ghiDe)}"${dis}></label>
    <label>Cửa sổ sắp triển khai – năm (ngày)<input type="number" id="p_csNam" value="${p.csNam}"${dis}></label>
    <label>Cửa sổ sắp triển khai – tháng (ngày)<input type="number" id="p_csThang" value="${p.csThang}"${dis}></label>
    <label>Ngưỡng cảnh báo sắp đến hạn (ngày)<input type="number" id="p_nguong" value="${p.nguong}"${dis}></label>
    ${["Đúng hạn", "Hoàn thành", "Tiến độ có trọng số", "Hoàn thành P1", "Tuân thủ ngân sách"].map((l, i) => `<label>Trọng số: ${l} (%)<input type="number" id="p_w${i}" value="${Math.round(p.w[i] * 1000) / 10}"${dis}></label>`).join("")}
    <label>Ngưỡng loại A<input type="number" id="p_a" value="${p.a}"${dis}></label><label>Ngưỡng loại B<input type="number" id="p_b" value="${p.b}"${dis}></label><label>Ngưỡng loại C<input type="number" id="p_c" value="${p.c}"${dis}></label><label>Điểm mục tiêu<input type="number" id="p_muctieu" value="${p.muctieu}"${dis}></label>
  </div></div>
  <div class="card"><h2>Danh mục</h2><p class="small muted">Mỗi dòng một mục, các cột cách nhau bằng dấu |. Đổi tên outlet hoặc bộ phận sẽ làm việc cũ mang tên cũ báo LỖI DANH MỤC.</p><div class="form">
    ${ta("c_out", CFG.outlets.map(o => [o.ten, o.ma, o.mau].join(" | ")).join("\n"), "Outlet: Tên | Mã | Màu")}
    ${ta("c_bp", CFG.bps.map(o => [o.ten, o.ma, o.truong].join(" | ")).join("\n"), "Bộ phận: Tên | Mã | Trưởng bộ phận")}
    ${ta("c_uu", CFG.uus.map(o => [o.ma, o.mota, o.w].join(" | ")).join("\n"), "Ưu tiên: Mã | Mô tả | Trọng số")}
    ${ta("c_nhom", CFG.nhoms.join("\n"), "Nhóm công việc")}
    ${ta("c_pic", CFG.pics.map(o => [o.ten, o.bp, o.outlet].join(" | ")).join("\n"), "Người phụ trách (PIC): Chức danh hoặc họ tên | Bộ phận | Outlet")}
    ${ta("c_duyet", CFG.duyets.join("\n"), "Người phê duyệt")}
  </div></div>
  <div id="cfgMsg"></div>
  ${can("settings") ? `<div class="row"><button class="pri" data-act="saveCfg">Lưu cài đặt</button></div>` : ""}
  <div class="card" style="margin-top:16px"><h2>Nhập từ Excel</h2><p class="small muted">Chọn file PMO Dashboard (ver11 hoặc cùng cấu trúc). App đọc 12 sheet NL_, dòng 6 trở đi, cột B–W. Việc trùng Mã CV đã có sẽ bỏ qua.</p>${can("create") ? `<input type="file" id="xf" accept=".xlsx,.xlsm" style="max-width:420px">` : ""}<div id="xr"></div></div>
  <div class="card"><h2>Xuất và dọn dữ liệu</h2><div class="row"><button data-act="exportAll">Xuất toàn bộ ra Excel</button>${can("delete") && nSample ? `<button class="dan" data-act="delSample">Xoá ${nSample} việc mẫu</button>` : ""}</div></div>
  <div class="card"><h2>Kiểm thử logic</h2><p class="small muted">Chạy 13 ca nghiệm thu với ngày mốc giả lập 20/12/2026, không đụng dữ liệu thật.</p><button data-act="selftest">Chạy kiểm thử</button><div id="stR"></div></div>`;
}
function parseCfg() {
  const L = id => $(id).value.split("\n").map(s => s.trim()).filter(Boolean), C = s => s.split("|").map(x => x.trim());
  const c = JSON.parse(JSON.stringify(CFG)), p = c.p, num = id => +$(id).value;
  p.batDau = $("p_batDau").value; p.ketThuc = $("p_ketThuc").value; p.ghiDe = $("p_ghiDe").value;
  p.csNam = num("p_csNam"); p.csThang = num("p_csThang"); p.nguong = num("p_nguong");
  p.w = [0, 1, 2, 3, 4].map(i => num("p_w" + i) / 100); p.a = num("p_a"); p.b = num("p_b"); p.c = num("p_c"); p.muctieu = num("p_muctieu");
  c.outlets = L("c_out").map(C).map(([ten, ma, mau]) => ({ ten, ma: ma || ten.slice(0, 4).toUpperCase(), mau: /^#[0-9a-f]{3,8}$/i.test(mau || "") ? mau : "#888888" }));
  c.bps = L("c_bp").map(C).map(([ten, ma, truong]) => ({ ten, ma: ma || ten.slice(0, 3).toUpperCase(), truong: truong || "" }));
  c.uus = L("c_uu").map(C).map(([ma, mota, w]) => ({ ma, mota: mota || "", w: +w || 1 }));
  c.nhoms = L("c_nhom"); c.pics = L("c_pic").map(C).map(([ten, bp, outlet]) => ({ ten, bp: bp || "", outlet: outlet || "" })); c.duyets = L("c_duyet");
  const errs = [];
  if (Math.abs(p.w.reduce((a, b) => a + b, 0) - 1) > 0.0005) errs.push("Tổng 5 trọng số phải bằng 100% (đang là " + Math.round(p.w.reduce((a, b) => a + b, 0) * 1000) / 10 + "%).");
  if (!P.dn(p.batDau) || !P.dn(p.ketThuc) || P.dn(p.ketThuc) < P.dn(p.batDau)) errs.push("Kỳ báo cáo không hợp lệ.");
  if (!(p.a > p.b && p.b > p.c)) errs.push("Ngưỡng phải giảm dần A > B > C.");
  if (!c.outlets.length || !c.bps.length) errs.push("Cần ít nhất 1 outlet và 1 bộ phận.");
  if (new Set(c.outlets.map(o => o.ma)).size !== c.outlets.length || new Set(c.bps.map(o => o.ma)).size !== c.bps.length) errs.push("Mã outlet / bộ phận bị trùng.");
  return { c, errs };
}
function selftest() {
  const cfg = JSON.parse(JSON.stringify(P.DEF)), d0 = P.dn("2026-12-20"), base = { outlet: "KALÀ KALÀ", bp: "Marketing", nhom: "Sự kiện & Show", uu: "P2" };
  const T = o => P.derive({ ...base, ...o }, cfg, d0), out = [];
  const eq = (n, a, b) => out.push([n, JSON.stringify(a) === JSON.stringify(b), JSON.stringify(a)]);
  let d = T({ bdkh: "2026-12-01", dlkh: "2026-12-15" }); eq("Quá hạn 5 ngày, cờ đỏ", [d.sys, d.tre, d.co], ["Quá hạn", 5, "Quá hạn"]);
  d = T({ bdkh: "2026-12-10", dlkh: "2026-12-22" }); eq("Đang xử lý, sắp đến hạn", [d.sys, d.co], ["Đang xử lý", "Sắp đến hạn"]);
  d = T({ bdkh: "2026-12-30", dlkh: "2027-01-10" }); eq("Sắp triển khai", [d.sys, d.co], ["Sắp triển khai", "Bình thường"]);
  d = T({ bdkh: "2027-01-15", dlkh: "2027-01-30" }); eq("Chưa đến hạn", d.sys, "Chưa đến hạn");
  d = T({ bdkh: "2026-12-01", dlkh: "2026-12-15", httt: "2026-12-14", tt: "Hoàn thành" }); eq("Hoàn thành đúng hạn, trễ −1", [d.sys, d.tre, d.dungHan], ["Hoàn thành đúng hạn", -1, 1]);
  d = T({ bdkh: "2026-12-01", dlkh: "2026-12-15", httt: "2026-12-18", tt: "Hoàn thành" }); eq("Hoàn thành trễ 3 ngày", [d.sys, d.tre, d.dungHan], ["Hoàn thành trễ", 3, 0]);
  d = T({ bdkh: "2026-12-01", dlkh: "2026-12-15", tt: "Hủy" }); eq("Hủy không tính trễ", [d.sys, d.tre], ["Hủy", null]);
  d = T({ bdkh: "2026-12-01", dlkh: "2026-12-25", tien: 1, tt: "Đang xử lý" }); eq("100% chưa hoàn thành → LỖI LOGIC", d.loi, "LỖI LOGIC");
  const rows = [{ bdkh: "2026-12-01", dlkh: "2026-12-10", httt: "2026-12-09", tt: "Hoàn thành" }, { bdkh: "2026-12-01", dlkh: "2026-12-10", httt: "2026-12-08", tt: "Hoàn thành" }, { bdkh: "2026-12-01", dlkh: "2026-12-10", httt: "2026-12-12", tt: "Hoàn thành" }, { bdkh: "2026-12-01", dlkh: "2026-12-15", tien: .5 }].map(o => { const t = { ...base, ...o }; return { t, d: P.derive(t, cfg, d0) }; });
  const s = P.score(rows, cfg); eq("Điểm 4 việc = 73,8 loại C", [s.F, s.E, s.L, s.M], [.5, .75, 73.8, "C"]);
  eq("Mã mới không tái sử dụng số đã xoá", P.nextCode("MKT", "KALA", ["MKT-KALA-0001"], 2).code, "MKT-KALA-0003");
  d = T({ bdkh: "2026-12-10", dlkh: "2026-12-05" }); eq("Deadline trước ngày BĐ → LỖI LOGIC", d.loi, "LỖI LOGIC");
  d = T({ bdkh: "", dlkh: "2026-12-05" }); eq("Thiếu ngày BĐ → THIẾU DỮ LIỆU", d.loi, "THIẾU DỮ LIỆU");
  eq("Kỳ tháng 12/2026 cắt tại ngày mốc", P.kyRange("thang", 2026, 12, cfg, d0).map(P.ds), ["2026-12-01", "2026-12-20"]);
  const ok = out.filter(x => x[1]).length;
  $("stR").innerHTML = `<p class="msg ${ok === out.length ? "ok" : "err"}">${ok}/${out.length} ca đạt</p>` + out.map(x => `<div class="small">${x[1] ? '<span class="s-ht">✓</span>' : '<span class="s-qh">✗</span>'} ${esc(x[0])}${x[1] ? "" : " · nhận " + esc(x[2])}</div>`).join("");
}

/* ---------- FORM CÔNG VIỆC ---------- */
const FL = { cap: "Cấp công việc", parent: "Mã cha", outlet: "Outlet", bp: "Bộ phận chủ trì", bpph: "Bộ phận phối hợp", nhom: "Nhóm công việc", ten: "Tên hạng mục", deliv: "Kết quả đầu ra", kpi: "KPI", uu: "Ưu tiên", pic: "PIC", duyet: "Người phê duyệt", bdkh: "Ngày BĐ KH", dlkh: "Deadline KH", bdtt: "Ngày BĐ TT", httt: "Ngày HT TT", tien: "% Tiến độ", tt: "Trạng thái", nskh: "Ngân sách KH", cptt: "Chi phí TT", vuong: "Vướng mắc", link: "Link tài liệu" };
let cur = null, back = null;
function openTask(id, preset) {
  const t = id ? TASKS.get(id) : null;
  if (id && !t) return;
  const v = t ? JSON.parse(JSON.stringify(t)) : Object.assign({ cap: "Đầu việc", outlet: st.outlet, bp: st.bp, uu: "P3", tt: "Chưa bắt đầu", tien: 0, bpph: [] }, preset || {});
  if (!cur) back = document.activeElement;
  cur = { id, v };
  const lockBp = SELF && ME && ME.bp;
  if (!t && lockBp) v.bp = ME.bp;
  if (!t && !outOk(v.outlet)) v.outlet = myOuts().length === 1 ? myOuts()[0] : "";
  const ro = !canEditT(t), dis = ro ? " disabled" : "";
  const roBp = t && canWrite && ro && lockBp && t.bp !== ME.bp;
  const sel = (k, list, first) => `<select id="f_${k}"${dis}>${opts(list, v[k], first)}</select>`;
  const inp = (k, type, extra) => `<input id="f_${k}" type="${type}" value="${esc(v[k] ?? "")}"${extra || ""}${dis}>`;
  const ta = k => `<textarea id="f_${k}" rows="3"${dis}>${esc(v[k] ?? "")}</textarea>`;
  const parents = [...TASKS.values()].filter(x => x.id !== id && x.cap !== "Đầu việc").sort((a, b) => a.id.localeCompare(b.id)).map(x => ({ v: x.id, l: x.id + " · " + x.ten }));
  $("pn").innerHTML = `<div class="row"><h2 style="flex:1;margin:0;font-size:20px">${t ? esc(t.id) : "Thêm công việc"}</h2><button class="ghost" data-act="close" >Đóng</button></div>
  ${t && t.appr ? `<p class="small"><span class="tag ${t.appr === "Đã duyệt" ? "s-ht" : t.appr === "Từ chối" ? "s-qh" : "s-sd"}">${esc(t.appr)}</span>${t.dlDX ? ` · xin dời deadline đến ${fD(t.dlDX)}` : ""}${t.dlGoc ? ` · deadline gốc ${fD(t.dlGoc)}` : ""}</p>` : ""}
  <div id="autoBox"></div><div id="fMsg"></div>
  ${roBp ? `<p class="msg">Việc của bộ phận <b>${esc(t.bp)}</b>. Tài khoản của bạn thuộc bộ phận <b>${esc(ME.bp)}</b> nên chỉ xem được.${CFG.bps.some(b => b.ten === ME.bp) ? "" : ` <b>Lưu ý:</b> "${esc(ME.bp)}" không khớp tên bộ phận nào trong danh mục, nhờ quản trị sửa ở Cài đặt, tab Người dùng.`}</p>` : t && canWrite && !outOk(t.outlet) ? `<p class="msg">Việc của outlet <b>${esc(t.outlet)}</b>. Vai trò <b>${esc(ME.roleName)}</b> chỉ xem được.</p>` : ""}${t && !ro ? `<div class="row" style="margin-bottom:8px"><button data-act="doneToday">Hoàn thành hôm nay</button>${can("create") ? `<button data-act="child">Thêm việc con</button>` : ""}</div>` : ""}
  <div class="form">
    <label class="w2"><span class="req">Tên hạng mục công việc</span><input id="f_ten" maxlength="120" value="${esc(v.ten || "")}" placeholder="Bắt đầu bằng động từ, tối đa 120 ký tự"${dis}></label>
    <label><span class="req">Outlet</span>${sel("outlet", ro ? CFG.outlets.map(o => o.ten) : myOuts(), "Chọn")}</label>
    <label><span class="req">Bộ phận chủ trì</span>${lockBp && !ro ? `<select id="f_bp">${opts([ME.bp], v.bp)}</select>` : sel("bp", CFG.bps.map(o => o.ten), "Chọn")}</label>
    <label><span class="req">Nhóm công việc</span>${sel("nhom", CFG.nhoms, "Chọn")}</label>
    <label><span class="req">Ưu tiên</span>${sel("uu", CFG.uus.map(u => ({ v: u.ma, l: u.ma + " · " + u.mota })), "Chọn")}</label>
    <label>Cấp công việc${sel("cap", CFG.caps)}</label>
    <label>Mã cha${sel("parent", parents, "Không có")}</label>
    <label>Người phụ trách (PIC)${sel("pic", CFG.pics.map(p => p.ten), "Chọn")}</label>
    <label>Người phê duyệt${sel("duyet", CFG.duyets, "Không cần duyệt")}</label>
    <fieldset class="w2" style="border:0;padding:0;margin:0"><legend class="small muted">Bộ phận phối hợp</legend><div class="row" style="gap:6px">${CFG.bps.map(b => `<label class="chk"><input type="checkbox" name="bpph" value="${esc(b.ten)}"${(v.bpph || []).includes(b.ten) ? " checked" : ""}${dis}>${esc(b.ten)}</label>`).join("")}</div></fieldset>
    <div class="sec">Thời gian và tiến độ</div>
    <label><span class="req">Ngày bắt đầu KH</span>${inp("bdkh", "date")}</label>
    <label><span class="req">Deadline KH</span>${inp("dlkh", "date")}</label>
    <label>Ngày bắt đầu TT${inp("bdtt", "date")}</label>
    <label>Ngày hoàn thành TT${inp("httt", "date")}</label>
    <label>% Tiến độ<select id="f_tien"${dis}>${opts([...Array(11)].map((_, i) => ({ v: i / 10, l: i * 10 + "%" })), Math.round((+v.tien || 0) * 10) / 10)}</select></label>
    <label>Trạng thái${sel("tt", CFG.tts)}</label>
    <div class="sec">Kết quả và ngân sách</div>
    <label class="w2">Kết quả đầu ra (Deliverable)${ta("deliv")}</label>
    <label class="w2">KPI đo lường${inp("kpi", "text")}</label>
    <label>Ngân sách KH (VNĐ)${inp("nskh", "number", ' min="0" step="1000"')}</label>
    <label>Chi phí thực tế (VNĐ)${inp("cptt", "number", ' min="0" step="1000"')}</label>
    <label class="w2">Vướng mắc / Đề xuất${ta("vuong")}</label>
    <label class="w2">Link tài liệu (mỗi dòng một link)${ta("link")}</label>
  </div>
  ${(v.link || "").split(/\s+/).filter(u => /^https:\/\//.test(u)).map(u => `<div class="small"><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a></div>`).join("")}
  ${!ro ? `<div class="row" style="margin-top:16px;position:sticky;bottom:0;background:var(--bg);padding:12px 0"><button class="pri" data-act="saveTask">${t ? "Lưu thay đổi" : "Tạo công việc"}</button><button data-act="close">Đóng</button><span class="sp"></span>${t && canDelT(t) ? `<button class="dan" data-act="delTask">Xoá</button>` : ""}</div>` : ""}
  ${t && t.log?.length ? `<div class="sec" style="border:0">Nhật ký thay đổi</div>${[...t.log].reverse().map(l => `<div class="log"><span class="muted">${esc(new Date(l.at).toLocaleString("vi-VN"))} · ${esc(l.by || "")}</span><br>${esc(l.msg)}</div>`).join("")}` : ""}`;
  $("drawer").classList.add("open");
  $("pn").oninput = $("pn").onchange = () => liveCheck();
  liveCheck();
  $("f_ten").focus();
}
function readForm() {
  const v = Object.assign({}, cur.v), g = k => $("f_" + k).value;
  for (const k of ["ten", "outlet", "bp", "nhom", "uu", "cap", "parent", "pic", "duyet", "bdkh", "dlkh", "bdtt", "httt", "tt", "deliv", "kpi", "vuong", "link"]) v[k] = g(k).trim ? g(k).trim() : g(k);
  v.tien = +g("tien"); v.nskh = g("nskh") === "" ? "" : +g("nskh"); v.cptt = g("cptt") === "" ? "" : +g("cptt");
  v.bpph = [...document.querySelectorAll('#pn input[name="bpph"]:checked')].map(o => o.value);
  return v;
}
function hardErr(v) {
  const e = [];
  if (!v.ten) e.push("Nhập tên hạng mục.");
  if (!v.outlet || !v.bp) e.push("Chọn outlet và bộ phận chủ trì.");
  if (!v.bdkh || !v.dlkh) e.push("Nhập ngày bắt đầu KH và deadline KH.");
  if (v.bdkh && v.dlkh && v.dlkh < v.bdkh) e.push("Deadline KH phải từ ngày bắt đầu KH trở đi.");
  if (v.dlkh && v.dlkh > CFG.p.ketThuc) e.push("Deadline vượt ngày kết thúc kỳ báo cáo (" + fD(CFG.p.ketThuc) + ").");
  if (v.httt && v.bdtt && v.httt < v.bdtt) e.push("Ngày hoàn thành TT phải từ ngày bắt đầu TT trở đi.");
  if (v.tt === "Hoàn thành" && !v.httt) e.push("Chọn Hoàn thành thì cần nhập ngày hoàn thành TT.");
  if (v.nskh !== "" && v.nskh < 0 || v.cptt !== "" && v.cptt < 0) e.push("Ngân sách và chi phí phải ≥ 0.");
  return e;
}
function liveCheck() {
  if (!cur) return; const v = readForm(), d = P.derive(v, CFG, D0);
  const f = (l, x) => `<div><span class="muted">${l}</span><b>${x}</b></div>`;
  const code = cur.id || (CFG.bps.find(b => b.ten === v.bp)?.ma || "XXX") + "-" + (CFG.outlets.find(o => o.ten === v.outlet)?.ma || "XXX") + "-…";
  $("autoBox").innerHTML = `<div class="auto">${f("Mã CV", esc(code))}${f("Trạng thái hệ thống", `<span class="${sysCls(d.sys)}">${esc(d.sys)}</span>`)}${f("Cờ", `<span class="${coCls(d.co)}">${esc(d.co)}</span>`)}${f("Số ngày trễ", d.tre ?? "–")}${f("Số ngày KH", d.soNgay ?? "–")}${f("Chênh lệch ngân sách", d.ns == null ? "–" : pc(d.ns))}${f("Kiểm tra", d.loi === "OK" ? '<span class="s-ht">Hợp lệ</span>' : `<span class="s-qh">${esc(d.loi)}</span>`)}</div>`;
  const tips = [];
  if (v.tien === 1 && v.tt !== "Hoàn thành") tips.push(`Tiến độ 100% nhưng chưa ở trạng thái Hoàn thành. <button data-act="doneToday" style="min-height:30px;padding:2px 10px">Đánh dấu hoàn thành hôm nay</button>`);
  if (v.httt && v.tt !== "Hoàn thành") tips.push(`Đã có ngày hoàn thành TT, nên chọn trạng thái Hoàn thành. <button data-act="setDone" style="min-height:30px;padding:2px 10px">Chọn Hoàn thành</button>`);
  $("fMsg").innerHTML = tips.map(x => `<div class="msg warn">${x}</div>`).join("");
}
function diff(a, b) {
  const ch = [];
  for (const k in FL) { const x = JSON.stringify(a[k] ?? ""), y = JSON.stringify(b[k] ?? ""); if (x !== y) { const s = v => k === "tien" ? pc(+v || 0) : /^(bdkh|dlkh|bdtt|httt)$/.test(k) ? fD(v) : Array.isArray(v) ? v.join(", ") : String(v ?? ""); ch.push(FL[k] + ": " + (s(a[k]) || "trống") + " → " + (s(b[k]) || "trống")); } }
  return ch;
}
function canEditT(t) {
  if (!canWrite) return false;
  if (!SELF) return true;
  if (!t) return can("create");
  if (!outOk(t.outlet)) return false;
  if (canAprT(t)) return true;
  return (can("edit") || can("edit_own") && !!ME.cd && t.pic === ME.cd) && (!ME.bp || t.bp === ME.bp);
}
function canAprT(t) { return !SELF ? canWrite : can("approve") && outOk(t.outlet) && !!ME.cd && t.duyet === ME.cd || can("edit") && outOk(t.outlet) && (!ME.bp || t.bp === ME.bp); }
function canDelT(t) { return !SELF ? canWrite : can("delete") && outOk(t.outlet) && (!ME.bp || t.bp === ME.bp); }
function addLog(t, msg) { t.log = (t.log || []).concat([{ at: Date.now(), by: st.me || "Không rõ chức danh", msg: msg.slice(0, 600) }]).slice(-60); }
async function put(t) {
  t.updated = Date.now();
  try { await db.doc("tasks/" + t.id).set(t); return true; }
  catch (e) { if (e && e.code === "invalid_argument") { if (SELF) { toast("Bạn không có quyền sửa việc này."); return false; } canWrite = false; render(); } toast(e && e.code === "quota_exceeded" ? "Bộ nhớ dữ liệu đã đầy, không lưu được." : "Không lưu được (" + (e?.code || "lỗi") + "). Thử lại sau."); return false; }
}
async function newCode(bpMa, outMa) {
  const pair = bpMa + "-" + outMa;
  if (db.nextSeq) { const mx = P.nextCode(bpMa, outMa, [...TASKS.keys()], 0).n - 1; const n = await db.nextSeq(pair, mx); return pair + "-" + String(n).padStart(4, "0"); }
  const ref = db.doc("seq/" + pair), holder = Math.random().toString(36).slice(2);
  for (let i = 0; i < 8; i++) {
    const r = await ref.acquire({ holder, ttlMs: 8000 });
    if (r.acquired) { const s = await ref.get(); const nc = P.nextCode(bpMa, outMa, [...TASKS.keys()], s.exists ? s.data().n : 0); await ref.set({ n: nc.n }); return nc.code; }
    await new Promise(r => setTimeout(r, 600 + Math.random() * 600));
  }
  throw { code: "busy" };
}
async function saveTask() {
  if (!db) { toast("Chưa kết nối được dữ liệu dùng chung."); return; }
  const v = readForm(), e = hardErr(v);
  if (e.length) { $("fMsg").innerHTML = `<div class="msg err">${e.map(esc).join("<br>")}</div>`; return; }
  const btn = document.querySelector('[data-act="saveTask"]'); if (btn) btn.disabled = true;
  try {
    if (!cur.id) {
      const bm = CFG.bps.find(b => b.ten === v.bp).ma, om = CFG.outlets.find(o => o.ten === v.outlet).ma;
      v.id = await newCode(bm, om); v.created = Date.now(); v.appr = v.duyet ? "Chờ duyệt" : ""; v.log = [];
      addLog(v, "Tạo công việc" + (v.duyet ? ", gửi " + v.duyet + " duyệt" : ""));
      if (await put(v)) { toast("Đã tạo " + v.id); closeDrawer(); }
    } else {
      const old = TASKS.get(cur.id) || cur.v; let msg = "";
      if (old.appr === "Đã duyệt" && old.duyet && v.dlkh !== old.dlkh && st.me !== old.duyet) { v.dlDX = v.dlkh; v.dlkh = old.dlkh; v.appr = "Chờ duyệt dời hạn"; msg = "Xin dời deadline " + fD(old.dlkh) + " → " + fD(v.dlDX) + " (chờ " + old.duyet + " duyệt)"; }
      if (old.appr === "Từ chối") v.appr = v.duyet ? "Chờ duyệt" : "";
      const ch = diff(old, v);
      if (!ch.length && !msg) { closeDrawer(); return; }
      addLog(v, [msg, ...ch].filter(Boolean).join("; "));
      if (await put(v)) { toast(msg || "Đã lưu " + v.id); closeDrawer(); }
    }
  } catch (err) { toast(err?.code === "busy" ? "Đang có người tạo việc cùng mã, thử lại sau vài giây." : "Không lưu được."); }
  if (btn) btn.disabled = false;
}
function closeDrawer() {
  $("drawer").classList.remove("open"); cur = null;
  const b = back; back = null; if (!b) return;
  const k = b.dataset?.open || b.dataset?.pick;
  (b.isConnected ? b : k && $("main").querySelector(`[data-open="${CSS.escape(k)}"]`))?.focus();
}

/* ---------- Excel ---------- */
function loadXLSX() { return window.XLSX ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = SELF ? "vendor/xlsx-0.18.5.full.min.js" : "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
const ymd = v => { if (v instanceof Date && !isNaN(v)) return v.getFullYear() + "-" + String(v.getMonth() + 1).padStart(2, "0") + "-" + String(v.getDate()).padStart(2, "0"); if (typeof v === "string") { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v.trim()); if (m) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0"); if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10); } return ""; };
let pending = [];
async function readExcel(file) {
  $("xr").innerHTML = `<p class="muted">Đang đọc file…</p>`;
  try { await loadXLSX(); } catch (e) { $("xr").innerHTML = `<p class="msg err">Không tải được thư viện đọc Excel.</p>`; return; }
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
  const K = ["cap", "parent", "outlet", "bp", "bpph", "nhom", "ten", "deliv", "kpi", "uu", "pic", "duyet", "bdkh", "dlkh", "bdtt", "httt", "tien", "tt", "nskh", "cptt", "vuong", "link"];
  pending = []; const per = [];
  for (const name of wb.SheetNames.filter(n => /^NL_/i.test(n))) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: "" }); let n = 0;
    for (let i = 5; i < rows.length; i++) {
      const r = rows[i]; if (!r || !String(r[7] ?? "").trim()) continue;
      const t = {}; K.forEach((k, j) => t[k] = r[j + 1]);
      for (const k of ["bdkh", "dlkh", "bdtt", "httt"]) t[k] = ymd(t[k]);
      for (const k of ["cap", "parent", "outlet", "bp", "nhom", "ten", "deliv", "kpi", "uu", "pic", "duyet", "tt", "vuong", "link"]) t[k] = String(t[k] ?? "").trim();
      t.bpph = String(t.bpph || "").split(/[,;]/).map(s => s.trim()).filter(Boolean);
      t.tien = t.tien === "" ? 0 : Math.max(0, Math.min(1, +t.tien > 1 ? +t.tien / 100 : +t.tien || 0));
      t.nskh = t.nskh === "" ? "" : +t.nskh || 0; t.cptt = t.cptt === "" ? "" : +t.cptt || 0;
      const a = String(r[0] ?? "").trim(); t.oldId = /^[A-Z0-9]+-[A-Z0-9]+-\d{4}$/.test(a) ? a : "";
      t.sheet = name; pending.push(t); n++;
    }
    per.push(name + ": " + n);
  }
  const dup = pending.filter(t => t.oldId && TASKS.has(t.oldId)).length;
  const bad = pending.filter(t => hardErr({ ...t, tt: t.tt || "" }).length).length;
  $("xr").innerHTML = pending.length ? `<p class="msg ok">Tìm thấy ${pending.length} việc (${esc(per.join(" · "))}).${dup ? " " + dup + " việc trùng mã đã có sẽ bỏ qua." : ""}${bad ? ` ${bad} việc thiếu hoặc sai dữ liệu vẫn được nhập và sẽ hiện ở tab "Có lỗi dữ liệu".` : ""}</p><button class="pri" data-act="doImport">Nhập ${pending.length - dup} việc</button>` : `<p class="msg warn">Không thấy dòng dữ liệu nào trong các sheet NL_.</p>`;
}
async function doImport() {
  const list = pending.filter(t => !(t.oldId && TASKS.has(t.oldId)) && outOk(t.outlet) && (!ME?.bp || t.bp === ME.bp)); let ok = 0;
  const btn = document.querySelector('[data-act="doImport"]'); if (btn) btn.disabled = true;
  for (const t of list) {
    const bm = CFG.bps.find(b => b.ten === t.bp)?.ma || "XXX", om = CFG.outlets.find(o => o.ten === t.outlet)?.ma || "XXX";
    try {
      t.id = t.oldId || await newCode(bm, om); if (!t.oldId) { /* ok */ }
      if (!t.oldId && TASKS.has(t.id)) continue;
      if (t.oldId && db.nextSeq) { /* mã cũ giữ nguyên; next_seq tự lấy max */ }
      else if (t.oldId) { const pre = t.oldId.replace(/-\d{4}$/, ""); const s = await db.doc("seq/" + pre).get(); const n = +t.oldId.slice(-4); if (!s.exists || s.data().n < n) await db.doc("seq/" + pre).set({ n }); }
      t.tt = t.tt || "Chưa bắt đầu"; t.appr = ""; t.created = Date.now(); t.log = []; addLog(t, "Nhập từ Excel (sheet " + t.sheet + ")"); delete t.oldId; delete t.sheet;
      if (await put(t)) ok++;
      TASKS.set(t.id, t);
    } catch (e) {}
    $("xr").innerHTML = `<p class="muted">Đang nhập ${ok}/${list.length}…</p>`;
  }
  $("xr").innerHTML = `<p class="msg ok">Đã nhập ${ok}/${list.length} việc.</p>`; pending = [];
}
async function exportX(rows, name) {
  const dl = SELF ? { save: async ({ filename, data }) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return { status: "saved" }; } } : await window.claude?.use?.("downloads");
  if (!dl) { toast("Trình xem này không cho tải file."); return; }
  try { await loadXLSX(); } catch (e) { toast("Không tải được thư viện Excel."); return; }
  const H = ["Mã CV", "Cấp công việc", "Mã cha", "Outlet", "Bộ phận chủ trì", "Bộ phận phối hợp", "Nhóm công việc", "Tên hạng mục công việc", "Kết quả đầu ra (Deliverable)", "KPI đo lường", "Ưu tiên", "Người phụ trách (PIC)", "Người phê duyệt", "Ngày bắt đầu KH", "Deadline KH", "Ngày bắt đầu TT", "Ngày hoàn thành TT", "% Tiến độ", "Trạng thái", "Ngân sách KH (VNĐ)", "Chi phí thực tế (VNĐ)", "Vướng mắc / Đề xuất", "Link tài liệu", "Trạng thái hệ thống", "Số ngày trễ", "Cờ cảnh báo", "Kiểm tra dữ liệu", "Phê duyệt", "Deadline gốc"];
  const dt = s => s ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : "";
  const data = [H, ...rows.map(({ t, d }) => [t.id, t.cap, t.parent, t.outlet, t.bp, (t.bpph || []).join(", "), t.nhom, t.ten, t.deliv, t.kpi, t.uu, t.pic, t.duyet, dt(t.bdkh), dt(t.dlkh), dt(t.bdtt), dt(t.httt), +t.tien || 0, t.tt, t.nskh, t.cptt, t.vuong, t.link, d.sys, d.tre ?? "", d.co, d.loi, t.appr || "", fD(t.dlGoc)])];
  const ws = XLSX.utils.aoa_to_sheet(data, { cellDates: true, dateNF: "dd/mm/yyyy" }); ws["!cols"] = H.map((h, i) => ({ wch: i === 7 ? 50 : 16 }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "CONG_VIEC");
  try { await dl.save({ filename: name, data: new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" })) }); toast("Đã xuất " + rows.length + " việc."); }
  catch (e) { if (e?.code !== "declined") toast("Không xuất được (" + (e?.code || "lỗi") + ")."); }
}

/* ---------- sự kiện ---------- */
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-open],[data-who],[data-pj],[data-pjh],[data-oh],[data-act],[data-go],[data-cfgtab],[data-kpi],[data-flt],[data-cv],[data-mode],[data-day],[data-cell],[data-apr],[data-q],[data-drill],[data-rpx],[data-rpk],[data-rpat]");
  if (!el) return;
  const ds = el.dataset;
  if (ds.apr) return approve(ds.id, ds.apr === "ok");
  if (ds.q) return rpQuick(ds.id, ds.q);
  if (ds.open) { gsClose(); return openTask(ds.open); }
  if (ds.drill) { rpDrill = rpDrill === ds.drill ? null : ds.drill; rpDraw(); return document.querySelector(`[data-drill="${CSS.escape(ds.drill)}"]`)?.focus(); }
  if (ds.rpx) { rpOpen.has(ds.rpx) ? rpOpen.delete(ds.rpx) : rpOpen.add(ds.rpx); rpDraw(); return document.querySelector(`[data-rpx="${ds.rpx}"]`)?.focus(); }
  if (ds.rpk || ds.rpat) { if (ds.rpk) st.rpKind = ds.rpk; st.rpAt = ds.rpat || null; rpDrill = null; save(); return render(); }
  if (ds.go) return go(ds.go);
  if (ds.who) { gsClose(); return go("cong-viec", { q: ds.who, cv: "all", cvSys: "", cvUu: "" }); }
  if (ds.pj) { st.pj = st.view === "du-an" && st.pj === ds.pj ? "" : ds.pj; if (st.view !== "du-an") st.pjH = ""; go("du-an"); return document.querySelector(`[data-pj="${CSS.escape(ds.pj)}"]`)?.focus(); }
  if (ds.pjh) { st.pjH = st.pjH === ds.pjh ? "" : ds.pjh; save(); return render(); }
  if (ds.oh) return go("cong-viec", { outlet: ds.oh, cv: "all", cvSys: ds.s || "", cvUu: "", q: "" });
  if (ds.kpi != null) return go("cong-viec", { cv: "all", cvSys: ds.kpi, q: "" });
  if (ds.flt) { e.preventDefault(); return go("cong-viec", { [ds.flt]: ds.val, cv: "all", cvSys: "" }); }
  if (ds.cv) { st.cv = ds.cv; st.lim = 300; save(); return render(); }
  if (ds.mode) { e.preventDefault(); return go("cong-viec", { mode: ds.mode }); }
  if (ds.cfgtab) { cfgTab = ds.cfgtab; return render(); }
  if (ds.day) { st.day = +ds.day; return render(); }
  if (ds.cell) { e.preventDefault(); const [o, b] = ds.cell.split("|"); return go("cong-viec", { outlet: o, bp: b, cv: "all", cvSys: "" }); }
  const a = ds.act;
  if (a === "close") closeDrawer();
  else if (a === "clearF") { Object.assign(st, { nam: "", thang: "", outlet: "", bp: "" }); save(); render(); }
  else if (a === "new") openTask(null);
  else if (a === "newPj") openTask(null, { cap: "Dự án" });
  else if (a === "child" && cur) { const p = cur.v; closeDrawer(); openTask(null, { parent: p.id, outlet: p.outlet, bp: p.bp, nhom: p.nhom, cap: p.cap === "Dự án" ? "Hạng mục" : "Đầu việc" }); }
  else if (a === "saveTask") saveTask();
  else if (a === "doneToday" && cur) { $("f_httt").value = P.ds(D0); if (!$("f_bdtt").value) $("f_bdtt").value = $("f_bdkh").value <= P.ds(D0) ? $("f_bdkh").value : P.ds(D0); $("f_tt").value = "Hoàn thành"; $("f_tien").value = "1"; liveCheck(); }
  else if (a === "setDone" && cur) { $("f_tt").value = "Hoàn thành"; $("f_tien").value = "1"; liveCheck(); }
  else if (a === "delTask" && cur) { const id = cur.id; ask(`<h2>Xoá ${esc(id)}?</h2><p>Việc sẽ bị xoá với mọi người. Mã này không được cấp lại.</p>`, "Xoá", async () => { try { await db.doc("tasks/" + id).delete(); closeDrawer(); toast("Đã xoá " + id); } catch (err) { toast("Không xoá được."); } }); }
  else if (a === "rpDoc" || a === "rpNgang") { st.rpWide = a === "rpNgang"; save(); render(); }
  else if (a === "rpNote") { st.rpNote = !st.rpNote; save(); render(); if (st.rpNote) $("rp_y").focus(); }
  else if (a === "rpPng" || a === "rpShare") rpExport(el, a === "rpShare");
  else if (a === "rpPrint") { const t = document.title; document.title = rpNow().file.replace(".png", ""); print(); document.title = t; }
  else if (a === "more") { st.lim += 300; render(); }
  else if (a === "export") exportX(cvRows(), "PMO_cong_viec_" + P.todayStr() + ".xlsx");
  else if (a === "exportAll") exportX(all().sort(sortCode), "PMO_toan_bo_" + P.todayStr() + ".xlsx");
  else if (a === "saveCfg") { const { c, errs } = parseCfg(); if (errs.length) { $("cfgMsg").innerHTML = `<p class="msg err">${errs.map(esc).join("<br>")}</p>`; return; } try { await db.doc("config/main").set(c); CFG = c; $("cfgMsg").innerHTML = `<p class="msg ok">Đã lưu cài đặt.</p>`; render(); toast("Đã lưu cài đặt"); } catch (err) { $("cfgMsg").innerHTML = `<p class="msg err">Không lưu được (${esc(err?.code || "lỗi")}).</p>`; } }
  else if (a === "delSample") { const ids = [...TASKS.values()].filter(t => t.sample).map(t => t.id); ask(`<h2>Xoá ${ids.length} việc mẫu?</h2><p>Chỉ xoá các việc được đánh dấu là dữ liệu mẫu.</p>`, "Xoá việc mẫu", async () => { for (const id of ids) { try { await db.doc("tasks/" + id).delete(); } catch (err) {} } toast("Đã xoá dữ liệu mẫu"); }); }
  else if (a === "doImport") doImport();
  else if (a === "logout" && SB) { await SB.auth.signOut(); location.reload(); }
  else if (a === "pw" && SB) ACCESS.password(SB, ME.email, false, toast);
  else if (a === "selftest") selftest();
});
document.addEventListener("input", e => {
  if (e.target.id === "q") { st.q = e.target.value; st.lim = 300; save(); clearTimeout(render.q); render.q = setTimeout(render, 200); }
  if (e.target.id === "rp_y" || e.target.id === "rp_d") { const n = rpNow(); DRAFT.set(n.key, { y: $("rp_y").value, d: $("rp_d").value }); rpDraw(); clearTimeout(saveRp.h); saveRp.h = setTimeout(saveRp, 1200); }
  if (e.target.id === "gs") gsDraw();
});
document.addEventListener("change", e => {
  const id = e.target.id;
  if (id === "cvSys" || id === "cvUu") { st[id] = e.target.value; save(); render(); }
  if (id === "hqLoai") { st.hqLoai = e.target.value; st.hqSo = null; save(); render(); }
  if (id === "hqNam" || id === "hqSo") { st[id] = +e.target.value; save(); render(); }
  if (id === "rpAt" && (!e.target.value || e.target.value > "2020")) { rpDrill = null; st.rpAt = e.target.value; save(); render(); }
  if (id === "xf" && e.target.files[0]) readExcel(e.target.files[0]);
});
addEventListener("keydown", e => {
  if (/^Arrow(Down|Up)$/.test(e.key) && e.target.closest("#gsBox")) { const q = [$("gs"), ...document.querySelectorAll("#gsr button")], n = q[q.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1)]; if (n) { e.preventDefault(); n.focus(); } }
  if (e.key === "Enter" && e.target.id === "gs") $("gsr").querySelector("button")?.click();
  if (e.key === "Enter" && e.target.matches?.("tr[tabindex]")) e.target.click();
  if (e.key === "Escape") { if ($("modal").classList.contains("open")) $("modal").classList.remove("open"); else if (cur) closeDrawer(); else { $("acc").open = false; gsClose(); } } });
addEventListener("claude:export", e => e.detail?.setRows?.("main table", cvRows().map(r => ({ "Mã CV": r.t.id, "Hạng mục": r.t.ten, "Outlet": r.t.outlet, "Bộ phận": r.t.bp, "PIC": r.t.pic, "Ưu tiên": r.t.uu, "Deadline": fD(r.t.dlkh), "Tiến độ": pc(r.d.tienHL), "Trạng thái": r.d.sys }))));

/* ---------- Supabase (bản tự host) ---------- */
async function connectSupabase() {
  const C = window.PMO_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || !window.supabase) { GATE = true; $("main").innerHTML = `<div class="card"><h1>Chưa cấu hình dữ liệu</h1><p>Mở file <b>config.js</b> và điền SUPABASE_URL, SUPABASE_ANON_KEY theo hướng dẫn trong README.</p></div>`; return null; }
  SB = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  let { data: { session } } = await SB.auth.getSession();
  if (!session) { GATE = true; loginScreen(); return null; }
  const email = session.user.email;
  let m; try { m = await ACCESS.me(SB, "pmo", "members", email); } catch (e) { GATE = true; $("main").innerHTML = `<div class="card"><h1>Không tải được dữ liệu</h1><p>${esc(e.message)}</p><button class="pri" onclick="location.reload()">Thử lại</button></div>`; return null; }
  if (!m) { GATE = true; $("main").innerHTML = `<div class="card"><h1>Tài khoản chưa được cấp quyền</h1><p>${esc(email)} chưa có trong danh sách người dùng. Liên hệ quản trị để được thêm.</p><button data-act="logout">Đăng nhập email khác</button></div>`; return null; }
  ME = { email: m.email, role: m.role, roleName: m.roleName, perms: m.perms, outs: m.outs, cd: m.chuc_danh || "", bp: (m.bo_phan || "").trim() };
  canWrite = m.perms.some(p => p !== "view");
  if (ME.cd) { st.me = ME.cd; lsSet("pmo.me", st.me); }
  $("ro").textContent = "Tài khoản của bạn chỉ có quyền xem.";
  document.querySelector(".me").insertAdjacentHTML("afterend", `<div class="me"><b style="color:var(--ink)">${esc(email)}</b><span>${esc(m.roleName)}${ME.bp ? ", " + esc(ME.bp) : ""}</span><div class="row"><button data-act="pw">Đổi mật khẩu</button><button data-act="logout">Đăng xuất</button></div></div>`);
  ACCESS.askFirst(SB, session, toast);
  return window.PMO_SUPABASE.make(SB);
}
function loginScreen() { $("main").innerHTML = `<div style="padding:40px 0" id="lg"></div>`; ACCESS.login($("lg"), SB, "Đăng nhập PMO 2027"); }

/* ---------- khởi động ---------- */
function start(saved) {
  if (saved && saved.st) Object.assign(st, saved.st);
  route();
  const timer = setTimeout(() => { if (!loaded) { const m = $("ldmsg"); if (m) m.textContent = "Chưa kết nối được dữ liệu dùng chung. Dữ liệu sẽ hiện khi kết nối lại."; } }, 10000);
  (async () => {
    if (SELF) { db = await connectSupabase(); if (!db) { clearTimeout(timer); document.body.classList.add("gate"); return; } }
    else db = await window.claude?.use?.("db");
    if (!db) { clearTimeout(timer); loaded = true; canWrite = false; $("main").insertAdjacentHTML("afterbegin", `<p class="msg err">Trình xem này không mở được dữ liệu dùng chung. Hãy đăng nhập claude.ai và mở trang từ link được chia sẻ.</p>`); return; }
    usr = SELF ? null : await window.claude.use("user");
    if (usr) { try { const c = await usr.can("data.write"); if (c === false) canWrite = false; } catch (e) {} }
    db.doc("config/main").onSnapshot(s => { if (s.exists) { const c = s.data(); CFG = Object.assign(JSON.parse(JSON.stringify(P.DEF)), JSON.parse(JSON.stringify(c))); CFG.p = Object.assign({}, P.DEF.p, c.p || {}); } cfgLoaded = true; if (!cur) render(); }, () => {});
    db.collection("reports").onSnapshot(s => { s.docChanges().forEach(ch => { if (ch.type === "removed") NOTES.delete(ch.doc.id); else NOTES.set(ch.doc.id, ch.doc.data()); }); if (st.view === "bao-cao") render(); }, () => {});
    db.collection("tasks").onSnapshot(s => {
      s.docChanges().forEach(ch => { if (ch.type === "removed") TASKS.delete(ch.doc.id); else TASKS.set(ch.doc.id, Object.assign({}, ch.doc.data(), { id: ch.doc.id })); });
      if (!s.metadata.fromCache) { loaded = true; clearTimeout(timer); }
      render();
    }, err => { clearTimeout(timer); loaded = true; toast("Mất kết nối dữ liệu (" + (err?.code || "lỗi") + ")."); render(); });
  })();
}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
