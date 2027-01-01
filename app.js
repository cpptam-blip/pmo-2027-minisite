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
const plain = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
const st = Object.assign({ view: "tong-quan", nam: "", thang: "", outlet: "", bp: "", q: "", cv: "all", cvSys: "", cvUu: "", mode: "bang", day: null, hqLoai: "thang", hqNam: null, hqSo: null, pj: "", pjH: "", lim: 300 }, JSON.parse(lsGet("pmo.st") || "{}"));
const CHUNG = "Toàn hệ thống"; // outlet của việc chung. Trong bộ lọc ghi "Chỉ việc chung" vì dễ hiểu nhầm là xem tất cả
if (st.outlet === CHUNG) st.outlet = ""; // không giữ lại giữa các lần mở, kẻo việc của outlet bị ẩn mà không biết
st.me = lsGet("pmo.me") || "";
st.pj = ""; if (st.cv !== "loi") st.cv = "all"; // bản cũ có thẻ Việc của tôi, Tôi phê duyệt trong trang này
let D0 = P.d0Of(CFG);

function toast(m, act) { const t = $("toast"); t.textContent = m; if (act) { const b = document.createElement("button"); b.textContent = act[0]; b.onclick = () => { t.style.display = "none"; act[1](); }; t.append(b); } t.style.display = "flex"; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = "none", act ? 7000 : 3200); }
function ask(html, okLabel, onOk) {
  const was = document.activeElement; $("mbx").classList.remove("wide");
  $("mbx").innerHTML = html + `<div class="row mf"><button data-m="no">Thôi</button><button class="pri" data-m="ok">${esc(okLabel)}</button></div>`;
  $("modal").classList.add("open"); ($("mbx").querySelector("input") || $("mbx").querySelector('[data-m="ok"]')).focus();
  $("mbx").onclick = e => { const b = e.target.closest("[data-m]"); if (!b) return; $("modal").classList.remove("open"); if (b.dataset.m === "ok") onOk(); else if (was?.isConnected) was.focus(); };
}

/* ---------- dữ liệu ---------- */
function all() { D0 = P.d0Of(CFG); return [...TASKS.values()].map(t => ({ t, d: P.derive(t, CFG, D0) })); }
function byFilter(rs, period = true) {
  return rs.filter(({ t, d }) => (!st.outlet || t.outlet === st.outlet) && (!st.bp || t.bp === st.bp) &&
    (!period || ((!st.nam || d.nam === +st.nam) && (!st.thang || d.thang === +st.thang))));
}
const sortCode = (a, b) => a.t.id.localeCompare(b.t.id);

/* ---------- BỘ GIAO DIỆN: biểu tượng, người phụ trách, bảng chọn nổi ---------- */
const IC = { plus: "M12 5v14M5 12h14", bell: "M6 10a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20a2 2 0 0 0 4 0", chev: "M9 6l6 6-6 6", down: "M6 9l6 6 6-6", x: "M6 6l12 12M18 6L6 18", check: "M5 12.5l4.500 4.500L19 7.500", sort: "M8 5v14M5 16l3 3 3-3M16 19V5M13 8l3-3 3 3", cols: "M4 5h16v14H4zM10 5v14M15 5v14", save: "M6 4h12v16l-6-4-6 4z", group: "M4 6h16M8 12h12M8 18h12", link: "M9 15l6-6M8 11l-2 2a3.500 3.500 0 0 0 5 5l2-2M16 13l2-2a3.500 3.500 0 0 0-5-5l-2 2", chat: "M5 5h14v11H11l-4 3.500V16H5z", loop: "M5 11a7 7 0 0 1 12-4l2 2M19 5v4h-4M19 13a7 7 0 0 1-12 4l-2-2M5 19v-4h4", copy: "M9 9h10v10H9zM15 9V5H5v10h4", flag: "M6 21V4h11l-2 4 2 4H6", menu: "M4 7h16M4 12h16M4 17h16", back: "M15 6l-6 6 6 6", gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200" };
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const clone = o => JSON.parse(JSON.stringify(o));
/* Màu trạng thái người dùng chọn; quá hạn là chuyện của cột Hạn */
const TTC = { "Chưa bắt đầu": "t0", "Đang xử lý": "t1", "Tạm dừng": "t2", "Hoàn thành": "t3", "Hủy": "t4" };
const ttc = t => TTC[t] || "t0";
const AV = ["#3E6FB0", "#7A5AA6", "#A8506E", "#2F7D6B", "#96652A", "#4B6478", "#5C7A2E", "#A04E3A"];
const ava = n => { if (!n) return `<i class="av none" aria-hidden="true"></i>`; let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0; const w = n.replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/); return `<i class="av" style="background:${AV[h % AV.length]}" aria-hidden="true">${esc((w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase())}</i>`; };
const who = n => `<span class="who">${ava(n)}<span>${esc(n || "Chưa giao")}</span></span>`;
const pics = () => [...new Set(CFG.pics.map(p => p.ten))];

let popAt = null, popY = 0;
function popClose(refocus) { const p = $("pop"); if (p.hidden) return; p.hidden = true; p.innerHTML = ""; const a = popAt; popAt = null; if (refocus && a) refocusLike(a); }
/* Sau khi vẽ lại, tìm lại đúng nút vừa bấm để trả con trỏ bàn phím về */
function refocusLike(a) { if (a.isConnected) return a.focus(); const q = [...a.attributes].filter(x => x.name.startsWith("data-") || x.name === "id").map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join(""); if (q) document.querySelector(q)?.focus(); }
function popOpen(at, html, w = 240) {
  const p = $("pop"), same = popAt === at && !p.hidden; popClose(); if (same) return false;
  popAt = at; p.innerHTML = html; p.style.width = Math.min(w, innerWidth - 16) + "px"; p.hidden = false; at.setAttribute("aria-expanded", "true");
  const r = at.getBoundingClientRect(), h = p.offsetHeight, W = p.offsetWidth;
  p.style.left = Math.max(8, Math.min(innerWidth - W - 8, r.left)) + "px";
  p.style.top = (r.bottom + 4 + h > innerHeight - 8 ? Math.max(8, r.top - h - 4) : r.bottom + 4) + "px";
  popY = r.top; const f = p.querySelector("input:not([type=checkbox]),textarea") || p.querySelector("[aria-checked=true]") || p.querySelector("button"); f?.focus({ preventScroll: true }); return true;
}
/* items: [{v, h}] hoặc chuỗi. Danh sách dài thì có ô tìm */
function pick(at, items, val, onPick, o = {}) {
  const L = items.map(x => typeof x === "object" ? x : { v: x, h: esc(x) }), multi = o.multi;
  const btn = x => `<button role="${multi ? "menuitemcheckbox" : "menuitemradio"}" data-v="${esc(x.v)}" data-s="${esc(plain(x.s || x.v))}" aria-checked="${multi ? val.includes(x.v) : x.v === val}"${x.dan ? ' class="dan"' : ""}>${x.h}${ic("check")}</button>`;
  if (!popOpen(at, `${o.title ? `<p class="pt">${o.title}</p>` : ""}${L.length > 9 ? `<input type="search" class="pq" placeholder="Tìm" aria-label="Tìm trong danh sách">` : ""}<div role="menu" class="pl0">${L.map(btn).join("")}</div>`, o.w)) return;
  const p = $("pop"), q = p.querySelector(".pq");
  if (q) q.oninput = () => { const w = plain(q.value).trim(); p.querySelectorAll("[data-v]").forEach(b => b.hidden = !b.dataset.s.includes(w)); };
  p.onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; if (multi) { b.setAttribute("aria-checked", b.getAttribute("aria-checked") !== "true"); onPick(b.dataset.v); return; } const a = popAt; popClose(true); onPick(b.dataset.v, a); };
}
$("pop").addEventListener("keydown", e => {
  const L = [...$("pop").querySelectorAll("input,button")].filter(b => !b.hidden), i = L.indexOf(document.activeElement);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (e.target.type === "date") return; e.preventDefault(); L[(i + (e.key === "ArrowDown" ? 1 : -1) + L.length) % L.length]?.focus(); }
  if (e.key === "Enter" && e.target.classList.contains("pq")) { e.preventDefault(); $("pop").querySelector("[data-v]:not([hidden])")?.click(); }
  if (e.key === "Escape") { e.stopPropagation(); popClose(true); }
  if (e.key === "Tab") popClose(true);
});
document.addEventListener("pointerdown", e => { if (!$("pop").hidden && !e.target.closest("#pop") && !(popAt && popAt.contains(e.target))) popClose(); });
const small = matchMedia("(max-width:760px)"); let vw = innerWidth;
addEventListener("resize", () => { if (innerWidth !== vw) { vw = innerWidth; popClose(); } });
document.addEventListener("scroll", e => { if (small.matches || $("pop").hidden || $("pop").contains(e.target)) return; if (Math.abs(popAt.getBoundingClientRect().top - popY) > 4) popClose(); }, true);

/* ---------- CẬP NHẬT NHANH (sửa ngay trên bảng, kéo thả, hàng loạt) ---------- */
/* Việc đã duyệt mà người khác đổi hạn thì thành xin dời hạn; dùng chung cho hồ sơ và sửa nhanh */
function dlRule(old, v) {
  if (old.appr === "Đã duyệt" && old.duyet && v.dlkh !== old.dlkh && st.me !== old.duyet) {
    v.dlDX = v.dlkh; v.dlkh = old.dlkh; if (v.bdkh > v.dlkh) v.bdkh = old.bdkh; v.appr = "Chờ duyệt dời hạn";
    return `Xin dời deadline ${fD(old.dlkh)} → ${fD(v.dlDX)} (chờ ${old.duyet} duyệt)`;
  }
  return "";
}
async function quick(ids, mut, o = {}) {
  if (!db) { toast("Chưa kết nối được dữ liệu dùng chung."); return 0; }
  const done = []; let no = 0, why = "", msg = "", lap = "";
  for (const id of ids) {
    let t0 = TASKS.get(id); if (!t0 || !canEditT(t0)) { no++; continue; }
    try { const s = await db.doc("tasks/" + id).get(); if (s.exists) t0 = Object.assign(clone(s.data()), { id }); } catch (e) {}
    const v = clone(t0), r = mut(v, t0); if (typeof r === "string") { no++; why = r; continue; }
    const m = dlRule(t0, v); if (m) msg = m;
    if (v.bdkh && v.dlkh && v.dlkh < v.bdkh) { no++; why = "Hạn phải từ ngày bắt đầu trở đi."; continue; }
    const ch = diff(t0, v); if (!ch.length && !m && JSON.stringify(t0) === JSON.stringify(v)) continue;
    if (!o.nolog) addLog(v, [o.log, m, ...ch].filter(Boolean).join("; "));
    TASKS.set(id, v); renderSoon();
    if (await put(v)) { done.push([t0, v]); const l = await nextLap(t0, v); if (l) lap = l; } else { TASKS.set(id, t0); no++; why = why || "Không lưu được."; }
  }
  renderSoon();
  const n = done.length;
  if (o.quiet && !no) return n;
  if (!n && !no) return 0;
  const text = (n ? lap || msg || o.msg || (n > 1 ? `Đã cập nhật ${n} việc` : "Đã cập nhật") : "") + (no ? `${n ? ". " : ""}${ids.length > 1 || !why ? `${no} việc không sửa được${why ? ": " + why : " vì bạn không có quyền"}` : why}` : "");
  toast(text, n && !lap && !o.undoing ? ["Hoàn tác", () => quick(done.map(x => x[0].id), v => { const a = done.find(x => x[0].id === v.id)[0]; for (const k of new Set([...Object.keys(a), ...Object.keys(v)])) if (!["log", "cm", "updated"].includes(k)) { if (a[k] === undefined) delete v[k]; else v[k] = clone(a[k]); } }, { undoing: true, msg: "Đã hoàn tác", log: "Hoàn tác" })] : null);
  return n;
}
/* Việc lặp lại vừa xong thì tạo việc cho kỳ sau */
async function nextLap(old, v) {
  if (!v.lap || v.lapNext || v.tt !== "Hoàn thành" || old.tt === "Hoàn thành") return "";
  const n = P.nextDates(v, D0); if (!n) return "";
  const need = `Đã xong. Nhờ người có quyền thêm việc tạo kỳ sau (hạn ${fD(n.dlkh)}).`;
  if (!can("create") || !outOk(v.outlet)) return need;
  try {
    const t = Object.assign(clone(v), n, { bdtt: "", httt: "", tien: 0, tt: "Chưa bắt đầu", cptt: "", vuong: "", log: [], cm: [], created: Date.now(), ck: (v.ck || []).map(c => ({ t: c.t, d: 0 })), appr: v.appr === "Đã duyệt" ? "Đã duyệt" : v.duyet ? "Chờ duyệt" : "" });
    for (const k of ["dlDX", "dlGoc", "bl", "lapNext", "sample", "dep"]) delete t[k];
    t.id = await newCode(CFG.bps.find(b => b.ten === v.bp).ma, CFG.outlets.find(o => o.ten === v.outlet).ma);
    addLog(t, "Tạo tự động từ việc lặp lại " + v.id);
    if (!await put(t)) return need;
    v.lapNext = t.id; await put(v); return `Đã xong, đã tạo kỳ sau hạn ${fD(n.dlkh)}`;
  } catch (e) { return need; }
}
const setTTq = (ids, tt) => quick(ids, v => { P.setTT(v, tt, P.ds(D0)); }, { msg: ids.length > 1 ? "" : "Trạng thái: " + tt });
async function setDate(ids, k, val) {
  if (!val) return;
  const n = await quick(ids, v => { if (k === "dlkh" && val > CFG.p.ketThuc) return "Hạn vượt ngày kết thúc kỳ báo cáo."; v[k] = val; }, { msg: (k === "dlkh" ? "Hạn mới: " : "Bắt đầu: ") + fD(val) });
  if (n && k === "dlkh" && ids.length === 1) offerPush(ids[0]);
}
/* Dời một việc làm các việc chờ nó bị chồng ngày: hỏi có dời theo không */
function offerPush(id) {
  const plan = P.pushPlan(id, TASKS).filter(x => canEditT(TASKS.get(x.id))); if (!plan.length) return;
  ask(`<h2>Dời ${plan.length} việc phía sau?</h2><p>Các việc này chờ "${esc(TASKS.get(id).ten)}" xong mới bắt đầu được.</p><ul class="plan">${plan.slice(0, 8).map(x => `<li><b>${esc(TASKS.get(x.id).ten)}</b><span>${fD(TASKS.get(x.id).dlkh).slice(0, 5)} thành ${fD(x.dlkh).slice(0, 5)}</span></li>`).join("")}</ul>${plan.length > 8 ? `<p class="muted">và ${plan.length - 8} việc khác</p>` : ""}`, "Dời theo", () => quick(plan.map(x => x.id), v => { const x = plan.find(y => y.id === v.id); v.bdkh = x.bdkh; v.dlkh = x.dlkh; }, { log: "Dời theo " + id, msg: `Đã dời ${plan.length} việc phía sau` }));
}
const ttItems = () => CFG.tts.map(t => ({ v: t, h: `<i class="dotc ${ttc(t)}"></i>${esc(t)}` }));
const uuItems = () => CFG.uus.map(u => ({ v: u.ma, h: `<b class="uu ${esc(u.ma)}">${esc(u.ma)}</b>${esc(u.mota)}`, s: u.ma + u.mota }));
const picItems = () => [{ v: "", h: who(""), s: "chua giao" }, ...pics().map(n => ({ v: n, h: who(n) }))];
function datePop(at, val, onPick) {
  const mon = D0 + (8 - (new Date(D0 * P.MS).getUTCDay() || 7)), Q = [["Hôm nay", D0], ["Ngày mai", D0 + 1], ["Thứ Hai tới", mon], ["Hai tuần nữa", D0 + 14]];
  if (!popOpen(at, `<input type="date" id="pd" aria-label="Chọn ngày" value="${esc(val || "")}"><div class="pl0">${Q.map(([l, n]) => `<button data-v="${P.ds(n)}">${l}<small>${dShort(n)}</small></button>`).join("")}</div><button class="pri" data-v="ok">Áp dụng</button>`, 230)) return;
  const p = $("pop"), end = v => { popClose(true); if (v && v !== val) onPick(v); };
  p.onclick = e => { const b = e.target.closest("[data-v]"); if (b) end(b.dataset.v === "ok" ? $("pd").value : b.dataset.v); };
  $("pd").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); end($("pd").value); } };
}
/* Bấm vào một ô trên bảng */
function editCell(el) {
  const { ed: k, id } = el.dataset, t = TASKS.get(id); if (!t) return;
  if (k === "tt") return pick(el, ttItems(), t.tt, v => v !== t.tt && setTTq([id], v));
  if (k === "pic") return pick(el, picItems(), t.pic || "", v => v !== (t.pic || "") && quick([id], x => { x.pic = v; }, { msg: v ? "Đã giao cho " + v : "Đã bỏ người phụ trách" }), { w: 280 });
  if (k === "uu") return pick(el, uuItems(), t.uu, v => v !== t.uu && quick([id], x => { x.uu = v; }, { msg: "Ưu tiên: " + v }));
  if (k === "tien") return pick(el, [...Array(11)].map((_, i) => ({ v: String(i * 10), h: `<span class="mb"><i style="width:${i * 10}%"></i></span>${i * 10}%` })), String(Math.round((+t.tien || 0) * 10) * 10), v => quick([id], x => { if (v === "100") P.setTT(x, "Hoàn thành", P.ds(D0)); else { if (x.tt === "Hoàn thành") P.setTT(x, "Đang xử lý", P.ds(D0)); x.tien = +v / 100; if (+v && x.tt === "Chưa bắt đầu") P.setTT(x, "Đang xử lý", P.ds(D0)); } }, { msg: v === "100" ? "Đã xong" : `Tiến độ ${v}%` }), { w: 180 });
  if (k === "dlkh" || k === "bdkh") return datePop(el, t[k], v => setDate([id], k, v));
}

/* ---------- THÔNG BÁO: gom từ nhật ký, trao đổi và hạn của việc liên quan đến mình ---------- */
function inbox() {
  if (!st.me) return { todo: [], news: [], unread: 0 };
  const since = Date.now() - 21 * 864e5, seen = +lsGet("pmo.seen") || 0, todo = [], news = [];
  for (const { t, d } of all()) {
    const mine = t.pic === st.me, live = d.Q == null && d.sys !== "Hủy", talk = (t.cm || []).some(c => c.by === st.me);
    if (live) {
      if ((t.appr || "").startsWith("Chờ") && t.duyet === st.me) todo.push({ t, o: 0, k: "Chờ bạn duyệt", s: aprWhat(t) });
      else if (mine && d.sys === "Quá hạn") todo.push({ t, o: 1, k: `Trễ ${d.tre} ngày`, bad: 1, s: t.vuong ? "Vướng: " + t.vuong : "Cập nhật tiến độ hoặc xin dời hạn" });
      else if (mine && d.co === "Sắp đến hạn") todo.push({ t, o: 2, k: daysTo(d.O), s: "Đã làm " + pc(d.tienHL) });
      else if (mine && t.tt === "Chưa bắt đầu" && d.N <= D0) todo.push({ t, o: 3, k: "Đến ngày bắt đầu", s: P.blockers(t, TASKS).length ? "Còn chờ việc trước" : "Bắt đầu được rồi" });
    }
    for (const c of t.cm || []) if (c.at > since && c.by !== st.me && (mine || (c.re ? t.cm.some(x => x.by === st.me && (x.at === c.re || x.re === c.re)) : talk) || t.duyet === st.me || c.msg.includes("@" + st.me))) news.push({ t, at: c.at, by: c.by, s: c.msg, cm: 1, tag: c.msg.includes("@" + st.me), re: c.re && t.cm.some(x => x.at === c.re && x.by === st.me) });
    if (mine || t.duyet === st.me) for (const l of t.log || []) if (l.at > since && l.by !== st.me && !t.sample) news.push({ t, at: l.at, by: l.by, s: l.msg });
  }
  news.sort((a, b) => b.at - a.at); todo.sort((a, b) => a.o - b.o || a.t.uu.localeCompare(b.t.uu));
  return { todo, news: news.slice(0, 40), unread: news.filter(n => n.at > seen).length, seen };
}
const ago = at => { const m = Math.round((Date.now() - at) / 6e4); return m < 1 ? "vừa xong" : m < 60 ? m + " phút trước" : m < 1440 ? Math.round(m / 60) + " giờ trước" : m < 10080 ? Math.round(m / 1440) + " ngày trước" : new Date(at).toLocaleDateString("vi-VN"); };
function bellOpen(at) {
  const x = inbox(), row = (n, a, b, un) => `<button class="nt${un ? " un" : ""}" data-v="${esc(n.t.id)}" data-at="${n.cm ? n.at : ""}"><span>${a}</span><b>${esc(n.t.ten)}</b><small>${b}</small></button>`;
  if (!popOpen(at, `<div class="nh"><h2>Thông báo</h2>${window.PMO_NHAC?.ready() ? `<button class="lnk" data-nhac>Cài nhắc việc</button>` : ""}</div>${!st.me ? `<p class="pe">Chọn chức danh ở menu tài khoản để nhận thông báo.</p>` : `<div class="ns">${x.todo.length ? `<p class="pt">Cần làm</p>${x.todo.slice(0, 12).map(n => row(n, `<em class="${n.bad ? "s-qh" : "s-sd"}">${n.k}</em>`, esc(n.s))).join("")}` : ""}${x.news.length ? `<p class="pt">Cập nhật</p>${x.news.map(n => row(n, `${esc(n.by)}${n.tag ? " nhắc đến bạn" : n.re ? " trả lời bạn" : ""}<time>${ago(n.at)}</time>`, esc(n.s), n.at > x.seen)).join("")}` : ""}${!x.todo.length && !x.news.length ? `<p class="pe">Không có gì mới. Việc giao cho bạn, trao đổi và phê duyệt sẽ hiện ở đây.</p>` : ""}</div>`}`, 400)) return;
  $("pop").onclick = e => { if (e.target.closest("[data-nhac]")) { popClose(); return PMO_NHAC.open(); } const b = e.target.closest("[data-v]"); if (b) { popClose(); openTalk(b.dataset.v, +b.dataset.at); } };
  lsSet("pmo.seen", Date.now()); $("nBell").hidden = true;
}

/* Popup khi app đang mở: tin mới liên quan đến mình hiện ở góc, có tiếng. Không cần quyền thông báo của trình duyệt */
let popKeys = null, actx = null; const popKey = n => n.t.id + "|" + n.at + "|" + n.by;
addEventListener("pointerdown", () => { try { actx ||= new AudioContext(); if (actx.state === "suspended") actx.resume(); } catch (e) {} }); // trình duyệt chỉ cho phát tiếng sau khi người dùng đã bấm vào trang
function ding() {
  try { actx ||= new AudioContext(); } catch (e) {} // app cài từ Chrome được phát tiếng ngay, không cần bấm trước
  if (actx?.state !== "running") return;
  [[880, 0], [1175, .14]].forEach(([f, d]) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + d; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .45); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + .5); });
}
function popNews() {
  if (!loaded || !st.me) return; const L = inbox().news;
  if (popKeys?.me !== st.me) { popKeys = new Set(L.map(popKey)); popKeys.me = st.me; return; } // lần đầu mở app: tin cũ chỉ nằm ở chuông
  const N = L.filter(n => !popKeys.has(popKey(n)) && n.at > Date.now() - 6e5); N.forEach(n => popKeys.add(popKey(n)));
  const S = N.filter(n => document.hidden || cur?.id !== n.t.id).reverse(); if (N.length) ding(); // luôn kêu: hệ điều hành có thể đang chặn popup dù máy đã đăng ký
  for (const n of S.slice(-3)) {
    const e = document.createElement("div"); e.className = "npop"; let h = 0;
    e.innerHTML = `<button class="npb">${ava(n.by)}<span><b>${esc(n.by)}${n.tag ? " nhắc đến bạn" : n.re ? " trả lời bạn" : ""}</b><small>${esc(n.t.ten)}</small><span class="npm">${esc(n.s)}</span></span></button><button class="npx" aria-label="Đóng">${ic("x")}</button>${["off", "deny", "ios"].includes(window.PMO_NHAC?.state()) ? `<button class="lnk npn">Bật thông báo để nhận cả khi không mở app</button>` : ""}`;
    const bye = () => { clearTimeout(h); document.removeEventListener("visibilitychange", go); e.remove(); }, go = () => { clearTimeout(h); if (!document.hidden) h = setTimeout(bye, 12000); };
    e.onclick = x => { const b = x.target.closest("button"); if (!b) return; bye(); if (b.classList.contains("npn")) PMO_NHAC.open(); else if (b.classList.contains("npb")) openTalk(n.t.id, n.cm && n.at); };
    document.addEventListener("visibilitychange", go); go(); // đang ở cửa sổ khác thì popup chờ tới khi quay lại
    $("npops").append(e); while ($("npops").children.length > 3) $("npops").firstChild.remove();
  }
}

/* ---------- khung chung ---------- */
function years() { const a = +CFG.p.batDau.slice(0, 4), b = +CFG.p.ketThuc.slice(0, 4), r = []; for (let y = a; y <= b && r.length < 10; y++) r.push(y); return r; }
function opts(list, val, first) { return (first != null ? `<option value="">${esc(first)}</option>` : "") + list.map(x => { const v = typeof x === "object" ? x.v : x, l = typeof x === "object" ? x.l : x; return `<option value="${esc(v)}"${String(v) === String(val) ? " selected" : ""}>${esc(l)}</option>`; }).join(""); }
function fillBar() {
  $("fNam").innerHTML = opts(years(), st.nam, "Toàn kỳ");
  $("fThang").innerHTML = opts([...Array(12)].map((_, i) => ({ v: i + 1, l: "Tháng " + String(i + 1).padStart(2, "0") })), st.thang, "Cả năm");
  $("fOutlet").innerHTML = opts(CFG.outlets.map(o => ({ v: o.ten, l: o.ten === CHUNG ? "Chỉ việc chung" : o.ten })), st.outlet, "Mọi outlet");
  $("fBp").innerHTML = opts(CFG.bps.map(b => b.ten), st.bp, "Mọi bộ phận");
  const names = [...new Set([...CFG.duyets, ...CFG.pics.map(p => p.ten)])];
  $("meSel").innerHTML = opts(names, st.me, "Chọn chức danh");
  $("accN").textContent = st.me || "Tài khoản"; $("accA").innerHTML = ava(st.me);
  const n = [["fNam", "nam"], ["fThang", "thang"], ["fOutlet", "outlet"], ["fBp", "bp"]].filter(([id, k]) => { $(id).classList.toggle("act", !!st[k]); return st[k]; }).length;
  $("fClr").hidden = !n; $("fTog").textContent = n ? `Bộ lọc (${n})` : "Bộ lọc"; sideDraw();
  // chỉ hiện bộ lọc có tác dụng ở màn hình đang mở
  $("fbar").hidden = ["cua-toi", "phe-duyet", "danh-muc"].includes(st.view) || st.view === "du-an" && !!st.pj;
  for (const id of ["fNam", "fThang", "fBp"]) $(id).parentElement.hidden = st.view === "hieu-qua" || ["bao-cao", "du-an", "khoi-luong"].includes(st.view) && id !== "fBp";
  if (!st.nam && !st.thang && ["tong-quan", "cong-viec"].includes(st.view)) $("fThang").parentElement.hidden = true; // chọn năm rồi mới cần chọn tháng
  const ov = !!P.dn(CFG.p.ghiDe);
  $("d0").className = "d0" + (ov ? " ov" : "");
  $("d0").innerHTML = (ov ? "Đang xem theo ngày mốc " : "Ngày mốc ") + "<b>" + fDn(D0) + "</b>";
}
for (const [id, k] of [["fNam", "nam"], ["fThang", "thang"], ["fOutlet", "outlet"], ["fBp", "bp"]]) $(id).addEventListener("change", e => { st[k] = e.target.value; st.lim = 300; save(); render(); });
$("meSel").addEventListener("change", e => { st.me = e.target.value; lsSet("pmo.me", st.me); render(); });
$("fTog").addEventListener("click", e => e.target.setAttribute("aria-expanded", $("fbar").classList.toggle("show")));
document.addEventListener("click", e => { if (!e.target.closest("#acc") || e.target.closest("#acc a")) $("acc").open = false; if (!e.target.closest("#gsBox")) gsClose(); });
document.addEventListener("toggle", e => { if (e.target.id === "dsB") st.det = e.target.open; }, true);
function save() { const { day, pick, rpAt, taiO, pj, pjS, pjH, pjQ, ...rest } = st; /* bộ lọc dự án không lưu lại, để lần sau mở luôn thấy đủ */  lsSet("pmo.st", JSON.stringify(rest)); window.claude?.hot?.snapshot?.(() => ({ st })); }

const VIEWS = ["tong-quan", "du-an", "cong-viec", "thang", "gantt", "khoi-luong", "cua-toi", "phe-duyet", "bao-cao", "hieu-qua", "danh-muc"];
/* Mục chính có trang con; địa chỉ cũ (#thang, #gantt, #phe-duyet, #hieu-qua) vẫn mở đúng trang */
const SUBS = { "cong-viec": [["cong-viec", "Bảng", "bang"], ["cong-viec", "Kanban", "kanban"], ["thang", "Lịch"], ["gantt", "Gantt"], ["khoi-luong", "Khối lượng"]], "cua-toi": [["cua-toi", "Việc của tôi"], ["phe-duyet", "Mọi việc chờ duyệt"]], "bao-cao": [["bao-cao", "Báo cáo kỳ"], ["hieu-qua", "Hiệu quả"]] };
const secOf = v => Object.keys(SUBS).find(k => SUBS[k].some(x => x[0] === v)) || v;
/* Tải lại cả trang: vừa lấy dữ liệu mới vừa lấy bản app mới. Vẫn ở đúng trang đang xem */
let cfgEd = false;
async function reloadAll() {
  if (navigator.onLine === false) return toast("Đang mất mạng, chưa tải lại được.");
  $("bRe").classList.add("busy"); clearTimeout(saveRp.h); if (DRAFT.size) { await saveRp(); if (DRAFT.size) return $("bRe").classList.remove("busy"); }
  try { sessionStorage.setItem("pmo.re", st.pj || "-"); } catch (e) {} location.reload();
}
const reDone = () => { try { if (sessionStorage.getItem("pmo.re") && loaded) { sessionStorage.removeItem("pmo.re"); toast("Đã tải lại dữ liệu"); } } catch (e) {} };
let want = ""; // việc cần mở khi vào từ thông báo (#viec-<mã>)
const openWant = () => { if (!want || !loaded || !cfgLoaded) return; const id = want; want = ""; TASKS.has(id) ? openTask(id) : toast("Không tìm thấy việc này, có thể đã bị xoá."); };
function route() { let h = location.hash.slice(1); const m = /^viec-([\w-]+)$/.exec(h); if (m) { want = m[1]; h = "cua-toi"; history.replaceState(null, "", "#cua-toi"); setTimeout(openWant); } st.view = VIEWS.includes(h) ? h : "tong-quan"; render(); }
addEventListener("hashchange", route);
document.querySelector("#nav").addEventListener("click", e => { if (e.target.closest("[data-v=du-an]")) { st.pj = ""; if (st.view === "du-an") render(); } });
function go(v, patch) { Object.assign(st, patch || {}); if (location.hash.slice(1) !== v) location.hash = v; else render(); save(); }

/* Thanh bên: dự án đang chạy và góc nhìn đã lưu */
function sideDraw() {
  const A = loaded ? P.projects(all()) : [], L = A.filter(x => x.h.k !== "xong"), fin = A.length - L.length, pjs = L.filter(x => x.r.t.cap === "Dự án").concat(L.filter(x => x.r.t.cap !== "Dự án")).slice(0, 9), V = views();
  $("sidePj").innerHTML = (pjs.length || fin ? `<h2>Dự án</h2>${pjs.map(x => `<a href="#du-an" data-pj="${esc(x.r.t.id)}" title="${esc(x.r.t.ten + ": " + x.h.l)}"${st.view === "du-an" && st.pj === x.r.t.id ? ' class="on"' : ""}><i class="h-${x.h.k}"></i><span>${esc(x.r.t.ten)}</span></a>`).join("")}${fin ? `<a href="#du-an" data-pjs="xong">${ic("check")}<span>Đã xong (${fin})</span></a>` : ""}` : "") + (V.length ? `<h2>Góc nhìn đã lưu</h2>${V.map((v, i) => `<a href="#cong-viec" data-view="${i}">${ic("save")}<span>${esc(v.n)}</span></a>`).join("")}` : "");
}
let rsH = 0; const renderSoon = () => { cancelAnimationFrame(rsH); rsH = requestAnimationFrame(() => { if (!drag) render(); }); };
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
  const f = document.activeElement, fid = f && f.id && (f.closest("main") || f.closest("#fbx") || f.closest("#hd")) ? f.id : null, sel = fid && f.selectionStart, ks = [...document.querySelectorAll("[data-ks]")].map(x => [x.dataset.ks, x.scrollLeft, x.scrollTop]), fq = f && !fid && f.closest("main,#hd,#side");
  if (QA.key && fid === "qa_" + QA.key && f.isConnected) QA.val = f.value;
  const v = { "tong-quan": vTong, "du-an": vDA, "cua-toi": vToi, "thang": vThang, "bao-cao": vRp, "hieu-qua": vHQ, "cong-viec": vCV, "gantt": vGantt, "khoi-luong": vTai, "phe-duyet": vApr, "danh-muc": vCfg }[st.view];
  $("main").innerHTML = (!loaded ? `<p class="msg warn" id="ldmsg">Đang tải dữ liệu dùng chung…</p>` : "") + v();
  requestAnimationFrame(() => { if (fq && !fq.isConnected && document.activeElement === document.body) refocusLike(fq); });
  // tiêu đề trang nằm trên thanh trang con và bộ lọc
  const hd = $("hd"), h0 = [...$("main").children].slice(0, 2).find(x => x.tagName === "H1" || x.matches(".row") && x.querySelector("h1")); hd.replaceChildren();
  if (h0) { const s0 = h0.nextElementSibling; hd.append(h0); if (s0?.matches(".sub")) hd.append(s0); }
  $("fbx").innerHTML = tools(); if (st.view === "cong-viec" && !small.matches) $("subn").insertAdjacentHTML("beforeend", viewBtns()); document.body.dataset.pg = st.view; bulkBar();
  const nb = inbox().unread; $("nBell").hidden = !nb; $("nBell").textContent = nb > 9 ? "9+" : nb; $("bNew").hidden = !can("create");
  for (const [k, x, y] of ks) { const e = document.querySelector(`[data-ks="${k}"]`); if (e) { e.scrollLeft = x; e.scrollTop = y; } }
  if ($("gw") && !ks.some(x => x[0] === "gt")) gNow(); if (cur?.id && $("pa")) drawAct(document.activeElement?.id === "cmI");
  if ($("axs")) { $("axs").dataset.tab = cfgTab; ACCESS.settings($("axs"), cfgTab, { sb: SB, app: "pmo", table: "members", me: ME.email, role: ME.role, perms: PERMS, outlets: CFG.outlets.map(o => o.ten), toast, fields: [{ k: "chuc_danh", label: "Chức danh", options: () => [...new Set([...CFG.duyets, ...CFG.pics.map(o => o.ten)])] }, { k: "bo_phan", label: "Bộ phận", empty: "Tất cả", options: () => CFG.bps.map(b => b.ten) }] }); }
  if (fid && $(fid)) { $(fid).focus(); try { $(fid).setSelectionRange(sel, sel); } catch (e) {} }
}

function gNow() { const g = $("gw"); if (g) g.scrollLeft = Math.max(0, (D0 - +g.dataset.a - (small.matches ? 6 : 20)) * +g.dataset.px); }

/* ---------- bảng việc dùng chung ---------- */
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

/* Đường luỹ kế: số việc phải xong theo kế hoạch và số việc đã xong thật */
let CUR = null;
function curveBox(rs) {
  const c = P.curve(rs, D0); if (!c) return "";
  const W = small.matches ? 360 : 760, H = small.matches ? 210 : 236, L = 34, R = 14, T = 14, B = 26, a = c.pts[0].x, b = c.pts[c.pts.length - 1].x, st1 = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find(s => c.total / s <= 5) || 1000, top = Math.ceil(c.total / st1) * st1;
  const X = d => L + (d - a) / Math.max(1, b - a) * (W - L - R), Y = n => H - B - n / top * (H - B - T), ln = k => c.pts.filter(p => p[k] != null).map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)} ${Y(p[k]).toFixed(1)}`).join("");
  const mo = []; { const d0 = new Date(a * P.MS), n = (b - a) / 30.4, sk = Math.ceil(n / (small.matches ? 5 : 11)) || 1; for (let i = 1; ; i += sk) { const d = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + i, 1) / P.MS; if (d > b) break; if (X(d) < W - 22) mo.push([d, new Date(d * P.MS)]); } }
  const g = c.now.kh - c.now.tt; CUR = { c, X, Y, W, H, T, B };
  const area = `${ln("tt")}L${X(D0).toFixed(1)} ${Y(0)}L${X(a)} ${Y(0)}z`;
  return `<section class="card cv"><h2>Kế hoạch và thực tế<small>số việc xong cộng dồn</small></h2><p class="cvs">${g > 0 ? `Đang chậm <b class="s-qh">${g} việc</b> so với kế hoạch đến hôm nay` : g < 0 ? `Đang nhanh hơn kế hoạch <b class="s-ht">${-g} việc</b>` : "Đang đúng kế hoạch"}: phải xong ${c.now.kh}, đã xong ${c.now.tt}.</p>
  <svg id="cvS" viewBox="0 0 ${W} ${H}" role="img" aria-label="Đến hôm nay kế hoạch phải xong ${c.now.kh} việc, thực tế xong ${c.now.tt} việc, cả kỳ ${c.total} việc">${[...Array(Math.round(top / st1) + 1)].map((_, i) => `<line class="gd" x1="${L}" x2="${W - R}" y1="${Y(i * st1)}" y2="${Y(i * st1)}"/><text x="${L - 8}" y="${Y(i * st1) + 4}" text-anchor="end">${i * st1}</text>`).join("")}${mo.map(([d, t]) => `<text x="${X(d)}" y="${H - 7}" text-anchor="middle">T${t.getUTCMonth() + 1}${t.getUTCMonth() === 0 ? "/" + String(t.getUTCFullYear()).slice(2) : ""}</text>`).join("")}<path class="ar" d="${area}"/><line class="nw1" x1="${X(D0)}" x2="${X(D0)}" y1="${T}" y2="${H - B}"/><path class="kh" d="${ln("kh")}"/><path class="tt" d="${ln("tt")}"/><circle class="tt" cx="${X(D0)}" cy="${Y(c.now.tt)}" r="4.500"/><line id="cvL" x1="0" x2="0" y1="${T}" y2="${H - B}" hidden/></svg>
  <div class="lg1"><span><i class="ln kh"></i>Kế hoạch</span><span><i class="ln tt"></i>Thực tế</span><span><i class="ln nw1"></i>Hôm nay</span></div></section>`;
}
document.addEventListener("pointermove", e => {
  const s = e.target.closest?.("#cvS"), l = $("cvL"); if (!s || !CUR) { if (l && !l.hasAttribute("hidden")) { l.setAttribute("hidden", ""); hint(); } return; }
  const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * CUR.W, p = CUR.c.pts.reduce((m, q) => Math.abs(CUR.X(q.x) - x) < Math.abs(CUR.X(m.x) - x) ? q : m);
  l.removeAttribute("hidden"); l.setAttribute("x1", CUR.X(p.x)); l.setAttribute("x2", CUR.X(p.x));
  const h = $("hint"); h.hidden = false; h.textContent = `${fDn(p.x)}: kế hoạch ${p.kh}${p.tt == null ? "" : `, thực tế ${p.tt}`}`; h.style.left = Math.max(8, Math.min(innerWidth - h.offsetWidth - 8, r.left + CUR.X(p.x) / CUR.W * r.width - h.offsetWidth / 2)) + "px"; h.style.top = r.top - 10 + "px";
});
function vTong() {
  if (loaded && !TASKS.size) return `<h1>Tổng quan</h1>` + emptyAll();
  const A = all(), rs = byFilter(A), live = rs.filter(r => r.d.sys !== "Hủy");
  const od = live.filter(r => r.d.sys === "Quá hạn").sort((a, b) => b.d.tre - a.d.tre), done = live.filter(r => r.d.sys.startsWith("Hoàn thành")), dh = done.filter(r => r.d.sys === "Hoàn thành đúng hạn").length;
  const pend = live.filter(P.waiting).sort((a, b) => (b.t.duyet === st.me) - (a.t.duyet === st.me) || a.t.uu.localeCompare(b.t.uu)), p1 = od.filter(r => r.t.uu === "P1").length, base = done.length + od.length;
  const head = !live.length ? "Chưa có việc trong bộ lọc này" : od.length || pend.length ? [od.length && `<b class="s-qh">${od.length} việc quá hạn</b>`, pend.length && `${pend.length} việc chờ quyết định`].filter(Boolean).join(", ") : `Không có việc quá hạn, ${done.length}/${live.length} việc đã xong`;
  const ids = new Set(rs.map(r => r.t.id)), pj0 = P.projects(A).filter(x => [x.r, ...x.kids].some(r => ids.has(r.t.id))), pj = pj0.filter(x => x.h.k !== "xong"), pjX = pj0.length - pj.length;
  const ot = CFG.outlets.map(o => { const x = live.filter(r => r.t.outlet === o.ten); return { n: o.ten, x, h: P.health(x) }; }).filter(o => o.h);
  const ms = live.filter(r => r.d.Q == null && r.t.cap !== "Đầu việc" && r.d.O >= D0 && r.d.O <= D0 + 30).sort((a, b) => a.d.O - b.d.O);
  const mx = Math.max(1, +CFG.p.tai || 4), ld = P.load(rs, D0, 1).rows.filter(r => r.n).slice(0, 6), g = { ht: 0, dx: 0, qh: 0, ct: 0, huy: 0 }; live.forEach(r => g[P.grp(r.d.sys)]++);
  const chan = live.filter(r => r.d.Q == null && P.blockers(r.t, TASKS).length).length, cv = curveBox(live);
  return `<h1>Tổng quan</h1><p class="sub">${head}</p>
  <div class="kpis k4">${kpi("gold", "Tỷ lệ đúng hạn", base ? pc(dh / base) : "–", `${dh} trên ${base} việc xong hoặc quá hạn`)}${kpi("qh" + (od.length ? " hot" : ""), "Quá hạn", od.length, p1 ? `${p1} việc P1` : "Không có việc P1", 'data-kpi="qh"')}${kpi("acc", "Chờ quyết định", pend.length, "Duyệt mới hoặc dời hạn", 'data-go="phe-duyet"')}${kpi("ht", "Hoàn thành", `${done.length}<em>/${live.length}</em>`, `${dh} đúng hạn`, 'data-kpi="ht"')}</div>
  <div class="g2 w73">${cv || `<section class="card"><h2>Kế hoạch và thực tế</h2><p class="muted">Cần ít nhất 3 việc có hạn để vẽ.</p></section>`}
  <section class="card"><h2>Tình trạng công việc<small>${live.length} việc</small></h2>${live.length ? stack(g, true) : ""}<ul class="leg">${["qh", "dx", "ct", "ht"].map(k => `<li><button data-kpi="${k}"><i style="background:${SC[k]}"></i>${SYS[k]}<b>${g[k]}</b><span>${live.length ? pc(g[k] / live.length) : "–"}</span></button></li>`).join("")}${chan ? `<li><button data-kpi="chan">${ic("link")}Đang chờ việc khác xong<b>${chan}</b><span></span></button></li>` : ""}</ul></section></div>
  <div class="g2">${box("Sức khoẻ theo outlet", "", ot.map(o => `<li class="ln1"><div class="t"><button class="o" data-oh="${esc(o.n)}" data-s="${/trễ,/.test(o.h.why) ? "qh" : ""}">${ochip(o.n)}</button><span>${o.h.why}</span></div>${hl(o.h)}</li>`), "Chưa có việc trong bộ lọc này.")}
  ${box("Cần quyết định", pend.length ? pend.length + " việc" : "", pend.slice(0, 5).map(r => li(r, `${esc(aprWhat(r.t))}, người duyệt: ${esc(r.t.duyet || "chưa chọn")}`, "", aprBtns(r.t))), "Không có việc nào chờ duyệt.", pend.length > 5 ? `<button class="lnk" data-go="phe-duyet">Xem cả ${pend.length} việc</button>` : "")}</div>
  <section class="blk"><h2>Dự án trọng điểm<small>${pj.length} dự án, hạng mục đang chạy</small></h2>${pj.length ? pjTable(pj.slice(0, 6)) + (pj.length > 6 ? `<button class="lnk" data-go="du-an">Xem cả ${pj.length} dự án</button>` : "") : `<div class="card empty">Chưa có dự án nào đang chạy trong bộ lọc này.</div>`}${pjX ? `<button class="lnk" data-pjs="xong">Xem ${pjX} dự án đã xong</button>` : ""}</section>
  <div class="g3">${box("Việc trễ lâu nhất", "", od.slice(0, 5).map(r => li(r, `${esc(r.t.outlet)}, ${esc(r.t.pic || "chưa giao")}`, `<b class="r s-qh">${r.d.tre} ngày</b>`)), "Không có việc nào quá hạn.", od.length > 5 ? `<button class="lnk" data-kpi="qh">Xem cả ${od.length} việc trễ</button>` : "")}
  ${box("Mốc 30 ngày tới", "", ms.slice(0, 5).map(r => li(r, `${esc(r.t.outlet)}, ${daysTo(r.d.O).toLowerCase()}`, `<b class="r">${fDn(r.d.O).slice(0, 5)}</b>`)), "Không có mốc nào trong 30 ngày tới.")}
  <section class="card"><h2>Khối lượng tuần này</h2>${ld.length ? `<div class="wl">${ld.map(r => { const n = r.cells[0].length; return `<button data-taig="${esc(r.n)}">${who(r.n)}<span class="mb"><i class="${n > mx ? "bad" : ""}" style="width:${Math.min(100, n / mx * 100)}%"></i></span><b class="${n > mx ? "s-qh" : ""}">${n}</b></button>`; }).join("")}</div><button class="lnk" data-go="khoi-luong">Xem 8 tuần tới</button>` : `<p class="muted">Chưa có việc nào giao cho người cụ thể.</p>`}</section></div>
  <details class="card more" id="dsB"${st.det ? " open" : ""}><summary>Bảng số liệu theo outlet và bộ phận</summary>${distTable(rs, "outlet", CFG.outlets.map(o => o.ten))}<div style="height:20px"></div>${distTable(rs, "bp", CFG.bps.map(b => b.ten))}</details>`;
}

/* ---------- DỰ ÁN ---------- */
const pjFind = id => P.projects(all()).find(x => x.r.t.id === id);
/* Ngày xong của dự án: ngày xong muộn nhất trong dự án và việc con */
const pjQ = x => Math.max(0, x.r.d.Q ?? 0, ...x.kids.map(k => k.d.Q ?? 0));
/* Lệch so với kế hoạch gốc, tính theo ngày xong muộn nhất */
function slip(x) { const b = P.dn(x.r.t.bl?.dl); return b == null ? null : Math.max(x.r.d.O ?? 0, ...x.kids.map(k => k.d.Q ?? k.d.O ?? 0)) - b; }
const slipTxt = n => n == null ? "" : n > 0 ? `<b class="s-qh">Chậm ${n} ngày</b>` : n < 0 ? `<b class="s-ht">Sớm ${-n} ngày</b>` : "Đúng kế hoạch gốc";
function pjTable(L) {
  return `<div class="tbw" data-ks="pj"><table class="tb pjt" style="min-width:980px"><colgroup><col><col style="width:132px"><col style="width:168px"><col style="width:168px"><col style="width:118px"><col style="width:132px"></colgroup><thead><tr><th class="tn">Dự án</th><th>Sức khoẻ</th><th>Phụ trách</th><th>Tiến độ</th><th>Ngân sách</th><th>Hạn</th></tr></thead><tbody>${L.map(x => { const { r, h } = x, t = r.t, pct = Math.round(r.d.tienHL * 100), use = x.plan ? x.spent / x.plan : null, sl = slip(x); return `<tr class="tr"><td class="tn" style="--g:${esc(ocol(t.outlet))}"><div class="pn1"><button class="nm1" data-pj="${esc(t.id)}">${esc(t.ten)}</button><small>${ochip(t.outlet)}${esc(t.cap)}</small></div></td><td><span title="${esc(h.why)}">${hl(h)}</span></td><td>${cell(r, "pic")}</td><td><div class="pg2"><span class="mb"><i class="${h.k === "do" ? "bad" : ""}" style="width:${pct}%"></i></span><span class="num">${pct}%</span><small>${x.kids.length ? `${x.done}/${x.kids.length} việc con xong` : "Chưa có việc con"}</small></div></td><td><div class="two1">${x.plan ? `<span class="num">${money(x.plan)}</span><small${use > 1 ? ' class="s-qh"' : ""}>đã chi ${x.spent ? pc(use) : "0%"}</small>` : x.spent ? `<span class="num">${money(x.spent)}</span><small>chưa có kế hoạch chi</small>` : `<small>Chưa có</small>`}</div></td><td><div class="two1"><span class="num">${fDn(r.d.O) || "–"}</span><small>${h.k === "xong" && pjQ(x) ? "xong " + fDn(pjQ(x)) : sl != null ? slipTxt(sl) : r.d.O == null ? "" : r.d.Q != null ? "đã xong" : r.d.O < D0 ? `<b class="s-qh">trễ ${D0 - r.d.O} ngày</b>` : daysTo(r.d.O).toLowerCase()}</small></div></td></tr>`; }).join("")}</tbody></table></div>`;
}
function vDA() {
  if (loaded && !TASKS.size) return `<h1>Dự án</h1>` + emptyAll();
  if (st.pj) { const x = pjFind(st.pj); if (x) return vPj(x); if (loaded) st.pj = ""; }
  const qn = plain(st.pjQ || "").trim(), L = P.projects(all()).filter(x => { const a = [x.r, ...x.kids]; return (!st.outlet || a.some(r => r.t.outlet === st.outlet)) && (!st.bp || a.some(r => r.t.bp === st.bp)) && (!qn || plain(x.r.t.ten + " " + x.r.t.id).includes(qn)); });
  const xong = x => x.h.k === "xong", run = L.filter(x => !xong(x)), fin = L.filter(xong).sort((a, b) => pjQ(b) - pjQ(a)), n = k => L.filter(x => x.h.k === k).length, S = st.pjS || "", H = S === "xong" ? "" : st.pjH;
  const G = [["Đang triển khai", S === "xong" ? [] : run.filter(x => !H || x.h.k === H)], ["Đã xong", S === "run" || H ? [] : fin]].filter(g => g[1].length);
  const s1 = (k, l, c) => `<button data-pjs="${k}" aria-pressed="${S === k}">${l} <b>${c}</b></button>`, f = (k, l) => n(k) || H === k ? `<button data-pjh="${k}" aria-pressed="${H === k}"><i class="h-${k}"></i>${l}<b>${n(k)}</b></button>` : "";
  const loc = st.outlet || st.bp || qn || H, hid = P.projects(all()).length - L.length;
  return `<div class="row"><h1>Dự án</h1><span class="sp"></span>${can("create") && !ME?.bp ? `<button data-act="mau">Tạo từ mẫu</button>` : ""}${can("create") ? `<button class="pri" data-act="newPj">${ic("plus")}Thêm dự án</button>` : ""}</div><p class="sub">${n("do") ? `<b class="s-qh">${n("do")} dự án, hạng mục có nguy cơ</b>, ` : ""}${run.length} đang triển khai, ${fin.length} đã xong</p>
  <div class="hf"><div class="tabs2" role="group" aria-label="Lọc theo tình trạng dự án">${s1("", "Tất cả", L.length)}${s1("run", "Đang triển khai", run.length)}${s1("xong", "Đã xong", fin.length)}</div><input id="pjQ" type="search" aria-label="Tìm dự án" placeholder="Tìm dự án theo tên, mã" value="${esc(st.pjQ || "")}">${S === "xong" ? "" : f("do", "Nguy cơ") + f("va", "Cần chú ý") + f("xa", "Đúng tiến độ")}</div>
  ${G.length ? G.map(([l, x]) => `<section class="blk"><h2>${l}<small>${x.length}</small></h2>${pjTable(x)}</section>`).join("") : `<div class="card empty">${loc ? `Không có dự án nào khớp bộ lọc${hid ? `, ${hid} dự án khác đang bị ẩn` : ""}. <button class="lnk" data-act="clearPj">Xem tất cả dự án</button>` : S === "xong" ? "Chưa có dự án nào xong." : S === "run" ? "Không có dự án nào đang triển khai." : "Chưa có dự án nào."}</div>`}
  <p class="note">Nguy cơ là có việc P1 đang trễ, cần chú ý là có việc khác trễ hoặc chờ duyệt. Tiến độ là số người phụ trách tự nhập ở dự án. Ngân sách lấy ở dự án, nếu dự án chưa ghi thì cộng từ việc con.</p>`;
}
function vPj(x) {
  const { r, h, kids } = x, t = r.t, R = [r, ...kids], crit = P.critical(R), sl = slip(x), tab = st.pjTab || "viec", last = [...(t.cm || [])].pop(), use = x.plan ? x.spent / x.plan : null, ed = canEditT(t);
  const f = (l, v, s) => `<div><dt>${l}</dt><dd>${v}</dd>${s ? `<small>${s}</small>` : ""}</div>`;
  const order = tree([...R].sort(byN));
  return `<div class="row"><button class="ghost icb" data-act="pjBack" aria-label="Về danh sách dự án">${ic("back")}</button><h1 class="lg0">${esc(t.ten)}</h1>${hl(h)}<span class="sp"></span>${can("create") && !ME?.bp ? `<button data-act="pjCopy">${ic("copy")}Nhân bản</button>` : ""}${ed ? `<button data-act="pjBase">${ic("flag")}${t.bl ? "Chốt lại kế hoạch gốc" : "Chốt kế hoạch gốc"}</button>` : ""}<button class="pri" data-open="${esc(t.id)}">${ed ? "Cập nhật dự án" : "Xem hồ sơ"}</button></div><p class="sub">${ochip(t.outlet)}, ${esc(t.bp)}. ${h.why}.</p>
  <dl class="facts">${f("Phụ trách", who(t.pic))}${f("Thời gian", `${fDn(r.d.N).slice(0, 5)} đến ${fDn(r.d.O)}`, sl != null ? slipTxt(sl) : ed ? "chưa chốt kế hoạch gốc" : "")}${f("Tiến độ", Math.round(r.d.tienHL * 100) + "%", kids.length ? `${x.done}/${kids.length} việc con xong` : "")}${f("Ngân sách", x.plan ? money(x.plan) : "–", x.plan ? `đã chi ${x.spent ? pc(use) : "0%"}` : "")}${f("Đường găng", crit.size ? crit.size + " việc" : "–", crit.size ? "trễ việc này là trễ cả dự án" : "khai việc phải xong trước để tính")}</dl>
  ${last ? `<button class="upd" data-open="${esc(t.id)}">${ava(last.by)}<span><b>${esc(last.by)}</b><time>${ago(last.at)}</time><br>${cmHtml(last.msg)}</span></button>` : ""}${t.vuong ? `<p class="msg warn"><b>Vướng mắc:</b> ${esc(t.vuong)}</p>` : ""}
  <div class="tabs2 sm" role="group" aria-label="Cách xem">${[["viec", "Việc con"], ["gantt", "Gantt"]].map(([k, l]) => `<button data-pjt="${k}" aria-pressed="${tab === k}">${l}</button>`).join("")}</div>
  ${tab === "gantt" ? `<div class="row" style="margin:0 0 10px">${zoomSeg()}</div>` + glg + gantt(order.filter(y => y.d.N != null && y.d.O != null).map(y => ({ r: y, dp: y.dp, par: y.t.id === t.id })), { crit }) : board([{ k: t.id, l: t.ten, c: ocol(t.outlet), rows: tree([...kids].sort(byN)), pre: { parent: t.id, outlet: t.outlet, bp: t.bp, nhom: t.nhom } }], ["tt", "pic", "dl", "uu", "tien", "bp"], { hide: 1, key: "pjd" }) + (kids.length ? "" : `<p class="note">Dự án này chưa có việc con. Gõ tên việc vào dòng trên rồi Enter để tách việc.</p>`)}`;
}
/* Chốt kế hoạch gốc: chụp lại ngày của dự án và mọi việc con để về sau so lệch */
function pjBase() {
  const x = pjFind(st.pj); if (!x) return; const ids = [x.r, ...x.kids].filter(r => r.d.N != null && r.d.O != null && canEditT(r.t)).map(r => r.t.id), end = Math.max(...[x.r, ...x.kids].map(r => r.d.O ?? 0));
  ask(`<h2>${x.r.t.bl ? "Chốt lại" : "Chốt"} kế hoạch gốc?</h2><p>Lưu ngày hiện tại của ${ids.length} việc làm mốc so sánh. Về sau dời ngày thì app báo dự án chậm hay sớm bao nhiêu ngày so với mốc này.</p>`, "Chốt", () => quick(ids, v => { v.bl = { bd: v.bdkh, dl: v.id === st.pj ? P.ds(end) : v.dlkh, at: Date.now() }; }, { log: "Chốt kế hoạch gốc", msg: "Đã chốt kế hoạch gốc" }));
}
/* Tạo dự án từ mẫu, hoặc từ một dự án đang có */
const picFor = (bp, outlet) => (CFG.pics.find(p => p.bp === bp && p.outlet === outlet && outlet !== "Toàn hệ thống") || CFG.pics.find(p => p.bp === bp && p.outlet === "Toàn hệ thống"))?.ten || "";
function pjAsTpl(x) {
  const m = x.r.d.O, o = [...x.kids].filter(k => k.d.N != null && k.d.O != null).sort((a, b) => a.d.N - b.d.N), ix = new Map(o.map((k, i) => [k.t.id, i]));
  return { ma: "copy", ten: "Nhân bản: " + x.r.t.ten, moc: "Hạn của dự án mới", goi: x.r.t.ten, bpT: x.r.t.bp, nhom: x.r.t.nhom, outlet: x.r.t.outlet, tu0: x.r.d.N - m, viec: o.map((k, i) => ({ ten: k.t.ten, bpT: k.t.bp, nhom: k.t.nhom, uu: k.t.uu, pic: k.t.pic, outlet: k.t.outlet, deliv: k.t.deliv, kpi: k.t.kpi, cap: k.t.cap, tu: k.d.N - m, den: k.d.O - m, sau: (k.t.dep || []).map(d => ix.get(d)).filter(j => j != null && j !== i), ck: k.t.ck })) };
}
function tplOpen(copy) {
  const T = copy ? [copy] : window.PMO_MAU; let i = 0;
  $("mbx").innerHTML = `<form id="tpF"><h2>${copy ? "Nhân bản dự án" : "Tạo dự án từ mẫu"}</h2>${copy ? "" : `<div class="tps" role="radiogroup" aria-label="Mẫu">${T.map((m, k) => `<label><input type="radio" name="tp" value="${k}"${k ? "" : " checked"}><b>${esc(m.ten)}</b><small>${m.viec.length} việc</small></label>`).join("")}</div>`}
  <div class="form"><label class="w2">Tên dự án<input id="tp_ten" maxlength="120" required value="${esc(T[0].goi)}"></label><label>Outlet<select id="tp_out" required>${opts(myOuts(), copy?.outlet || st.outlet || (myOuts().length === 1 ? myOuts()[0] : ""), "Chọn")}</select></label><label><span id="tp_ml"></span><input type="date" id="tp_moc" required value="${P.ds(D0 + 40)}"></label></div><div id="tp_pv"></div>
  <div class="row mf"><button type="button" data-x="1">Thôi</button><button class="pri" id="tp_go">Tạo dự án</button></div></form>`;
  $("mbx").classList.add("wide"); $("modal").classList.add("open");
  const close = () => { $("modal").classList.remove("open"); $("mbx").classList.remove("wide"); };
  const draw = () => { const m = T[i], at = P.dn($("tp_moc").value); $("tp_ml").textContent = m.moc; const late = at == null ? 0 : m.viec.filter(v => at + v.tu < D0).length; $("tp_pv").innerHTML = `<ol class="plan">${m.viec.map(v => `<li><b>${esc(v.ten)}</b><span>${at == null ? "" : dShort(at + v.tu) + (v.den !== v.tu ? " đến " + dShort(at + v.den) : "")}</span></li>`).join("")}</ol>${late ? `<p class="msg warn">${late} việc có ngày bắt đầu trước hôm nay. Chọn ngày xa hơn nếu cần đủ thời gian chuẩn bị.</p>` : ""}`; };
  draw(); $("tp_ten").focus(); $("tp_ten").setSelectionRange(999, 999);
  $("mbx").onclick = e => { if (e.target.closest("[data-x]")) close(); };
  $("tpF").onchange = e => { if (e.target.name === "tp") { const was = T[i].goi; i = +e.target.value; if ($("tp_ten").value === was) $("tp_ten").value = T[i].goi; } draw(); };
  $("tpF").onsubmit = async e => {
    e.preventDefault(); const m = T[i], at = P.dn($("tp_moc").value), outlet = $("tp_out").value, ten = $("tp_ten").value.trim(), go1 = $("tp_go"); if (!ten || !outlet || at == null) return;
    const last = at + Math.max(0, ...m.viec.map(v => v.den)); if (P.ds(last) > CFG.p.ketThuc) return toast("Dự án vượt ngày kết thúc kỳ báo cáo.");
    go1.disabled = true; const bpN = v => v.bpT || CFG.bps.find(b => b.ma === v.bp)?.ten || CFG.bps[0].ten, base = { uu: "P2", tt: "Chưa bắt đầu", tien: 0, bpph: [], duyet: "", bdtt: "", httt: "", nskh: "", cptt: "", kpi: "", vuong: "", link: "", deliv: "", parent: "" }, ids = []; let n = 0;
    try {
      const pbp = bpN(m), first = Math.min(m.tu0 ?? 0, ...m.viec.map(v => v.tu)), root = { ...base, cap: "Dự án", ten, outlet, bp: pbp, nhom: m.nhom, pic: picFor(pbp, outlet), bdkh: P.ds(at + first), dlkh: P.ds(last) };
      if (!await createTask(root, "Tạo từ mẫu: " + m.ten)) throw 0;
      for (const v of m.viec) { go1.textContent = `Đang tạo ${++n}/${m.viec.length}`; const bp = bpN(v), o2 = m.ma === "copy" && v.outlet !== m.outlet && outOk(v.outlet) ? v.outlet : outlet, t = { ...base, cap: v.cap || "Đầu việc", parent: root.id, ten: v.ten, outlet: o2, bp, nhom: v.nhom, uu: v.uu, deliv: v.deliv || "", kpi: v.kpi || "", pic: v.pic || picFor(bp, o2), bdkh: P.ds(at + v.tu), dlkh: P.ds(at + v.den), dep: v.sau.map(j => ids[j]).filter(Boolean) }; if (v.ck?.length) t.ck = v.ck.map(c => ({ t: c.t, d: 0 })); if (!await createTask(t, "Tạo từ mẫu: " + m.ten)) throw 0; ids.push(t.id); }
      close(); toast(`Đã tạo dự án với ${m.viec.length} việc`); st.pj = root.id; st.pjTab = "viec"; go("du-an");
    } catch (err) { go1.disabled = false; go1.textContent = "Tạo dự án"; close(); toast(n > 1 ? `Mới tạo được ${n - 1}/${m.viec.length} việc rồi bị lỗi. Mở dự án để kiểm tra.` : "Không tạo được dự án. Thử lại sau."); render(); }
  };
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
  return `<h1>Việc của tôi</h1><p class="sub">${ap.length || W.length ? [ap.length && `${ap.length} việc chờ bạn duyệt`, W.length && `${W.length} việc cần theo dõi`].filter(Boolean).join(", ") : "Bạn không có việc nào đang chờ"}. Gồm việc bạn phụ trách, việc bạn là người duyệt và việc con của các việc đó${done ? `. ${done} việc đã xong trong 30 ngày qua` : ""}.</p>
  ${ap.map(aprCard).join("")}
  ${G.map(([l, x]) => box(l, x.length + " việc", x.map(r => li(r, `<b class="rl">${r.rel}</b>${esc([r.t.outlet, r.t.pic || "chưa có PIC", r.t.uu, "đã làm " + pc(r.d.tienHL)].join(", "))}${r.t.vuong ? `<br>Vướng: ${esc(r.t.vuong)}` : ""}`, state(r))))).join("")}
  ${!ap.length && !G.length ? `<div class="card calm">Chưa có việc nào giao cho chức danh này. <a href="#cong-viec">Xem toàn bộ công việc</a></div>` : ""}`;
}

/* ---------- TÌM NHANH (không phân biệt dấu) ---------- */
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
  return `${headCV(`Tháng ${m}/${y}: ${mo.length} việc, ${cnt("qh")} quá hạn. Đổi tháng ở bộ lọc.`)}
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
  return `<h1>Hiệu quả</h1><p class="sub">${S.C ? `Điểm toàn hệ thống ${n1(S.L)}, xếp loại ${S.M}` : "Chưa có việc đến hạn trong kỳ này"}. Tính trên việc có deadline trong kỳ, không gồm hủy, cắt tại ngày mốc ${fDn(D0)}. Điểm = ${CFG.p.w.map((w, i) => Math.round(w * 100) + "% " + ["đúng hạn", "hoàn thành", "tiến độ có trọng số", "hoàn thành P1", "tuân thủ ngân sách"][i]).join(" + ")}.</p>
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
  const v = P.setTT(clone(t), "Hoàn thành", P.ds(D0)); if (hardErr(v).length) return openTask(id);
  ask(`<h2>Đánh dấu đã xong?</h2><p>${esc(t.ten)}. Ngày hoàn thành: ${fD(v.httt)}.</p>`, "Đã xong", () => setTTq([id], "Hoàn thành"));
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
  if (st.cv === "loi") rs = rs.filter(r => r.d.loi !== "OK");
  if (st.cvSys) rs = rs.filter(r => st.cvSys === "sd" ? r.d.co === "Sắp đến hạn" : st.cvSys === "sk" ? r.d.sys === "Sắp triển khai" : st.cvSys === "chan" ? r.d.Q == null && P.blockers(r.t, TASKS).length : P.grp(r.d.sys) === st.cvSys);
  if (st.cvUu) rs = rs.filter(r => r.t.uu === st.cvUu);
  if (st.cvPic) rs = rs.filter(r => (r.t.pic || "–") === st.cvPic);
  const q = plain(st.q).trim();
  if (q) rs = rs.filter(r => plain([r.t.id, r.t.ten, r.t.pic, r.t.deliv, r.t.vuong].join(" ")).includes(q));
  return rs.sort(sortCode);
}
const GRP = { da: "Dự án", tt: "Trạng thái", pic: "Người phụ trách", han: "Hạn", bp: "Bộ phận", outlet: "Outlet", uu: "Ưu tiên", khong: "Không nhóm" };
const COLS = {
  tt: { l: "Trạng thái", w: 132, s: r => CFG.tts.indexOf(r.t.tt) }, pic: { l: "Phụ trách", w: 190, s: r => r.t.pic || "~" }, dl: { l: "Hạn", w: 140, s: r => r.d.O ?? 1e9 }, uu: { l: "Ưu tiên", w: 78, s: r => r.t.uu }, tien: { l: "Tiến độ", w: 128, s: r => r.d.tienHL },
  out: { l: "Outlet", w: 158, s: r => r.t.outlet }, bp: { l: "Bộ phận", w: 130, s: r => r.t.bp }, bd: { l: "Bắt đầu", w: 104, s: r => r.d.N ?? 1e9 }, ns: { l: "Ngân sách", w: 112, s: r => +r.t.nskh || 0 }, vm: { l: "Vướng mắc", w: 220, s: r => r.t.vuong || "~" }
};
const colsOn = () => (st.cols || ["tt", "pic", "dl", "uu", "tien", "out", "bp"]).filter(k => COLS[k]);
const SEL = new Set(); const QA = { key: null, val: "" };
/* Gốc dự án của một việc */
function rootOf(t) { let q = t; const seen = new Set([t.id]); while (q.parent && TASKS.has(q.parent) && !seen.has(q.parent)) { q = TASKS.get(q.parent); seen.add(q.id); } return q; }
function tree(rs) {
  const ids = new Set(rs.map(r => r.t.id)), kids = {}, roots = [], out = [], seen = new Set();
  rs.forEach(r => { if (r.t.parent && ids.has(r.t.parent) && r.t.parent !== r.t.id) (kids[r.t.parent] = kids[r.t.parent] || []).push(r); else roots.push(r); });
  const walk = (r, dp) => { if (seen.has(r.t.id)) return; seen.add(r.t.id); r.dp = dp; out.push(r); (kids[r.t.id] || []).forEach(k => walk(k, dp + 1)); };
  roots.forEach(r => walk(r, 0)); rs.forEach(r => walk(r, 0)); return out;
}
const byN = (a, b) => (a.d.N ?? 1e9) - (b.d.N ?? 1e9) || (a.d.O ?? 1e9) - (b.d.O ?? 1e9) || sortCode(a, b);
function groups(rs, by) {
  const G = new Map(), add = (k, r, o) => { if (!G.has(k)) G.set(k, { k, rows: [], ...o }); G.get(k).rows.push(r); };
  if (by === "da") {
    const hasKid = new Set([...TASKS.values()].map(t => t.parent).filter(Boolean)), h = new Map(P.projects(all()).map(x => [x.r.t.id, x]));
    for (const r of rs) { const g = rootOf(r.t); if (hasKid.has(g.id)) add(g.id, r, { l: g.ten, pj: g.id, h: h.get(g.id)?.h, c: ocol(g.outlet), pre: { parent: g.id, outlet: g.outlet, bp: g.bp, nhom: g.nhom } }); else add("~", r, { l: "Việc độc lập", c: "var(--ct)", pre: {} }); }
    const rk = { do: 0, va: 1, xa: 2, xong: 3 }, L = [...G.values()].sort((a, b) => (a.k === "~") - (b.k === "~") || (rk[a.h?.k] ?? 2) - (rk[b.h?.k] ?? 2)); L.forEach(g => g.rows = tree(g.rows.sort(byN))); return L;
  }
  if (by === "han") { const wk = D0 + 7 - (new Date(D0 * P.MS).getUTCDay() || 7), B = [["Quá hạn", r => r.d.sys === "Quá hạn", "var(--qh)"], ["Tuần này", r => r.d.O <= wk, "var(--tGold)"], ["Tuần sau", r => r.d.O <= wk + 7, "var(--dx)"], ["Trong 30 ngày", r => r.d.O <= D0 + 30, "var(--acc)"], ["Xa hơn", () => true, "var(--ct)"]]; B.forEach(b => G.set(b[0], { k: b[0], l: b[0], c: b[2], rows: [], pre: {} })); G.set("x", { k: "x", l: "Đã xong hoặc hủy", c: "var(--ht)", rows: [], pre: {} }); for (const r of rs) G.get(r.d.Q != null || r.d.sys === "Hủy" ? "x" : r.d.O == null ? "Xa hơn" : B.find(b => b[1](r))[0]).rows.push(r); return [...G.values()].filter(g => g.rows.length).map(g => (g.rows.sort((a, b) => a.d.O - b.d.O), g)); }
  if (by === "khong") return [{ k: "all", l: "Tất cả việc", c: "var(--acc)", rows: tree(rs), pre: {} }];
  const ord = { tt: CFG.tts, bp: CFG.bps.map(b => b.ten), outlet: CFG.outlets.map(o => o.ten), uu: CFG.uus.map(u => u.ma) }[by] || [...new Set(rs.map(r => r.t.pic || ""))].sort((a, b) => !a - !b || a.localeCompare(b));
  const key = r => r.t[by] || "", col = k => by === "outlet" ? ocol(k) : by === "tt" ? `var(--${ttc(k)})` : by === "uu" ? `var(--${k.toLowerCase()})` : "var(--acc)";
  for (const k of ord) G.set(k, { k: k || "–", l: k ? (by === "uu" ? k + ", " + (CFG.uus.find(u => u.ma === k)?.mota || "") : k) : "Chưa giao", c: col(k), rows: [], pre: k ? { [by]: k } : {}, who: by === "pic" });
  for (const r of rs) { const k = key(r); if (!G.has(k)) G.set(k, { k: k || "–", l: k || "Chưa điền", c: "var(--ct)", rows: [], pre: {} }); G.get(k).rows.push(r); }
  return [...G.values()].filter(g => g.rows.length);
}
/* Thanh cơ cấu theo trạng thái, dùng ở đầu nhóm và trang dự án */
const battery = rs => { const n = CFG.tts.map(t => [t, rs.filter(r => (r.t.tt || CFG.tts[0]) === t).length]).filter(x => x[1]); return `<span class="batt" role="img" aria-label="${esc(n.map(x => x[0] + " " + x[1]).join(", "))}" title="${esc(n.map(x => x[0] + ": " + x[1]).join("\n"))}">${n.map(([t, k]) => `<i class="${ttc(t)}" style="flex:${k}"></i>`).join("")}</span>`; };
function cell(r, k, ro) {
  const { t, d } = r, ed = !ro && canEditT(t), id = esc(t.id), b = (f, cls, h, lab) => ed ? `<button class="ce ${cls}" data-ed="${f}" data-id="${id}" aria-haspopup="true" aria-label="${esc(lab)}">${h}</button>` : `<span class="ce ${cls}">${h}</span>`;
  if (k === "tt") return b("tt", "st " + ttc(t.tt), esc(t.tt || CFG.tts[0]), "Trạng thái: " + (t.tt || CFG.tts[0]));
  if (k === "pic" && SELF && !can("edit")) return `<span class="ce">${who(t.pic)}</span>`; // chỉ sửa việc của mình thì không giao lại cho người khác được
  if (k === "pic") return b("pic", "", who(t.pic), "Phụ trách: " + (t.pic || "chưa giao"));
  if (k === "uu") return b("uu", "", `<b class="uu ${esc(t.uu)}">${esc(t.uu || "–")}</b>`, "Ưu tiên " + t.uu);
  if (k === "tien") { const n = Math.round(d.tienHL * 100); return b("tien", "", `<span class="mb"><i class="${d.sys === "Quá hạn" ? "bad" : ""}" style="width:${n}%"></i></span><span class="num">${n}%</span>`, `Tiến độ ${n}%`); }
  if (k === "dl") { const late = d.sys === "Quá hạn", soon = d.co === "Sắp đến hạn"; return b("dlkh", "dt" + (late ? " late" : soon ? " soon" : ""), `<span>${fD(t.dlkh).slice(0, 5) || "–"}${t.dlkh && t.dlkh.slice(0, 4) !== P.ds(D0).slice(0, 4) ? "/" + t.dlkh.slice(2, 4) : ""}</span>${late ? `<small>trễ ${d.tre} ngày</small>` : soon ? `<small>${daysTo(d.O).toLowerCase()}</small>` : t.dlDX ? `<small>xin ${fD(t.dlDX).slice(0, 5)}</small>` : ""}`, "Hạn " + fD(t.dlkh)); }
  if (k === "bd") { const slow = t.tt === "Chưa bắt đầu" && d.N < D0 && d.Q == null; return b("bdkh", "dt" + (slow ? " soon" : ""), `<span>${fD(t.bdkh).slice(0, 5) || "–"}</span>${slow ? "<small>chưa làm</small>" : ""}`, "Bắt đầu " + fD(t.bdkh)); }
  if (k === "out") return ochip(t.outlet); if (k === "bp") return esc(t.bp);
  if (k === "ns") return t.nskh ? `<span class="num">${money(+t.nskh)}</span>` : ""; if (k === "vm") return `<span class="cut">${esc(t.vuong)}</span>`;
  return "";
}
/* Dấu hiệu nhỏ cạnh tên việc */
function marks(r) {
  const { t, d } = r, bl = d.Q == null ? P.blockers(t, TASKS) : [], ck = t.ck || [], m = [];
  if (bl.length) m.push(`<span class="mk bad" title="${esc("Chờ xong: " + bl.map(x => x.ten).join("; "))}">${ic("link")}Chờ ${bl.length} việc</span>`);
  if ((t.appr || "").startsWith("Chờ")) m.push(`<span class="mk warn">${esc(t.appr)}</span>`); else if (t.appr === "Từ chối") m.push(`<span class="mk bad">Bị từ chối</span>`);
  if (d.loi !== "OK") m.push(`<span class="mk bad">${esc(d.loi[0] + d.loi.slice(1).toLowerCase())}</span>`);
  if (ck.length) m.push(`<span class="mk" title="Mục kiểm tra">${ic("check")}${ck.filter(c => c.d).length}/${ck.length}</span>`);
  if (t.cm?.length) m.push(`<span class="mk" title="Trao đổi">${ic("chat")}${t.cm.length}</span>`);
  if (t.lap) m.push(`<span class="mk" title="${esc(P.LAP[t.lap])}">${ic("loop")}</span>`);
  return m.join("");
}
/* Bảng nhóm được, sửa ngay trên ô. o: {key, hide, noSel, open} */
function board(G, cols, o = {}) {
  const so = st.sort, W = 44 + 330 + cols.reduce((s, c) => s + COLS[c].w, 0), shut = st.shut || {};
  let left = st.lim;
  return `<div class="tbw" data-ks="${o.key || "tb"}"><table class="tb" style="min-width:${W}px"><colgroup><col style="width:44px"><col>${cols.map(c => `<col style="width:${COLS[c].w}px">`).join("")}</colgroup>
  <thead><tr><th class="ck"></th><th class="tn"><button data-sort="ten">Công việc${so?.k === "ten" ? ic("sort") : ""}</button></th>${cols.map(c => `<th${so?.k === c ? ` aria-sort="${so.d > 0 ? "ascending" : "descending"}"` : ""}><button data-sort="${c}">${COLS[c].l}${so?.k === c ? ic("sort") : ""}</button></th>`).join("")}</tr></thead>
  ${G.map(g => {
    const gk = (o.key || st.grp || "da") + ":" + g.k, off = shut[gk]; let rs = g.rows;
    if (so) { const f = so.k === "ten" ? r => r.t.ten : COLS[so.k]?.s; if (f) rs = [...rs].sort((a, b) => { const x = f(a), y = f(b); return (typeof x === "string" ? x.localeCompare(y) : x - y) * so.d; }).map(r => ({ ...r, dp: 0 })); }
    const live = g.rows.filter(r => r.d.sys !== "Hủy"), od = live.filter(r => r.d.sys === "Quá hạn").length, avg = live.length ? live.reduce((s, r) => s + r.d.tienHL, 0) / live.length : 0, ids = rs.filter(r => canEditT(r.t)).map(r => r.t.id), allOn = ids.length && ids.every(i => SEL.has(i));
    const show = off ? [] : rs.slice(0, Math.max(0, left)); left -= show.length;
    return `<tbody style="--g:${esc(g.c)}">${o.hide ? "" : `<tr class="gh"><td class="ck">${ids.length ? `<input type="checkbox" data-selg="${esc(ids.join(" "))}" aria-label="Chọn cả nhóm ${esc(g.l)}"${allOn ? " checked" : ""}>` : ""}</td><td colspan="${cols.length + 1}"><div class="ghi"><button class="gt" data-shut="${esc(gk)}" aria-expanded="${!off}">${ic("chev")}${g.who ? ava(g.k === "–" ? "" : g.l) : ""}<b>${esc(g.l)}</b><span>${g.rows.length}</span></button>${g.h ? hl(g.h) : ""}${g.pj ? `<button class="lnk" data-pj="${esc(g.pj)}">Mở dự án</button>` : ""}<span class="gs1">${od ? `<b class="s-qh">${od} quá hạn</b>` : ""}<span class="num">${pc(avg)}</span>${battery(g.rows)}</span></div></td></tr>`}
    ${show.map(r => { const id = esc(r.t.id), on = SEL.has(r.t.id), root = o.hide !== 1 && g.pj === r.t.id; return `<tr class="tr${on ? " on" : ""}${r.d.Q != null || r.d.sys === "Hủy" ? " dn1" : ""}"><td class="ck">${canEditT(r.t) ? `<input type="checkbox" data-sel="${id}" aria-label="Chọn ${esc(r.t.ten)}"${on ? " checked" : ""}>` : ""}</td><td class="tn" style="--dp:${root ? 0 : r.dp || 0}"><div><button class="nm1${root ? " root" : ""}" data-open="${id}">${esc(r.t.ten)}</button>${root ? `<span class="mk">${esc(r.t.cap)}</span>` : ""}${marks(r)}</div></td>${cols.map(c => `<td class="k-${c}">${cell(r, c)}</td>`).join("")}</tr>`; }).join("")}
    ${!off && can("create") && !o.noAdd ? `<tr class="qa"><td></td><td colspan="${cols.length + 1}"><label>${ic("plus")}<input id="qa_${esc(gk)}" data-qa="${esc(JSON.stringify(g.pre || {}))}" maxlength="120" placeholder="Thêm việc" aria-label="Thêm việc vào ${esc(g.l)}" value="${QA.key === gk ? esc(QA.val) : ""}"></label></td></tr>` : ""}</tbody>`;
  }).join("")}</table></div>`;
}
/* Gõ tên rồi Enter: đủ thông tin thì tạo luôn, thiếu thì mở hồ sơ để điền nốt */
async function quickAdd(inp) {
  const ten = inp.value.trim(), pre = JSON.parse(inp.dataset.qa || "{}"); if (!ten) return;
  const one = myOuts().length === 1 ? myOuts()[0] : "", v = { cap: "Đầu việc", outlet: st.outlet || one, bp: ME?.bp || st.bp || "", nhom: "", uu: "P3", tt: "Chưa bắt đầu", tien: 0, bpph: [], parent: "", pic: "", duyet: "", bdkh: P.ds(D0), dlkh: P.ds(D0 + 7), bdtt: "", httt: "", nskh: "", cptt: "", deliv: "", kpi: "", vuong: "", link: "", ...pre, ten };
  if (ME?.bp) v.bp = ME.bp; if (pre.tt) P.setTT(v, pre.tt, P.ds(D0));
  QA.key = null; QA.val = ""; const fid = inp.id;
  if (!v.outlet || !v.bp || !v.nhom || !outOk(v.outlet)) { inp.value = ""; return openTask(null, v); }
  inp.disabled = true;
  try { if (await createTask(v)) { toast("Đã thêm " + v.id + ", hạn " + fD(v.dlkh), ["Mở việc", () => openTask(v.id)]); } } catch (e) { toast("Không thêm được. Thử lại sau."); }
  render(); $(fid)?.focus();
}
async function createTask(v, note) {
  const bm = CFG.bps.find(b => b.ten === v.bp)?.ma, om = CFG.outlets.find(o => o.ten === v.outlet)?.ma;
  v.id = await newCode(bm, om); v.created = Date.now(); v.appr = v.duyet ? "Chờ duyệt" : ""; v.log = [];
  addLog(v, note || "Tạo công việc" + (v.duyet ? ", gửi " + v.duyet + " duyệt" : ""));
  if (!await put(v)) return false; TASKS.set(v.id, v); return true;
}
const SYSF = [{ v: "dx", l: "Đang xử lý" }, { v: "qh", l: "Quá hạn" }, { v: "sd", l: "Sắp đến hạn" }, { v: "chan", l: "Đang chờ việc khác" }, { v: "sk", l: "Sắp triển khai" }, { v: "ct", l: "Chưa triển khai" }, { v: "ht", l: "Hoàn thành" }, { v: "huy", l: "Hủy" }];
const viewBtns = () => `<span class="tl1">${st.mode === "kanban" ? "" : `<button data-act="grp" aria-haspopup="true">${ic("group")}Nhóm: ${GRP[st.grp || "da"]}</button><button data-act="cols" aria-haspopup="true">${ic("cols")}Cột</button>`}<button data-act="views" aria-haspopup="true">${ic("save")}Góc nhìn</button></span>`;
small.addEventListener("change", () => render());
/* Bộ lọc riêng của trang, đứng cùng hàng với bộ lọc chung */
function tools() {
  if (st.view === "gantt") return zoomSeg();
  if (st.view !== "cong-viec") return "";
  const ps = [...new Set([...TASKS.values()].map(t => t.pic || "–"))].sort(), on = [st.q, st.cvSys, st.cvUu, st.cvPic].some(Boolean);
  return `<input id="q" type="search" aria-label="Lọc theo chữ" placeholder="Lọc theo tên, mã" value="${esc(st.q)}"><select id="cvSys" aria-label="Tình trạng"${st.cvSys ? ' class="act"' : ""}>${opts(SYSF, st.cvSys, "Mọi tình trạng")}</select><select id="cvUu" aria-label="Ưu tiên"${st.cvUu ? ' class="act"' : ""}>${opts(CFG.uus.map(u => ({ v: u.ma, l: u.ma + ", " + u.mota })), st.cvUu, "Mọi ưu tiên")}</select><select id="cvPic" aria-label="Người phụ trách"${st.cvPic ? ' class="act"' : ""}>${opts(ps.map(p => ({ v: p, l: p === "–" ? "Chưa giao" : p })), st.cvPic, "Mọi người")}</select>${on ? `<button class="ghost" data-act="clearCv">Bỏ lọc trang</button>` : ""}${small.matches ? viewBtns() : ""}`;
}
function headCV(sub, x) { return `<div class="row"><h1>Công việc</h1><span class="sp"></span>${x || ""}</div><p class="sub">${sub}</p>`; }
function vCV() {
  const rs = cvRows(), err = rs.filter(r => r.d.loi !== "OK").length, od = rs.filter(r => r.d.sys === "Quá hạn").length;
  const head = headCV(`${rs.length} việc${od ? `, <b class="s-qh">${od} quá hạn</b>` : ""}${err || st.cv === "loi" ? `, <button class="lnk" data-cv="${st.cv === "loi" ? "all" : "loi"}">${st.cv === "loi" ? "đang xem việc lỗi dữ liệu, bấm để xem tất cả" : err + " việc có lỗi dữ liệu"}</button>` : ""}`, `<button data-act="export">Xuất Excel</button>${can("create") && !ME?.bp ? `<button data-act="mau">Tạo từ mẫu</button>` : ""}`);
  if (loaded && !TASKS.size) return head + emptyAll();
  if (!rs.length) return head + `<div class="card empty">Không có việc khớp bộ lọc. <button class="lnk" data-act="clearAll">Bỏ mọi bộ lọc</button></div>`;
  if (st.mode === "kanban") return head + kanban(rs);
  return head + board(groups(rs, st.grp || "da"), colsOn()) + (rs.length > st.lim ? `<div class="row" style="justify-content:center;margin:14px 0"><button data-act="more">Xem thêm ${Math.min(300, rs.length - st.lim)} việc</button></div>` : "");
}
function kanban(rs) {
  const cols = CFG.tts.filter(t => t !== "Hủy" || rs.some(r => r.t.tt === t));
  return `<div class="kb" data-ks="kb" style="--n:${cols.length}">${cols.map(tt => { const it = rs.filter(r => (r.t.tt || CFG.tts[0]) === tt).sort((a, b) => (a.d.O ?? 1e9) - (b.d.O ?? 1e9)); return `<section class="col ${ttc(tt)}" data-col="${esc(tt)}"><h2 class="hd"><i class="dotc ${ttc(tt)}"></i>${esc(tt)}<span>${it.length}</span></h2>${it.slice(0, 80).map(r => { const { t, d } = r, ed = canEditT(t); return `<article class="it" data-card="${esc(t.id)}"${ed ? ' draggable="true"' : ""}><div class="itm">${ochip(t.outlet)}<b class="uu ${esc(t.uu)}">${esc(t.uu)}</b></div><button class="o" data-open="${esc(t.id)}">${esc(t.ten)}</button>${marks(r) ? `<div class="mks">${marks(r)}</div>` : ""}${d.tienHL > 0 && d.tienHL < 1 ? `<span class="mb"><i class="${d.sys === "Quá hạn" ? "bad" : ""}" style="width:${Math.round(d.tienHL * 100)}%"></i></span>` : ""}<div class="itf">${cell(r, "pic")}${cell(r, "dl")}</div>${ed ? `<button class="mv" data-ed="tt" data-id="${esc(t.id)}" aria-haspopup="true">Đổi trạng thái</button>` : ""}</article>`; }).join("")}${it.length > 80 ? `<p class="muted small">Còn ${it.length - 80} việc, lọc bớt để xem.</p>` : ""}${!it.length ? `<p class="drop0">Kéo việc vào đây</p>` : ""}</section>`; }).join("")}</div>`;
}
/* Thanh thao tác hàng loạt */
function bulkBar() {
  for (const id of [...SEL]) if (!TASKS.has(id)) SEL.delete(id);
  const b = $("bulk"), n = SEL.size; b.hidden = !n || !["cong-viec", "du-an"].includes(st.view) || st.view === "cong-viec" && st.mode === "kanban"; if (b.hidden) return;
  b.innerHTML = `<b>${n} việc</b>${[["tt", "Trạng thái"], ["pic", "Phụ trách"], ["uu", "Ưu tiên"], ["dl", "Dời hạn"]].map(([k, l]) => `<button data-bulk="${k}" aria-haspopup="true">${l}</button>`).join("")}<button data-bulk="x">Xuất Excel</button>${[...SEL].some(i => canDelT(TASKS.get(i))) ? `<button data-bulk="del">Xoá</button>` : ""}<button data-bulk="off" aria-label="Bỏ chọn">${ic("x")}</button>`;
}
function bulkDo(el) {
  const k = el.dataset.bulk, ids = [...SEL], end = () => { SEL.clear(); render(); };
  if (k === "off") return end();
  if (k === "tt") return pick(el, ttItems(), "", v => setTTq(ids, v).then(end));
  if (k === "pic") return pick(el, picItems(), "–", v => quick(ids, x => { x.pic = v; }).then(end), { w: 280 });
  if (k === "uu") return pick(el, uuItems(), "", v => quick(ids, x => { x.uu = v; }).then(end));
  if (k === "dl") return pick(el, [["1", "Lùi 1 ngày"], ["3", "Lùi 3 ngày"], ["7", "Lùi 1 tuần"], ["14", "Lùi 2 tuần"], ["-1", "Sớm hơn 1 ngày"], ["-7", "Sớm hơn 1 tuần"]].map(([v, l]) => ({ v, h: l })), "", n => quick(ids, x => { const a = P.dn(x.bdkh), b = P.dn(x.dlkh); if (b == null) return "Việc chưa có hạn."; if (P.isDone(x)) return "Việc đã xong thì không dời hạn."; x.dlkh = P.ds(b + +n); if (a != null && (!x.bdtt || a > b + +n)) x.bdkh = P.ds(a + +n); }).then(end), { title: "Dời hạn, việc chưa bắt đầu thì dời cả ngày bắt đầu" });
  if (k === "x") return exportX(all().filter(r => SEL.has(r.t.id)).sort(sortCode), "PMO_da_chon_" + P.todayStr() + ".xlsx");
  if (k === "del") { const ok = ids.filter(i => canDelT(TASKS.get(i))); ask(`<h2>Xoá ${ok.length} việc?</h2><p>Việc sẽ bị xoá với mọi người và không lấy lại được.${ok.length < ids.length ? ` ${ids.length - ok.length} việc bạn không có quyền xoá sẽ được giữ lại.` : ""}</p>`, "Xoá", async () => { let n = 0; for (const id of ok) try { await db.doc("tasks/" + id).delete(); n++; } catch (e) {} toast(`Đã xoá ${n}/${ok.length} việc`); end(); }); }
}
/* Góc nhìn đã lưu: bộ lọc, cách nhóm, cột, sắp xếp; lưu trên thiết bị này */
const VK = ["nam", "thang", "outlet", "bp", "q", "cv", "cvSys", "cvUu", "cvPic", "mode", "grp", "cols", "sort"];
const views = () => { try { return JSON.parse(lsGet("pmo.views") || "[]"); } catch (e) { return []; } };
const V0 = [{ n: "Việc trễ theo người", p: { cvSys: "qh", grp: "pic" } }, { n: "Hạn tuần này", p: { grp: "han" } }, { n: "Đang chờ việc khác", p: { cvSys: "chan", grp: "da" } }, { n: "Việc P1 theo trạng thái", p: { cvUu: "P1", grp: "tt" } }];
function useView(p) { Object.assign(st, { nam: "", thang: "", outlet: "", bp: "", q: "", cv: "all", cvSys: "", cvUu: "", cvPic: "", mode: "bang", grp: "da", sort: null }, p); go("cong-viec"); }
function viewsPop(el) {
  const mine = views();
  if (!popOpen(el, `<p class="pt">Góc nhìn có sẵn</p><div class="pl0">${V0.map((v, i) => `<button data-v="s${i}">${esc(v.n)}</button>`).join("")}</div>${mine.length ? `<p class="pt">Góc nhìn của bạn</p><div class="pl0">${mine.map((v, i) => `<div class="pvr"><button data-v="m${i}">${esc(v.n)}</button><button data-v="d${i}" aria-label="Xoá góc nhìn ${esc(v.n)}">${ic("x")}</button></div>`).join("")}</div>` : ""}<div class="pvs"><input id="vn" maxlength="40" placeholder="Đặt tên góc nhìn đang mở" aria-label="Tên góc nhìn"><button class="pri" data-v="save">Lưu</button></div>`, 290)) return;
  const saveV = () => { const n = $("vn").value.trim(); if (!n) return $("vn").focus(); lsSet("pmo.views", JSON.stringify([...mine.filter(v => v.n !== n), { n, p: Object.fromEntries(VK.map(k => [k, st[k] ?? null])) }])); popClose(); render(); toast("Đã lưu góc nhìn " + n); };
  $("vn").onkeydown = e => { if (e.key === "Enter") saveV(); };
  $("pop").onclick = e => { const v = e.target.closest("[data-v]")?.dataset.v; if (!v) return; if (v === "save") return saveV(); const i = +v.slice(1); popClose(); if (v[0] === "s") useView(V0[i].p); else if (v[0] === "m") useView(mine[i].p); else { lsSet("pmo.views", JSON.stringify(mine.filter((_, j) => j !== i))); render(); } };
}

/* ---------- GANTT ---------- */
const ZOOM = { ngay: ["Ngày", 30], tuan: ["Tuần", 12], thang: ["Tháng", 4] };
const zoomSeg = () => `<div class="tabs2" role="group" aria-label="Độ phóng">${Object.entries(ZOOM).map(([k, z]) => `<button data-zoom="${k}" aria-pressed="${(st.zoom || "tuan") === k}">${z[0]}</button>`).join("")}</div><button data-act="gNow">Về hôm nay</button>`;
const RH = 38;
function gantt(L, o = {}) {
  /* L: [{hd}|{r}] theo thứ tự dòng */
  const R = L.filter(x => x.r).map(x => x.r), px = ZOOM[st.zoom || "tuan"][1];
  if (!R.length) return `<div class="card empty">Không có việc nào có ngày kế hoạch trong bộ lọc này.</div>`;
  let a = Math.min(D0, ...R.map(r => Math.min(r.d.N, P.dn(r.t.bl?.bd) ?? r.d.N))) - 10, b = Math.max(D0 + 30, ...R.map(r => Math.max(r.d.O, P.dn(r.t.bl?.dl) ?? 0))) + 21; if (b - a > 900) b = a + 900;
  const X = d => (d - a) * px, W = (b - a + 1) * px, H = L.length * RH, D = d => new Date(d * P.MS), idx = new Map(); L.forEach((x, i) => x.r && idx.set(x.r.t.id, i));
  const crit = o.crit || new Set(), mo = [], tk = [], we = [];
  for (let d = a; d <= b; d++) { const t = D(d), w = t.getUTCDay(); if (t.getUTCDate() === 1 || d === a) { const e = Math.min(b + 1, Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) / P.MS); mo.push(`<span style="left:${X(d)}px;width:${(e - d) * px}px">${(e - d) * px > 60 ? `Tháng ${t.getUTCMonth() + 1}${t.getUTCMonth() === 0 || d === a ? "/" + t.getUTCFullYear() : ""}` : (e - d) * px > 24 ? "T" + (t.getUTCMonth() + 1) : ""}</span>`); } if (px >= 30 ? true : px >= 12 && w === 1) tk.push(`<i style="left:${X(d)}px;width:${px >= 30 ? px : px * 7}px"${d === D0 ? ' class="now"' : ""}>${t.getUTCDate()}</i>`); if (px >= 12 && w === 6) we.push(`<s style="left:${X(d)}px;width:${px * 2}px"></s>`); }
  const bars = L.map((x, i) => {
    if (!x.r) return ""; const { t, d } = x.r, y = i * RH, w = Math.max(px, (d.O - d.N + 1) * px), late = d.sys === "Quá hạn", one = d.O === d.N && t.cap !== "Đầu việc", ed = canEditT(t) && d.Q == null, bn = P.dn(t.bl?.bd), bo = P.dn(t.bl?.dl), par = x.par;
    const tip = `${t.ten}\n${fD(t.bdkh)} đến ${fD(t.dlkh)}, ${t.pic || "chưa giao"}\nTiến độ ${pc(d.tienHL)}${late ? `, trễ ${d.tre} ngày` : ""}${bo != null && bo !== d.O ? `\nLệch kế hoạch gốc ${d.O - bo > 0 ? "+" : ""}${d.O - bo} ngày` : ""}`;
    return `${bo != null ? `<u style="left:${X(bn)}px;width:${(bo - bn + 1) * px}px;top:${y + 29}px"></u>` : ""}<div class="gb ${ttc(t.tt)}${late ? " late" : ""}${par ? " par" : ""}${one ? " ms" : ""}${crit.has(t.id) ? " crit" : ""}${ed ? " ed" : ""}" data-bar="${esc(t.id)}" style="left:${X(d.N)}px;width:${one ? RH - 16 : w}px;top:${y + 9}px" title="${esc(tip)}"><i style="width:${Math.round(d.tienHL * 100)}%"></i>${ed && !one ? "<em></em>" : ""}</div>${late ? `<b class="ov" style="left:${X(d.O + 1)}px;width:${Math.max(0, D0 - d.O) * px}px;top:${y + 18}px"></b>` : ""}<span class="gl1" style="left:${Math.max(X(d.N) + w, late ? X(D0 + 1) : 0) + 8}px;top:${y + 8}px">${esc(t.pic || "")}</span>`;
  }).join("");
  const arrows = R.flatMap(r => (r.t.dep || []).filter(i => idx.has(i)).map(i => { const p = L[idx.get(i)].r, x1 = X(p.d.O + 1), y1 = idx.get(i) * RH + RH / 2, x2 = X(r.d.N), y2 = idx.get(r.t.id) * RH + RH / 2, bad = r.d.N <= p.d.O && r.d.Q == null, dn1 = y2 > y1 ? 1 : -1; const path = x2 - x1 >= 14 ? `M${x1} ${y1}H${x1 + 7}V${y2}H${x2 - 1}` : `M${x1} ${y1}h6V${y2 - dn1 * RH / 2}H${x2 - 9}V${y2}H${x2 - 1}`; return `<path class="${bad ? "bad" : crit.has(r.t.id) && crit.has(i) ? "crit" : ""}" d="${path}"/><path class="hd ${bad ? "bad" : ""}" d="M${x2 - 6} ${y2 - 4}L${x2} ${y2}L${x2 - 6} ${y2 + 4}z"/>`; })).join("");
  return `<div class="gw" data-ks="gt" id="gw" data-a="${a}" data-px="${px}"><div class="gi" style="--w:${W}px"><div class="gc"><div class="gcl">Công việc</div><div class="gcr"><div class="gm">${mo.join("")}</div><div class="gd1">${tk.join("")}</div></div></div>
  <div class="gbd"><div class="gll">${L.map(x => x.hd ? `<div class="grw hd1">${x.hd}</div>` : `<div class="grw" style="padding-left:${14 + (x.dp || 0) * 16}px"><i class="dotc ${ttc(x.r.t.tt)}"></i><button data-open="${esc(x.r.t.id)}" title="${esc(x.r.t.ten)}"${x.par ? ' class="root"' : ""}>${esc(x.r.t.ten)}</button></div>`).join("")}</div>
  <div class="gr1" style="height:${H}px;background-size:100% ${RH}px">${we.join("")}${L.map((x, i) => x.hd ? `<p style="top:${i * RH}px"></p>` : "").join("")}<svg width="${W}" height="${H}" aria-hidden="true">${arrows}</svg>${bars}<div class="gnow" style="left:${X(D0) + px / 2}px"></div></div></div></div></div>`;
}
const glg = `<div class="lg1"><span><i class="t1"></i>Đang xử lý</span><span><i class="t3"></i>Hoàn thành</span><span><i class="t0"></i>Chưa bắt đầu</span><span><i class="lt"></i>Quá hạn</span><span><i class="bl"></i>Kế hoạch gốc</span><span><i class="cr"></i>Đường găng</span></div>`;
function vGantt() {
  let rs = byFilter(all()).filter(r => r.d.N != null && r.d.O != null && r.d.sys !== "Hủy"); const n = rs.length; rs = rs.slice(0, 300);
  const L = []; for (const g of groups(rs, "da")) { if (g.k === "~") { L.push({ hd: `<b>${esc(g.l)}</b>` }); g.rows.sort((a, b) => a.d.N - b.d.N).forEach(r => L.push({ r, dp: 0 })); } else g.rows.forEach(r => L.push({ r, dp: r.dp, par: r.t.id === g.pj })); }
  return headCV(`${n} việc${n > 300 ? ", đang hiện 300 việc đầu" : ""}. ${canWrite && !small.matches ? "Kéo thanh để dời ngày, kéo mép phải để đổi hạn." : ""}`) + glg + gantt(L);
}
/* Kéo thanh Gantt bằng chuột */
let drag = null;
document.addEventListener("pointerdown", e => {
  const b = e.target.closest(".gb"); if (!b || e.button) return;
  if (e.pointerType !== "mouse" || !b.classList.contains("ed")) { drag = { b, id: b.dataset.bar, dead: 1, x: e.clientX, y: e.clientY }; return; }
  e.preventDefault(); drag = { b, id: b.dataset.bar, x: e.clientX, y: e.clientY, px: +$("gw").dataset.px, l: parseFloat(b.style.left), w: parseFloat(b.style.width), end: e.target.tagName === "EM", n: 0 }; b.setPointerCapture(e.pointerId);
});
document.addEventListener("pointermove", e => { if (!drag || drag.dead) return; const n = Math.round((e.clientX - drag.x) / drag.px); if (Math.abs(e.clientX - drag.x) > 3) drag.mv = 1; drag.n = drag.end ? Math.max(n, 1 - Math.round(drag.w / drag.px)) : n; if (drag.end) drag.b.style.width = drag.w + drag.n * drag.px + "px"; else drag.b.style.left = drag.l + drag.n * drag.px + "px"; if (drag.mv) { const t = TASKS.get(drag.id); hint(drag.b, `${dShort(P.dn(t.bdkh) + (drag.end ? 0 : drag.n))} đến ${dShort(P.dn(t.dlkh) + drag.n)}`); } });
document.addEventListener("pointerup", async e => {
  const g = drag; drag = null; hint(); if (!g) return; if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4 && !g.n) return openTask(g.id); if (g.dead || !g.n) return;
  const n = await quick([g.id], v => { if (!g.end) v.bdkh = P.ds(P.dn(v.bdkh) + g.n); v.dlkh = P.ds(P.dn(v.dlkh) + g.n); if (v.dlkh > CFG.p.ketThuc) return "Hạn vượt ngày kết thúc kỳ báo cáo."; }); if (!n) render(); else if (g.n > 0) offerPush(g.id);
});
document.addEventListener("pointercancel", () => { if (drag && !drag.dead) render(); drag = null; hint(); });
function hint(at, s) { const h = $("hint"); h.hidden = !at; if (!at) return; const r = at.getBoundingClientRect(); h.textContent = s; h.style.left = Math.max(8, Math.min(innerWidth - 150, r.left)) + "px"; h.style.top = r.top - 32 + "px"; }

/* ---------- KHỐI LƯỢNG CÔNG VIỆC ---------- */
function vTai() {
  const N = 8, mx = Math.max(1, +CFG.p.tai || 4), X = P.load(all().filter(r => (!st.outlet || r.t.outlet === st.outlet) && (!st.bp || r.t.bp === st.bp)), D0, N), over = X.rows.filter(r => r.n && r.cells.some(c => c.length > mx)), free = X.rows.length;
  const s = st.taiO && X.rows.find(r => r.n === st.taiO.n), pickd = s ? s.cells[st.taiO.i] : null;
  return headCV(over.length ? `${over.length} người có tuần vượt ${mx} việc cùng lúc` : `Không ai vượt ${mx} việc cùng lúc trong ${N} tuần tới`) + (!free ? `<div class="card empty">Chưa có việc nào đang chờ làm trong bộ lọc này.</div>` : `
  <div class="tbw" data-ks="tai"><table class="tai"><thead><tr><th>Người phụ trách</th>${X.W.map((w, i) => `<th>${i ? "" : "<b>Tuần này</b>"}${dShort(w.a)} đến ${dShort(w.b)}</th>`).join("")}<th class="n">Đang mở</th></tr></thead><tbody>${X.rows.map(r => `<tr><td>${who(r.n)}${r.od ? `<small class="s-qh">${r.od} việc trễ</small>` : ""}</td>${r.cells.map((c, i) => { const q = c.length / mx; return `<td>${c.length ? `<button class="hc" data-tai="${esc(r.n)}" data-i="${i}" aria-pressed="${!!pickd && st.taiO.n === r.n && st.taiO.i === i}" style="--q:${Math.min(1, q)}"${c.length > mx ? ' data-over="1"' : ""} aria-label="${esc(r.n || "Chưa giao")}, tuần ${dShort(X.W[i].a)}: ${c.length} việc${c.length > mx ? ", quá tải" : ""}">${c.length}</button>` : `<span class="hc0"></span>`}</td>`; }).join("")}<td class="n">${r.all}</td></tr>`).join("")}</tbody></table></div>
  <div class="lg1"><span><i style="background:color-mix(in srgb,var(--heat) 30%,var(--card))"></i>Ít việc</span><span><i style="background:var(--heat)"></i>Đủ ${mx} việc</span><span><i class="lt"></i>Quá ${mx} việc</span><span>Ngưỡng đổi ở Cài đặt. Việc quá hạn tính vào tuần này, mục cấp Dự án không tính.</span></div>
  ${pickd?.length ? `<section class="card"><h2>${esc(s.n || "Chưa giao")}, tuần ${dShort(X.W[st.taiO.i].a)}<small>${pickd.length} việc. Đổi người phụ trách ngay trên bảng để san việc.</small></h2></section>${board([{ k: "x", l: "", c: "var(--acc)", rows: [...pickd].sort((a, b) => a.d.O - b.d.O) }], ["tt", "pic", "dl", "uu", "tien", "out"], { hide: 1, key: "taiL", noAdd: 1 })}` : `<p class="note">Bấm một ô để xem việc của người đó trong tuần.</p>`}`);
}

/* ---------- PHÊ DUYỆT ---------- */
function vApr() {
  const rs = all().filter(P.waiting).sort((a, b) => (b.t.duyet === st.me) - (a.t.duyet === st.me) || sortCode(a, b));
  return `<h1>Việc của tôi</h1><p class="sub">${rs.length ? rs.length + " việc chờ phê duyệt" : "Không có việc chờ duyệt"}. Của mọi người duyệt, việc chờ bạn duyệt nằm trên cùng.</p>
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
    <label>Số việc cùng lúc tối đa mỗi người<input type="number" id="p_tai" min="1" value="${p.tai}"${dis}></label>
    <label>Giờ gửi nhắc việc buổi sáng<select id="p_nhac"${dis}>${[5, 6, 7, 8, 9, 10, 11, 12].map(h => `<option value="${h}"${h === (+p.nhac || 8) ? " selected" : ""}>${h}:00</option>`).join("")}</select></label>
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
  p.csNam = num("p_csNam"); p.csThang = num("p_csThang"); p.nguong = num("p_nguong"); p.tai = Math.max(1, num("p_tai") || 4); p.nhac = num("p_nhac");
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

/* ---------- HỒ SƠ CÔNG VIỆC ---------- */
const FL = { cap: "Cấp công việc", parent: "Mã cha", outlet: "Outlet", bp: "Bộ phận chủ trì", bpph: "Bộ phận phối hợp", nhom: "Nhóm công việc", ten: "Tên hạng mục", deliv: "Kết quả đầu ra", kpi: "KPI", uu: "Ưu tiên", pic: "PIC", duyet: "Người phê duyệt", bdkh: "Ngày BĐ KH", dlkh: "Deadline KH", bdtt: "Ngày BĐ TT", httt: "Ngày HT TT", tien: "% Tiến độ", tt: "Trạng thái", nskh: "Ngân sách KH", cptt: "Chi phí TT", vuong: "Vướng mắc", link: "Link tài liệu", dep: "Việc phải xong trước", lap: "Lặp lại" };
let cur = null, back = null;
/* Tên người được nhắc bằng @ thì tô đậm */
const cmHtml = s => { let h = esc(s); for (const n of [...new Set([...pics(), ...CFG.duyets])].sort((a, b) => b.length - a.length)) h = h.split("@" + esc(n)).join(`<b class="at">\u0001${esc(n)}</b>`); return h.replace(/\u0001/g, "@").replace(/\n/g, "<br>"); };
function openTask(id, preset) {
  const t = id ? TASKS.get(id) : null;
  if (id && !t) return;
  const v = t ? clone(t) : Object.assign({ cap: "Đầu việc", outlet: st.outlet, bp: st.bp, uu: "P3", tt: "Chưa bắt đầu", tien: 0, bpph: [] }, preset || {});
  if (!cur) back = document.activeElement;
  cur = { id, v };
  const lockBp = SELF && ME && ME.bp;
  if (!t && lockBp) v.bp = ME.bp;
  if (!t && !outOk(v.outlet)) v.outlet = myOuts().length === 1 ? myOuts()[0] : "";
  const ro = !canEditT(t), dis = ro ? " disabled" : "";
  const roBp = t && canWrite && ro && lockBp && t.bp !== ME.bp;
  const sel = (k, list, first) => { const has = !v[k] || list.some(x => (x.v ?? x) === v[k]); return `<select id="f_${k}"${dis}>${opts(has ? list : [v[k], ...list], v[k], first)}</select>`; };
  const inp = (k, type, extra) => `<input id="f_${k}" type="${type}" value="${esc(v[k] ?? "")}"${extra || ""}${dis}>`;
  const ta = (k, ph) => `<textarea id="f_${k}" rows="2" placeholder="${ph || ""}"${dis}>${esc(v[k] ?? "")}</textarea>`;
  const parents = [...TASKS.values()].filter(x => x.id !== id && x.cap !== "Đầu việc").sort((a, b) => a.id.localeCompare(b.id)).map(x => ({ v: x.id, l: x.ten }));
  const pa = t && TASKS.get(t.parent), kids = t ? all().filter(r => r.t.parent === t.id).sort(sortCode) : [];
  $("pn").className = "pn" + (t ? " two2" : "");
  $("pn").innerHTML = `<div class="ph0"><div class="bc">${pa ? `<button class="lnk" data-open="${esc(pa.id)}">${esc(pa.ten)}</button>${ic("chev")}` : ""}<span>${t ? esc(t.id) : "Thêm công việc"}</span></div>${t && !ro && t.tt !== "Hoàn thành" ? `<button data-act="doneToday">${ic("check")}Hoàn thành hôm nay</button>` : ""}<button class="ghost icb" data-act="close" aria-label="Đóng">${ic("x")}</button></div>
  <div class="pb0"><div class="pf">
  <label class="tt0"><span class="vh">Tên hạng mục công việc</span><textarea id="f_ten" rows="1" maxlength="120" placeholder="Tên việc, bắt đầu bằng động từ"${dis}>${esc(v.ten || "")}</textarea></label>
  ${t && t.appr ? `<p class="small" style="margin:0 0 8px"><span class="tag ${t.appr === "Đã duyệt" ? "s-ht" : t.appr === "Từ chối" ? "s-qh" : "s-sd"}">${esc(t.appr)}</span>${t.dlDX ? `, xin dời deadline đến ${fD(t.dlDX)}` : ""}${t.dlGoc ? `, deadline gốc ${fD(t.dlGoc)}` : ""}</p>` : ""}
  ${roBp ? `<p class="msg">Việc của bộ phận <b>${esc(t.bp)}</b>. Tài khoản của bạn thuộc bộ phận <b>${esc(ME.bp)}</b> nên chỉ xem được.${CFG.bps.some(b => b.ten === ME.bp) ? "" : ` <b>Lưu ý:</b> "${esc(ME.bp)}" không khớp tên bộ phận nào trong danh mục, nhờ quản trị sửa ở Cài đặt, tab Người dùng.`}</p>` : t && canWrite && !outOk(t.outlet) ? `<p class="msg">Việc của outlet <b>${esc(t.outlet)}</b>. Vai trò <b>${esc(ME.roleName)}</b> chỉ xem được.</p>` : ""}
  <div id="autoBox"></div><div id="fMsg"></div>
  <div class="form">
    <label>Trạng thái${sel("tt", CFG.tts)}</label>
    <label>Người phụ trách${sel("pic", pics(), "Chưa giao")}</label>
    <label><span class="req">Bắt đầu theo kế hoạch</span>${inp("bdkh", "date")}</label>
    <label><span class="req">Hạn</span>${inp("dlkh", "date")}</label>
    <label><span class="req">Ưu tiên</span>${sel("uu", CFG.uus.map(u => ({ v: u.ma, l: u.ma + ", " + u.mota })), "Chọn")}</label>
    <label>Tiến độ<select id="f_tien"${dis}>${opts([...Array(11)].map((_, i) => ({ v: i / 10, l: i * 10 + "%" })), Math.round((+v.tien || 0) * 10) / 10)}</select></label>
    <label><span class="req">Outlet</span>${sel("outlet", ro ? CFG.outlets.map(o => o.ten) : myOuts(), "Chọn")}</label>
    <label><span class="req">Bộ phận chủ trì</span>${lockBp && !ro ? `<select id="f_bp">${opts([ME.bp], v.bp)}</select>` : sel("bp", CFG.bps.map(o => o.ten), "Chọn")}</label>
    <label><span class="req">Nhóm công việc</span>${sel("nhom", CFG.nhoms, "Chọn")}</label>
    <label>Người phê duyệt${sel("duyet", CFG.duyets, "Không cần duyệt")}</label>
    <label class="w2">Kết quả cần giao${ta("deliv", "Xong việc này thì có gì trong tay")}</label>
    <label class="w2">KPI đo lường${inp("kpi", "text")}</label>
    <label class="w2">Vướng mắc, đề xuất${ta("vuong", "Đang kẹt ở đâu, cần ai giúp")}</label>
  </div>
  <section class="sec1"><h3>Mục kiểm tra<span id="ckN"></span></h3><div id="ckB"></div></section>
  ${t ? `<section class="sec1"><h3>Việc con<span>${kids.length || ""}</span></h3>${kids.map(r => `<div class="kid"><button class="o" data-open="${esc(r.t.id)}">${esc(r.t.ten)}</button>${cell(r, "tt", 1)}${cell(r, "pic", 1)}${cell(r, "dl", 1)}</div>`).join("")}${!ro && can("create") ? `<button class="lnk" data-act="child">${ic("plus")}Thêm việc con</button>` : !kids.length ? `<p class="muted small">Chưa có</p>` : ""}</section>` : ""}
  <section class="sec1"><h3>Việc phải xong trước</h3><div id="dpB"></div></section>
  <details class="sec1"${v.nskh || v.cptt || v.link || v.parent || v.lap || (v.bpph || []).length || !t ? " open" : ""}><summary>Thêm thông tin</summary><div class="form">
    <label>Thuộc dự án, hạng mục${sel("parent", parents, "Không thuộc dự án nào")}</label>
    <label>Cấp công việc${sel("cap", CFG.caps)}</label>
    <label>Bắt đầu thực tế${inp("bdtt", "date")}</label>
    <label>Hoàn thành thực tế${inp("httt", "date")}</label>
    <label>Ngân sách kế hoạch (đồng)${inp("nskh", "number", ' min="0" step="1000"')}</label>
    <label>Chi phí thực tế (đồng)${inp("cptt", "number", ' min="0" step="1000"')}</label>
    <label class="w2">Lặp lại<select id="f_lap"${dis}>${opts(Object.entries(P.LAP).map(([k, l]) => ({ v: k, l: l + ", tự tạo kỳ sau khi hoàn thành" })), v.lap, "Không lặp lại")}</select></label>
    <fieldset class="w2"><legend>Bộ phận phối hợp</legend><div class="row" style="gap:6px">${CFG.bps.map(b => `<label class="chk"><input type="checkbox" name="bpph" value="${esc(b.ten)}"${(v.bpph || []).includes(b.ten) ? " checked" : ""}${dis}>${esc(b.ten)}</label>`).join("")}</div></fieldset>
    <label class="w2">Link tài liệu, mỗi dòng một link${ta("link", "https://")}</label>
  </div>${(v.link || "").split(/\s+/).filter(u => /^https:\/\//.test(u)).map(u => `<div class="small"><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a></div>`).join("")}</details>
  </div>${t ? `<aside class="pa" id="pa"></aside>` : ""}</div>
  ${!ro ? `<div class="pfoot"><button class="pri" data-act="saveTask">${t ? "Lưu thay đổi" : "Tạo công việc"}</button><button data-act="close">Đóng</button><span class="sp"></span>${t && canDelT(t) ? `<button class="dan ghost" data-act="delTask">Xoá việc</button>` : ""}</div>` : ""}`;
  $("drawer").classList.add("open");
  $("pn").oninput = $("pn").onchange = e => {
    if (e.type === "change" && e.target.id === "f_tt") { const x = P.setTT(readForm(), e.target.value, P.ds(D0)); $("f_httt").value = x.httt || ""; $("f_bdtt").value = x.bdtt || ""; $("f_tien").value = String(x.tien); }
    if (!e.target.closest("#pa,#ckB")) liveCheck();
  };
  const h = $("f_ten"), grow = () => { h.style.height = "auto"; h.style.height = h.scrollHeight + "px"; }; h.addEventListener("input", grow); h.onkeydown = e => { if (e.key === "Enter") e.preventDefault(); }; grow();
  drawCk(); drawDep(); if (t) drawAct(); liveCheck(); cur.v0 = readForm();
  if (ro || t) $("pn").querySelector('[data-act="close"]').focus(); else h.focus();
}
/* Mục kiểm tra: việc đã có thì lưu ngay từng lần đánh dấu */
function drawCk() {
  const L = cur.v.ck || [], ed = canEditT(cur.id ? TASKS.get(cur.id) : null); $("ckN").textContent = L.length ? `${L.filter(c => c.d).length}/${L.length}` : "";
  $("ckB").innerHTML = L.map((c, i) => `<div class="cki"><label><input type="checkbox" data-ck="${i}"${c.d ? " checked" : ""}${ed ? "" : " disabled"}><span>${esc(c.t)}</span></label>${ed ? `<button class="ghost icb" data-ckx="${i}" aria-label="Xoá mục ${esc(c.t)}">${ic("x")}</button>` : ""}</div>`).join("") + (ed ? `<input id="ckI" maxlength="160" placeholder="Thêm mục, Enter để lưu" aria-label="Thêm mục kiểm tra">` : L.length ? "" : `<p class="muted small">Chưa có</p>`);
}
async function ckDo(f, focus) {
  const id = cur.id; if (!id) { cur.v.ck = f(cur.v.ck || []); drawCk(); if (focus) $("ckI")?.focus(); return; }
  await quick([id], v => { v.ck = f(v.ck || []); }, { quiet: true, nolog: true }); if (cur?.id === id) { cur.v.ck = clone(TASKS.get(id).ck || []); drawCk(); if (focus) $("ckI")?.focus(); }
}
function drawDep() {
  const L = cur.v.dep || [], ed = canEditT(cur.id ? TASKS.get(cur.id) : null);
  const after = cur.id ? [...TASKS.values()].filter(t => (t.dep || []).includes(cur.id)) : [];
  $("dpB").innerHTML = L.map(id => { const t = TASKS.get(id); return `<div class="dpi">${t ? `<i class="dotc ${ttc(t.tt)}"></i><button class="o" data-open="${esc(id)}">${esc(t.ten)}</button><small>${P.isDone(t) ? "đã xong" : "hạn " + fD(t.dlkh).slice(0, 5)}</small>` : `<span class="muted">${esc(id)}, đã xoá</span>`}${ed ? `<button class="ghost icb" data-dpx="${esc(id)}" aria-label="Bỏ phụ thuộc">${ic("x")}</button>` : ""}</div>`; }).join("") + (ed ? `<button class="lnk" data-act="depAdd" aria-haspopup="true">${ic("plus")}Chọn việc phải xong trước</button>` : L.length ? "" : `<p class="muted small">Không có</p>`) + (after.length ? `<p class="muted small">${after.length} việc đang chờ việc này: ${after.slice(0, 3).map(t => esc(t.ten)).join("; ")}${after.length > 3 ? "…" : ""}</p>` : "");
}
function depAdd(el) {
  const have = cur.v.dep || [], par = $("f_parent").value, me = cur.id || "\u0000";
  const L = [...TASKS.values()].filter(t => t.id !== cur.id && !have.includes(t.id) && t.tt !== "Hủy" && t.id !== par && !P.depLoops(me, t.id, TASKS)).sort((a, b) => (b.parent === par && !!par) - (a.parent === par && !!par) || a.id.localeCompare(b.id));
  if (!L.length) return toast("Không còn việc nào chọn được.");
  pick(el, L.slice(0, 200).map(t => ({ v: t.id, h: `<span class="dl2"><b>${esc(t.ten)}</b><small>${esc(t.outlet)}, hạn ${fD(t.dlkh).slice(0, 5)}</small></span>`, s: t.ten + " " + t.id + " " + t.outlet })), "", v => { cur.v.dep = [...have, v]; drawDep(); liveCheck(); }, { w: 420 });
}
/* Cột bên: trao đổi và nhật ký */
// Chỉ có quyền xem vẫn trả lời được khi liên quan tới việc (cùng điều kiện với hàm pmo_cm_add trong DB)
const talkOk = t => { const c = ME?.cd; return canEditT(t) || !!c && (t.pic === c || t.duyet === c || (t.cm || []).some(x => x.by === c || x.msg.includes("@" + c))); };
// Trao đổi theo nhóm: tin gốc, bên dưới là các câu trả lời (re = at của tin gốc). Tin gốc đã mất thì câu trả lời đứng riêng
function cmGroups(cm) {
  const R = new Map(); for (const c of cm) if (!c.re || !cm.some(x => x.at === c.re && !x.re)) R.set(c, []);
  const by = new Map([...R.keys()].map(c => [c.at, c])); for (const c of cm) if (!R.has(c)) R.get(by.get(c.re)).push(c); return [...R];
}
function cmList(t, ed) {
  const open = cur.cmOpen ||= new Set(), one = (c, cls) => `<div class="cm${cls}" data-cm="${c.at}">${ava(c.by)}<div><b>${esc(c.by)}</b><time>${ago(c.at)}</time><p>${cmHtml(c.msg)}</p></div></div>`;
  return cmGroups(t.cm || []).map(([c, L]) => {
    const hide = L.length > 3 && !open.has(c.at) ? L.length - 2 : 0;
    return `<div class="cmg${cur.re === c.at ? " on" : ""}">${one(c, "")}${L.length || ed ? `<div class="cmr">${hide ? `<button class="lnk" data-act="cmMore" data-at="${c.at}">Xem ${hide} trả lời trước</button>` : ""}${L.slice(hide).map(x => one(x, " sm")).join("")}${ed ? `<button class="lnk" data-act="cmRe" data-at="${c.at}">Trả lời</button>` : ""}</div>` : ""}</div>`;
  }).join("") || `<p class="muted small">Chưa có trao đổi. Hỏi, trả lời và cập nhật tình hình ngay tại đây để ai cũng thấy.</p>`;
}
const cmBar = t => { const c = cur.re && (t.cm || []).find(x => x.at === cur.re); return c ? `<div class="cmq"><span>Trả lời <b>${esc(c.by)}</b>: ${esc(c.msg)}</span><button data-act="cmReX" aria-label="Bỏ trả lời, viết tin mới">${ic("x")}</button></div>` : ""; };
// soft: đang gõ thì chỉ vẽ lại danh sách, không đụng vào ô nhập
function drawAct(soft) {
  const pa = $("pa"), t = TASKS.get(cur?.id); if (!pa || !t) return;
  const ed = talkOk(t), tab = st.actTab || "cm", cm = t.cm || [], lg = t.log || [], keep = $("cmI")?.value || "", old = pa.querySelector(".cms.tk"), top = old?.scrollTop, end = !old || old.scrollHeight - old.scrollTop - old.clientHeight < 40, nm = "Trao đổi" + (cm.length ? " " + cm.length : "");
  if (soft === true && old && $("cmI") && ed) { old.innerHTML = cmList(t, ed); $("cmB").innerHTML = cmBar(t); pa.querySelector('[data-actt="cm"]').textContent = nm; }
  else pa.innerHTML = `<div class="tabs2"><button data-actt="cm" aria-pressed="${tab === "cm"}">${nm}</button><button data-actt="lg" aria-pressed="${tab === "lg"}">Nhật ký</button></div>${tab === "cm" ? `<div class="cms tk">${cmList(t, ed)}</div>${ed ? `<div class="cmf"><div id="cmB">${cmBar(t)}</div><textarea id="cmI" rows="2" maxlength="1500" placeholder="${cur.re ? "Viết câu trả lời, gõ @ để nhắc người" : "Viết tin mới, gõ @ để nhắc người"}" aria-label="Viết trao đổi">${esc(keep)}</textarea><button class="pri" data-act="cmSend">Gửi</button></div>` : `<p class="muted small">Bạn đang xem trao đổi. Khi có người nhắc tên bạn, bạn trả lời được ở đây.</p>`}` : `<div class="cms">${[...lg].reverse().map(l => `<div class="log"><b>${esc(l.by || "")}</b><time>${new Date(l.at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</time><p>${esc(l.msg)}</p></div>`).join("") || `<p class="muted small">Chưa có thay đổi nào.</p>`}</div>`}`;
  const b = pa.querySelector(".cms.tk"); if (!b) return;
  if (old && !end) b.scrollTop = top; else cmShow(cm.reduce((m, c) => Math.max(m, c.at), 0)); // mở việc thì tới tin mới nhất, kể cả khi nó nằm trong nhóm cũ
}
function cmShow(at, jump) {
  const b = document.querySelector("#pa .cms.tk"), e = b?.querySelector(`[data-cm="${at}"]`); if (!e) return;
  if (b.scrollHeight > b.clientHeight + 1) b.scrollTop += e.getBoundingClientRect().bottom - b.getBoundingClientRect().bottom + 48; else if (jump) e.scrollIntoView({ block: "center" });
  if (jump) { e.classList.add("hit"); setTimeout(() => e.classList.remove("hit"), 2200); }
}
function openTalk(id, at) { leave(() => { openTask(id); if (at && (TASKS.get(id)?.cm || []).some(c => c.at === at)) { st.actTab = "cm"; drawAct(); cmShow(at, true); } }); }
function cmReply(at) { cur.re = at; const v = $("cmI").value; drawAct(); const i = $("cmI"); i.value = v; i.focus(); if (at) cmShow(at); }
async function cmSend() {
  const i = $("cmI"), msg = i.value.trim(), id = cur.id, re = cur.re; if (!msg) return i.focus(); if (!st.me) return toast("Chọn chức danh ở menu tài khoản trước khi trao đổi.");
  const b = document.querySelector('[data-act="cmSend"]'); b.disabled = true;
  let n = 0; const t = TASKS.get(id);
  if (t && !canEditT(t)) { const { data, error } = await SB.rpc("pmo_cm_add", { p_id: id, p_msg: msg, ...(re ? { p_re: re } : {}) }); if (error) { console.warn(error); toast(/fetch|network/i.test(error.message) ? "Mất kết nối mạng, chưa gửi được." : error.message); } else { n = 1; TASKS.set(id, { ...TASKS.get(id), cm: data }); renderSoon(); } }
  else n = await quick([id], v => { v.cm = [...(v.cm || []), { at: Date.now(), by: st.me, msg, ...(re && (v.cm || []).some(x => x.at === re) ? { re } : {}) }].slice(-200); }, { quiet: true, nolog: true });
  if (cur?.id !== id) return; if (n) { cur.re = null; if ($("cmI")) $("cmI").value = ""; }
  drawAct(); if (n) cmShow((TASKS.get(id).cm || []).at(-1)?.at); $("cmI")?.focus();
}
function atPop(i) {
  const pos = i.selectionStart, L = [...new Set([...pics(), ...CFG.duyets])];
  pick(i, L.map(n => ({ v: n, h: who(n) })), "", n => { i.value = i.value.slice(0, pos) + n + " " + i.value.slice(pos); i.focus(); i.setSelectionRange(pos + n.length + 1, pos + n.length + 1); }, { w: 280, title: "Nhắc đến ai" });
}
function readForm() {
  const v = Object.assign({}, cur.v), g = k => $("f_" + k).value;
  for (const k of ["ten", "outlet", "bp", "nhom", "uu", "cap", "parent", "pic", "duyet", "bdkh", "dlkh", "bdtt", "httt", "tt", "deliv", "kpi", "vuong", "link", "lap"]) v[k] = g(k).trim();
  v.tien = +g("tien"); v.nskh = g("nskh") === "" ? "" : +g("nskh"); v.cptt = g("cptt") === "" ? "" : +g("cptt");
  v.bpph = [...document.querySelectorAll('#pn input[name="bpph"]:checked')].map(o => o.value);
  return v;
}
const changed = () => cur && cur.v0 ? Object.keys(FL).filter(k => JSON.stringify(cur.v0[k] ?? "") !== JSON.stringify(cur.now[k] ?? "")) : [];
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
  const wait = P.blockers(v, TASKS), clash = (v.dep || []).map(x => TASKS.get(x)).filter(x => x && !P.isDone(x) && x.dlkh >= v.bdkh);
  $("autoBox").innerHTML = `<p class="au"><b class="${sysCls(d.sys)}">${esc(d.sys)}${d.tre > 0 ? `, trễ ${d.tre} ngày` : ""}</b>${d.co === "Sắp đến hạn" ? `<span class="s-sd">Sắp đến hạn</span>` : ""}${d.soNgay ? `<span>${d.soNgay} ngày theo kế hoạch</span>` : ""}${d.ns != null && Math.abs(d.ns) >= .005 ? `<span>Chi phí ${d.ns > 0 ? "vượt" : "thấp hơn"} kế hoạch ${pc(Math.abs(d.ns))}</span>` : ""}${d.loi !== "OK" ? `<span class="s-qh">${esc(d.loi[0] + d.loi.slice(1).toLowerCase())}</span>` : ""}</p>`;
  const tips = [];
  if (v.tien === 1 && v.tt !== "Hoàn thành") tips.push(`Tiến độ 100% nhưng chưa ở trạng thái Hoàn thành. <button data-act="doneToday" style="min-height:30px;padding:2px 10px">Đánh dấu hoàn thành hôm nay</button>`);
  if (v.httt && v.tt !== "Hoàn thành") tips.push(`Đã có ngày hoàn thành TT, nên chọn trạng thái Hoàn thành. <button data-act="setDone" style="min-height:30px;padding:2px 10px">Chọn Hoàn thành</button>`);
  if (clash.length) tips.push(`Ngày bắt đầu sớm hơn hạn của việc phải xong trước: ${esc(clash.map(x => x.ten).join("; "))}.`); else if (wait.length && !P.isDone(v)) tips.push(`Đang chờ ${wait.length} việc xong trước: ${esc(wait.map(x => x.ten).join("; "))}.`);
  $("fMsg").innerHTML = tips.map(x => `<div class="msg warn">${x}</div>`).join("");
}
function diff(a, b) {
  const ch = [];
  for (const k in FL) { const x = JSON.stringify(a[k] ?? ""), y = JSON.stringify(b[k] ?? ""); if (x !== y) { const s = v => k === "tien" ? pc(+v || 0) : k === "lap" ? P.LAP[v] || "" : /^(bdkh|dlkh|bdtt|httt)$/.test(k) ? fD(v) : Array.isArray(v) ? v.join(", ") : String(v ?? ""); ch.push(FL[k] + ": " + (s(a[k]) || "trống") + " → " + (s(b[k]) || "trống")); } }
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
// Vai trò nhân viên (nv_*) sửa được việc của BP nhưng không tự duyệt
function canAprT(t) { return !SELF ? canWrite : can("approve") && outOk(t.outlet) && !!ME.cd && t.duyet === ME.cd || !/^nv_/.test(ME.role) && can("edit") && outOk(t.outlet) && (!ME.bp || t.bp === ME.bp); }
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
  if (e.length) { $("fMsg").innerHTML = `<div class="msg err">${e.map(esc).join("<br>")}</div>`; $("fMsg").scrollIntoView({ block: "center" }); return; }
  const btn = document.querySelector('[data-act="saveTask"]'); if (btn) btn.disabled = true;
  try {
    if (!cur.id) { if (await createTask(v)) { toast("Đã tạo " + v.id); closeDrawer(true); } }
    else {
      // chỉ ghi những ô mình vừa đổi, phần người khác vừa sửa được giữ nguyên
      cur.now = v; const ks = changed(), id = cur.id, od = TASKS.get(id)?.dlkh; if (!ks.length) return closeDrawer(true);
      const n = await quick([id], (x, old) => { for (const k of ks) x[k] = v[k]; if (old.appr === "Từ chối") x.appr = x.duyet ? "Chờ duyệt" : ""; }, { msg: "Đã lưu " + id });
      if (n) { closeDrawer(true); if (ks.includes("dlkh") && TASKS.get(id)?.dlkh > od) offerPush(id); }
    }
  } catch (err) { toast(err?.code === "busy" ? "Đang có người tạo việc cùng mã, thử lại sau vài giây." : "Không lưu được."); }
  if (btn) btn.disabled = false;
}
function closeDrawer(force) {
  if (cur && force !== true && canEditT(cur.id ? TASKS.get(cur.id) : null)) { cur.now = readForm(); if (changed().length || $("cmI")?.value.trim()) return ask(`<h2>Bỏ thay đổi chưa lưu?</h2><p>Bạn đã sửa ở việc này nhưng chưa bấm lưu hoặc gửi.</p>`, "Bỏ thay đổi", () => closeDrawer(true)); }
  $("drawer").classList.remove("open"); cur = null;
  const b = back; back = null; if (b) refocusLike(b);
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
  const H = ["Mã CV", "Cấp công việc", "Mã cha", "Outlet", "Bộ phận chủ trì", "Bộ phận phối hợp", "Nhóm công việc", "Tên hạng mục công việc", "Kết quả đầu ra (Deliverable)", "KPI đo lường", "Ưu tiên", "Người phụ trách (PIC)", "Người phê duyệt", "Ngày bắt đầu KH", "Deadline KH", "Ngày bắt đầu TT", "Ngày hoàn thành TT", "% Tiến độ", "Trạng thái", "Ngân sách KH (VNĐ)", "Chi phí thực tế (VNĐ)", "Vướng mắc / Đề xuất", "Link tài liệu", "Trạng thái hệ thống", "Số ngày trễ", "Cờ cảnh báo", "Kiểm tra dữ liệu", "Phê duyệt", "Deadline gốc", "Việc phải xong trước", "Lặp lại"];
  const dt = s => s ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : "";
  const data = [H, ...rows.map(({ t, d }) => [t.id, t.cap, t.parent, t.outlet, t.bp, (t.bpph || []).join(", "), t.nhom, t.ten, t.deliv, t.kpi, t.uu, t.pic, t.duyet, dt(t.bdkh), dt(t.dlkh), dt(t.bdtt), dt(t.httt), +t.tien || 0, t.tt, t.nskh, t.cptt, t.vuong, t.link, d.sys, d.tre ?? "", d.co, d.loi, t.appr || "", fD(t.dlGoc), (t.dep || []).join(", "), P.LAP[t.lap] || ""])];
  const ws = XLSX.utils.aoa_to_sheet(data, { cellDates: true, dateNF: "dd/mm/yyyy" }); ws["!cols"] = H.map((h, i) => ({ wch: i === 7 ? 50 : 16 }));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "CONG_VIEC");
  try { await dl.save({ filename: name, data: new Uint8Array(XLSX.write(wb, { type: "array", bookType: "xlsx" })) }); toast("Đã xuất " + rows.length + " việc."); }
  catch (e) { if (e?.code !== "declined") toast("Không xuất được (" + (e?.code || "lỗi") + ")."); }
}

/* ---------- sự kiện ---------- */
document.addEventListener("click", async e => {
  const el = e.target.closest("[data-ed],[data-sort],[data-shut],[data-bulk],[data-view],[data-zoom],[data-pjt],[data-tai],[data-taig],[data-actt],[data-dpx],[data-ckx],[data-open],[data-who],[data-pj],[data-pjh],[data-pjs],[data-oh],[data-act],[data-go],[data-cfgtab],[data-kpi],[data-flt],[data-cv],[data-mode],[data-day],[data-cell],[data-apr],[data-q],[data-drill],[data-rpx],[data-rpk],[data-rpat]");
  if (!el) return;
  const ds = el.dataset;
  if (ds.apr) return approve(ds.id, ds.apr === "ok");
  if (ds.q) return rpQuick(ds.id, ds.q);
  if (ds.ed) return editCell(el);
  if (ds.sort) { st.sort = st.sort?.k !== ds.sort ? { k: ds.sort, d: 1 } : st.sort.d > 0 ? { k: ds.sort, d: -1 } : null; save(); return render(); }
  if (ds.shut) { st.shut = { ...st.shut, [ds.shut]: !(st.shut || {})[ds.shut] }; if (!st.shut[ds.shut]) delete st.shut[ds.shut]; save(); render(); return document.querySelector(`[data-shut="${CSS.escape(ds.shut)}"]`)?.focus(); }
  if (ds.bulk) return bulkDo(el);
  if (ds.view) { e.preventDefault(); return useView(views()[+ds.view].p); }
  if (ds.zoom) { const g = $("gw"), mid = g ? +g.dataset.a + (g.scrollLeft + g.clientWidth * .35) / +g.dataset.px : D0; st.zoom = ds.zoom; save(); render(); const n = $("gw"); if (n) n.scrollLeft = (mid - +n.dataset.a) * +n.dataset.px - n.clientWidth * .35; return document.querySelector(`[data-zoom="${ds.zoom}"]`)?.focus(); }
  if (ds.pjt) { st.pjTab = ds.pjt; save(); render(); return document.querySelector(`[data-pjt="${ds.pjt}"]`)?.focus(); }
  if (ds.tai != null) { st.taiO = st.taiO && st.taiO.n === ds.tai && st.taiO.i === +ds.i ? null : { n: ds.tai, i: +ds.i }; render(); return document.querySelector(`[data-tai="${CSS.escape(ds.tai)}"][data-i="${ds.i}"]`)?.focus(); }
  if (ds.taig != null) { st.taiO = { n: ds.taig, i: 0 }; return go("khoi-luong"); }
  if (ds.actt) { st.actTab = ds.actt; drawAct(); return document.querySelector(`[data-actt="${ds.actt}"]`)?.focus(); }
  if (ds.dpx) { cur.v.dep = (cur.v.dep || []).filter(x => x !== ds.dpx); drawDep(); return liveCheck(); }
  if (ds.ckx) return ckDo(L => L.filter((_, i) => i !== +ds.ckx));
  if (ds.open) { gsClose(); return leave(() => openTask(ds.open)); }
  if (ds.drill) { rpDrill = rpDrill === ds.drill ? null : ds.drill; rpDraw(); return document.querySelector(`[data-drill="${CSS.escape(ds.drill)}"]`)?.focus(); }
  if (ds.rpx) { rpOpen.has(ds.rpx) ? rpOpen.delete(ds.rpx) : rpOpen.add(ds.rpx); rpDraw(); return document.querySelector(`[data-rpx="${ds.rpx}"]`)?.focus(); }
  if (ds.rpk || ds.rpat) { if (ds.rpk) st.rpKind = ds.rpk; st.rpAt = ds.rpat || null; rpDrill = null; save(); return render(); }
  if (ds.go) return go(ds.go, ds.go === "du-an" ? { pj: "" } : null);
  if (ds.who) { gsClose(); return go("cong-viec", { q: "", cvPic: ds.who, cv: "all", cvSys: "", cvUu: "" }); }
  if (ds.pj) { e.preventDefault(); if (cur) closeDrawer(true); return go("du-an", { pj: ds.pj, pjH: "" }); }
  if (ds.pjs != null) { st.pjS = ds.pjs; if (ds.pjs === "xong") st.pjH = ""; const sd = el.closest("#sidePj") ? { outlet: "", bp: "", pjH: "", pjQ: "" } : {}; if (st.view !== "du-an" || st.pj) { e.preventDefault(); return go("du-an", { pj: "", pjH: "", pjQ: "", ...sd }); } e.preventDefault(); Object.assign(st, sd); save(); return render(); }
  if (ds.pjh) { st.pjH = st.pjH === ds.pjh ? "" : ds.pjh; save(); return render(); }
  if (ds.oh) return go("cong-viec", { outlet: ds.oh, cv: "all", cvSys: ds.s || "", cvUu: "", cvPic: "", q: "", mode: "bang" });
  if (ds.kpi != null) return go("cong-viec", { cv: "all", cvSys: ds.kpi, cvUu: "", cvPic: "", q: "", mode: "bang" });
  if (ds.flt) { e.preventDefault(); return go("cong-viec", { [ds.flt]: ds.val, cv: "all", cvSys: "" }); }
  if (ds.cv) { st.cv = ds.cv; st.lim = 300; save(); return render(); }
  if (ds.mode) { e.preventDefault(); return go("cong-viec", { mode: ds.mode }); }
  if (ds.cfgtab) { cfgTab = ds.cfgtab; return render(); }
  if (ds.day) { st.day = +ds.day; return render(); }
  if (ds.cell) { e.preventDefault(); const [o, b] = ds.cell.split("|"); return go("cong-viec", { outlet: o, bp: b, cv: "all", cvSys: "" }); }
  const a = ds.act;
  if (a === "clearCv" || a === "clearAll") { Object.assign(st, { q: "", cv: "all", cvSys: "", cvUu: "", cvPic: "" }, a === "clearAll" ? { nam: "", thang: "", outlet: "", bp: "" } : {}); save(); return render(); }
  if (a === "grp") return pick(el, Object.entries(GRP).map(([v, l]) => ({ v, h: l })), st.grp || "da", v => { st.grp = v; save(); render(); });
  if (a === "cols") return pick(el, Object.entries(COLS).map(([v, c]) => ({ v, h: c.l })), colsOn(), v => { const c = colsOn(); st.cols = c.includes(v) ? c.filter(x => x !== v) : Object.keys(COLS).filter(k => c.includes(k) || k === v); save(); render(); }, { multi: 1 });
  if (a === "views") return viewsPop(el);
  if (a === "bell") return bellOpen(el);
  if (a === "reload") return leave(() => cfgEd && st.view === "danh-muc" ? ask("<h2>Bỏ thay đổi chưa lưu?</h2><p>Bạn đã sửa Cài đặt nhưng chưa bấm lưu.</p>", "Tải lại", reloadAll) : reloadAll());
  if (a === "side") { st.sideOff = !st.sideOff; document.body.classList.toggle("noside", st.sideOff); return save(); }
  if (a === "mau") return tplOpen();
  if (a === "pjCopy") { const x = pjFind(st.pj); return x && (x.kids.length ? tplOpen(pjAsTpl(x)) : toast("Dự án chưa có việc con để nhân bản.")); }
  if (a === "pjBase") return pjBase();
  if (a === "pjBack") return go("du-an", { pj: "" });
  if (a === "gNow") return gNow();
  if (a === "cmSend") return cmSend(); if (a === "cmRe") return cmReply(+el.dataset.at); if (a === "cmReX") return cmReply(null); if (a === "cmMore") { cur.cmOpen.add(+el.dataset.at); const b = document.querySelector(".cms.tk"), y = b.scrollTop; drawAct(true); b.isConnected ? b.scrollTop = y : 0; return; }
  if (a === "depAdd") return depAdd(el);
  if (a === "close") closeDrawer();
  else if (a === "clearPj") { Object.assign(st, { outlet: "", bp: "", pjQ: "", pjH: "", pjS: "" }); save(); render(); }
  else if (a === "clearF") { Object.assign(st, { nam: "", thang: "", outlet: "", bp: "" }); save(); render(); }
  else if (a === "new") openTask(null, st.view === "du-an" && st.pj && TASKS.has(st.pj) ? (({ id, outlet, bp, nhom }) => ({ parent: id, outlet, bp, nhom }))(TASKS.get(st.pj)) : null);
  else if (a === "newPj") openTask(null, { cap: "Dự án" });
  else if (a === "child" && cur) leave(() => { const p = cur.v; closeDrawer(true); openTask(null, { parent: p.id, outlet: p.outlet, bp: p.bp, nhom: p.nhom, cap: p.cap === "Dự án" ? "Hạng mục" : "Đầu việc" }); });
  else if (a === "saveTask") saveTask();
  else if (a === "doneToday" && cur) { $("f_httt").value = P.ds(D0); if (!$("f_bdtt").value) $("f_bdtt").value = $("f_bdkh").value <= P.ds(D0) ? $("f_bdkh").value : P.ds(D0); $("f_tt").value = "Hoàn thành"; $("f_tien").value = "1"; liveCheck(); }
  else if (a === "setDone" && cur) { $("f_tt").value = "Hoàn thành"; $("f_tien").value = "1"; liveCheck(); }
  else if (a === "delTask" && cur) { const id = cur.id; ask(`<h2>Xoá ${esc(id)}?</h2><p>Việc sẽ bị xoá với mọi người. Mã này không được cấp lại.</p>`, "Xoá", async () => { try { await db.doc("tasks/" + id).delete(); closeDrawer(true); toast("Đã xoá " + id); } catch (err) { toast("Không xoá được."); } }); }
  else if (a === "rpDoc" || a === "rpNgang") { st.rpWide = a === "rpNgang"; save(); render(); }
  else if (a === "rpNote") { st.rpNote = !st.rpNote; save(); render(); if (st.rpNote) $("rp_y").focus(); }
  else if (a === "rpPng" || a === "rpShare") rpExport(el, a === "rpShare");
  else if (a === "rpPrint") { const t = document.title; document.title = rpNow().file.replace(".png", ""); print(); document.title = t; }
  else if (a === "more") { st.lim += 300; render(); }
  else if (a === "export") exportX(cvRows(), "PMO_cong_viec_" + P.todayStr() + ".xlsx");
  else if (a === "exportAll") exportX(all().sort(sortCode), "PMO_toan_bo_" + P.todayStr() + ".xlsx");
  else if (a === "saveCfg") { const { c, errs } = parseCfg(); if (errs.length) { $("cfgMsg").innerHTML = `<p class="msg err">${errs.map(esc).join("<br>")}</p>`; return; } try { await db.doc("config/main").set(c); CFG = c; cfgEd = false; $("cfgMsg").innerHTML = `<p class="msg ok">Đã lưu cài đặt.</p>`; render(); toast("Đã lưu cài đặt"); } catch (err) { $("cfgMsg").innerHTML = `<p class="msg err">Không lưu được (${esc(err?.code || "lỗi")}).</p>`; } }
  else if (a === "delSample") { const ids = [...TASKS.values()].filter(t => t.sample).map(t => t.id); ask(`<h2>Xoá ${ids.length} việc mẫu?</h2><p>Chỉ xoá các việc được đánh dấu là dữ liệu mẫu.</p>`, "Xoá việc mẫu", async () => { for (const id of ids) { try { await db.doc("tasks/" + id).delete(); } catch (err) {} } toast("Đã xoá dữ liệu mẫu"); }); }
  else if (a === "doImport") doImport();
  else if (a === "nhac") PMO_NHAC.open();
  else if (a === "logout" && SB) { try { await PMO_NHAC.off(); } catch (x) { console.warn(x); } await SB.auth.signOut(); location.reload(); }
  else if (a === "pw" && SB) ACCESS.password(SB, ME.email, false, toast);
  else if (a === "selftest") selftest();
});
/* Rời hồ sơ đang mở mà chưa lưu thì hỏi trước */
function leave(fn) { if (!cur || !canEditT(cur.id ? TASKS.get(cur.id) : null)) return fn(); cur.now = readForm(); if (!changed().length) return fn(); ask(`<h2>Bỏ thay đổi chưa lưu?</h2><p>Bạn đã sửa ở việc này nhưng chưa bấm lưu.</p>`, "Bỏ thay đổi", fn); }
/* Kéo thẻ Kanban sang cột khác */
let card = null;
document.addEventListener("dragstart", e => { const c = e.target.closest?.("[data-card]"); if (!c) return; card = c.dataset.card; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", card); requestAnimationFrame(() => c.classList.add("drg")); });
document.addEventListener("dragover", e => { const c = card && e.target.closest?.("[data-col]"); document.querySelectorAll(".col.over").forEach(x => x !== c && x.classList.remove("over")); if (c) { e.preventDefault(); c.classList.add("over"); } });
document.addEventListener("drop", e => { const c = card && e.target.closest?.("[data-col]"); if (!c) return; e.preventDefault(); const id = card; card = null; if (TASKS.get(id)?.tt !== c.dataset.col) setTTq([id], c.dataset.col); });
document.addEventListener("dragend", () => { card = null; document.querySelectorAll(".col.over,.drg").forEach(x => x.classList.remove("over", "drg")); });
document.addEventListener("input", e => {
  if (e.target.dataset.qa != null) { QA.key = e.target.id.slice(3); QA.val = e.target.value; }
  if (e.target.id === "cmI" && e.inputType === "insertText" && e.data === "@") atPop(e.target);
  if (e.target.id === "pjQ") { st.pjQ = e.target.value; clearTimeout(render.q); render.q = setTimeout(render, 200); }
  if (e.target.id === "q") { st.q = e.target.value; st.lim = 300; save(); clearTimeout(render.q); render.q = setTimeout(render, 200); }
  if (e.target.id === "rp_y" || e.target.id === "rp_d") { const n = rpNow(); DRAFT.set(n.key, { y: $("rp_y").value, d: $("rp_d").value }); rpDraw(); clearTimeout(saveRp.h); saveRp.h = setTimeout(saveRp, 1200); }
  if (e.target.id === "gs") gsDraw();
  if (/^[cp]_/.test(e.target.id)) cfgEd = true;
});
document.addEventListener("change", e => {
  const id = e.target.id;
  if (e.target.dataset.sel) { e.target.checked ? SEL.add(e.target.dataset.sel) : SEL.delete(e.target.dataset.sel); e.target.closest("tr").classList.toggle("on", e.target.checked); return bulkBar(); }
  if (e.target.dataset.selg) { e.target.dataset.selg.split(" ").forEach(i => e.target.checked ? SEL.add(i) : SEL.delete(i)); return render(); }
  if (e.target.dataset.ck) { const i = +e.target.dataset.ck, d = e.target.checked ? 1 : 0; return ckDo(L => L.map((c, j) => j === i ? { ...c, d } : c)); }
  if (id === "cvSys" || id === "cvUu" || id === "cvPic") { st[id] = e.target.value; save(); render(); }
  if (id === "hqLoai") { st.hqLoai = e.target.value; st.hqSo = null; save(); render(); }
  if (id === "hqNam" || id === "hqSo") { st[id] = +e.target.value; save(); render(); }
  if (id === "rpAt" && (!e.target.value || e.target.value > "2020")) { rpDrill = null; st.rpAt = e.target.value; save(); render(); }
  if (id === "xf" && e.target.files[0]) readExcel(e.target.files[0]);
});
addEventListener("keydown", e => {
  if (/^Arrow(Down|Up)$/.test(e.key) && e.target.closest("#gsBox")) { const q = [$("gs"), ...document.querySelectorAll("#gsr button")], n = q[q.indexOf(e.target) + (e.key === "ArrowDown" ? 1 : -1)]; if (n) { e.preventDefault(); n.focus(); } }
  if (e.key === "Enter" && e.target.id === "gs") $("gsr").querySelector("button")?.click();
  if (e.key === "Enter" && !e.isComposing && e.target.dataset?.qa != null) { e.preventDefault(); quickAdd(e.target); }
  if (e.key === "Enter" && !e.isComposing && e.target.id === "ckI") { e.preventDefault(); const t = e.target.value.trim(); if (t) ckDo(L => [...L, { t, d: 0 }], true); }
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.id === "cmI") { e.preventDefault(); cmSend(); }
  if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $("gs").focus(); $("gs").select(); }
  if (e.key === "Escape") { if ($("modal").classList.contains("open")) $("modal").classList.remove("open"); else if (cur) closeDrawer(); else if (SEL.size) { SEL.clear(); render(); } else { $("acc").open = false; gsClose(); } } });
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
  document.querySelector(".me").insertAdjacentHTML("afterend", `<div class="me"><b style="color:var(--ink)">${esc(email)}</b><span>${esc(m.roleName)}${ME.bp ? ", " + esc(ME.bp) : ""}</span><div class="row"><button data-act="nhac">Nhắc việc</button><button data-act="pw">Đổi mật khẩu</button><button data-act="logout">Đăng xuất</button></div></div>`);
  ACCESS.askFirst(SB, session, toast);
  PMO_NHAC.init({ sb: SB, email: ME.email, admin: can("users"), toast, go: h => { if (cur) return leave(() => { closeDrawer(); location.hash = h; }); location.hash = h; } });
  return window.PMO_SUPABASE.make(SB);
}
function loginScreen() { $("main").innerHTML = `<div style="padding:40px 0" id="lg"></div>`; ACCESS.login($("lg"), SB, "Đăng nhập PMO 2027"); }

/* ---------- khởi động ---------- */
function start(saved) {
  if (saved && saved.st) Object.assign(st, saved.st);
  try { const x = sessionStorage.getItem("pmo.re"); if (x && x !== "-") st.pj = x; } catch (e) {}
  document.body.classList.toggle("noside", !!st.sideOff); route();
  const timer = setTimeout(() => { if (!loaded) { const m = $("ldmsg"); if (m) m.textContent = "Chưa kết nối được dữ liệu dùng chung. Dữ liệu sẽ hiện khi kết nối lại."; } }, 10000);
  (async () => {
    if (SELF) { db = await connectSupabase(); if (!db) { clearTimeout(timer); document.body.classList.add("gate"); return; } }
    else db = await window.claude?.use?.("db");
    if (!db) { clearTimeout(timer); loaded = true; canWrite = false; $("main").insertAdjacentHTML("afterbegin", `<p class="msg err">Trình xem này không mở được dữ liệu dùng chung. Hãy đăng nhập claude.ai và mở trang từ link được chia sẻ.</p>`); return; }
    usr = SELF ? null : await window.claude.use("user");
    if (usr) { try { const c = await usr.can("data.write"); if (c === false) canWrite = false; } catch (e) {} }
    db.doc("config/main").onSnapshot(s => { if (s.exists) { const c = s.data(); CFG = Object.assign(JSON.parse(JSON.stringify(P.DEF)), JSON.parse(JSON.stringify(c))); CFG.p = Object.assign({}, P.DEF.p, c.p || {}); } cfgLoaded = true; if (!cur) render(); openWant(); }, () => {});
    db.collection("reports").onSnapshot(s => { s.docChanges().forEach(ch => { if (ch.type === "removed") NOTES.delete(ch.doc.id); else NOTES.set(ch.doc.id, ch.doc.data()); }); if (st.view === "bao-cao") render(); }, () => {});
    db.collection("tasks").onSnapshot(s => {
      s.docChanges().forEach(ch => { if (ch.type === "removed") TASKS.delete(ch.doc.id); else TASKS.set(ch.doc.id, Object.assign({}, ch.doc.data(), { id: ch.doc.id })); });
      if (!s.metadata.fromCache) { loaded = true; clearTimeout(timer); }
      renderSoon(); openWant(); reDone(); popNews();
    }, err => { clearTimeout(timer); loaded = true; toast("Mất kết nối dữ liệu (" + (err?.code || "lỗi") + ")."); render(); });
  })();
}
const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
