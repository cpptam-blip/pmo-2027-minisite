/* Nhắc việc: thông báo trên điện thoại, máy tính (Web Push) và Zalo Bot. Phần gửi nằm ở supabase/functions/pmo-notify */
(function () {
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), APP = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
  const HELP = { ios: "Trên iPhone, iPad: bấm nút Chia sẻ, chọn “Thêm vào MH chính”, rồi mở app từ biểu tượng vừa thêm để bật thông báo.", deny: "Thông báo đang bị chặn. Mở phần cài đặt thông báo của trình duyệt hoặc điện thoại, cho phép PMO 2027, rồi mở lại app.", no: "Trình duyệt này không nhận được thông báo. Hãy dùng Chrome, Edge hoặc Safari bản mới." };
  const ZALO = false; // Bryan tạm chưa dùng Zalo (30/12/2026). Đổi thành true để hiện lại, phần gửi vẫn còn nguyên
  // Từ Chrome 152, app cài trên Mac cần thêm quyền thông báo của chính macOS; web không đọc được quyền này nên phải chỉ người dùng tự xem
  const MAC = /Macintosh/.test(navigator.userAgent) && !IOS, MNAME = APP ? "PMO 2027" : /Chrome/.test(navigator.userAgent) ? "Google Chrome" : "Safari";
  const MACHELP = `<details class="nhm"><summary>Không thấy popup hoặc không có tiếng trên máy Mac?</summary><ol><li>Mở menu Apple, chọn <b>Cài đặt hệ thống</b> (System Settings), vào <b>Thông báo</b> (Notifications).</li><li>Chọn <b>${MNAME}</b>, bật <b>Cho phép thông báo</b> (Allow notifications), tích <b>Màn hình nền</b> (Desktop), chọn kiểu <b>Kéo dài</b> (Persistent) để popup đứng yên tới khi bấm.</li><li>Nếu đang nối màn hình ngoài hoặc chia sẻ màn hình: ở đầu trang Thông báo, cho phép thông báo khi phản chiếu hoặc chia sẻ màn hình (mirroring or sharing the display).</li><li>Tắt chế độ <b>Tập trung</b> (Focus), rồi bấm Gửi thử.</li></ol></details>`;
  let o = null, S = null, reg = null, sub = null, code = "", poll = 0;
  const vi = e => { const m = String(e?.message || e || ""); return /fetch|network/i.test(m) ? "Mất kết nối mạng, chưa làm được." : m || "Có lỗi xảy ra"; };
  const rpc = async (f, a) => { const { data, error } = await o.sb.rpc(f, a); if (error) throw new Error(vi(error)); return data; };
  // on: máy này đang nhận; off: bật được; ios: phải thêm ra màn hình chính trước; deny: đã chặn; no: không hỗ trợ
  const state = () => can ? Notification.permission === "denied" ? "deny" : sub && Notification.permission === "granted" ? "on" : "off" : IOS && !APP ? "ios" : "no";
  const save = () => { const j = sub.toJSON(); return rpc("pmo_push_save", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }); };

  async function init(opt) {
    o = opt;
    try { S = await rpc("pmo_nhac"); } catch (e) { console.warn(e); return; } if (!S) return;
    if (can) try {
      reg = await navigator.serviceWorker.register("sw.js"); sub = await reg.pushManager.getSubscription();
      if (sub && Notification.permission === "granted") await save(); // cập nhật cho đúng người đang đăng nhập trên máy này
      navigator.serviceWorker.addEventListener("message", e => { if (/^#[\w-]+$/.test(e.data?.go || "")) o.go(e.data.go); });
    } catch (e) { console.warn(e); }
    invite();
  }
  /* Dải mời bật, hiện một lần cho mỗi người trên mỗi máy */
  function invite() {
    document.getElementById("nhInv")?.remove();
    if (!S || ZALO && S.linked || state() === "on" || ls.get("pmo.nhac") === o.email) return;
    const d = document.createElement("div"); d.id = "nhInv"; d.className = "nhi";
    d.innerHTML = `<p>Nhận nhắc việc qua thông báo điện thoại${ZALO ? " hoặc Zalo" : ""}.</p><button class="pri" data-a="open">Cài nhắc việc</button><button data-a="later">Để sau</button>`;
    d.onclick = e => { const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return; ls.set("pmo.nhac", o.email); d.remove(); if (a === "open") open(); };
    document.querySelector("main").before(d);
  }
  async function on() {
    const p = await Notification.requestPermission(); if (p !== "granted") throw new Error(p === "denied" ? HELP.deny : "Chưa cho phép thông báo.");
    if (!S.pub) S = await rpc("pmo_nhac"); if (!reg || !S.pub) throw new Error("Chưa bật được thông báo, hãy tải lại trang rồi thử lại.");
    await navigator.serviceWorker.ready;
    try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: S.pub }); } catch (e) { console.warn(e); throw new Error("Trình duyệt chưa đăng ký được thông báo. Hãy thử lại, hoặc dùng Chrome, Edge, Safari bản mới."); }
    await save(); o.toast("Đã bật, chờ tin thử trong vài giây"); rpc("pmo_nhac_test", { p_endpoint: sub.endpoint }).catch(console.warn);
  }
  /* Tắt trên máy này; cũng gọi khi đăng xuất để người sau không nhận nhầm */
  async function off() { if (!sub) return; await rpc("pmo_push_drop", { p_endpoint: sub.endpoint }); await sub.unsubscribe(); sub = null; }

  const body = () => {
    const s = state(), adm = o.admin, bot = S.bot ? `<b>${esc(S.bot)}</b>` : "";
    return `<h2>Nhắc việc</h2>${S.chuc_danh ? `<p class="small">Bạn nhận việc của chức danh <b>${esc(S.chuc_danh)}</b>: việc mới giao, việc chờ duyệt, trao đổi, và tin tổng hợp mỗi sáng.</p>` : `<p class="msg warn">Tài khoản này chưa có chức danh nên chưa nhận được nhắc việc. Quản trị đặt chức danh ở Cài đặt, mục Người dùng.</p>`}
    <section class="nhs"><h3>Thông báo trên máy này</h3>${s === "on" ? `<p>Đang bật.</p><div class="row"><button data-n="test">Gửi thử</button><button data-n="off">Tắt</button></div>${MAC ? MACHELP : ""}` : s === "off" ? `<p>Chưa bật. Mỗi điện thoại, máy tính bật riêng một lần.</p><button class="pri" data-n="on">Bật thông báo</button>` : `<p>${HELP[s]}</p>`}</section>
    ${ZALO ? `<section class="nhs"><h3>Zalo</h3>${!S.has_token ? `<p>${adm ? "Chưa có bot. Làm theo các bước dưới đây để mở cho cả đội." : "Quản trị chưa mở phần này."}</p>` : S.err && !S.bot ? `<p class="msg err">${esc(S.err)}</p>` : !S.bot ? `<p>Đang kết nối với bot, chờ vài giây.</p>` : S.linked ? `<p>Đã nối với Zalo${S.zname ? ` <b>${esc(S.zname)}</b>` : ""}, tin gửi từ bot ${bot}.</p><div class="row"><button data-n="ztest">Gửi thử</button><button data-n="zoff">Ngắt</button></div>` : code ? `<ol><li>Mở Zalo, ${S.link ? `vào <a href="${esc(S.link)}" target="_blank" rel="noopener">trang của bot</a>` : `tìm bot ${bot}`}.</li><li>Gửi mã này cho bot: <b class="nhc">${code.slice(0, 4)} ${code.slice(4)}</b><button data-n="copy">Chép mã</button></li></ol><p class="small muted">Mã dùng được 15 phút. Nối xong màn hình này tự đổi.</p>` : `<p>Nhận tin từ bot ${bot} trong Zalo của bạn.</p><button class="pri" data-n="code">Nối Zalo</button>`}
    ${adm ? `<details${S.has_token ? "" : " open"}><summary>${S.has_token ? "Đổi bot" : "Mở Zalo cho cả đội"}</summary>${S.err && S.bot ? `<p class="msg err">${esc(S.err)}</p>` : ""}<ol><li>Trong Zalo, tìm <b>Zalo Bot Manager</b>, mở menu, chọn <b>Tạo bot</b>.</li><li>Đặt tên bắt đầu bằng chữ Bot, ví dụ Bot PMO 2027.</li><li>Zalo nhắn lại Bot Token. Chép dán vào ô dưới.</li></ol><label>Bot Token<input id="nhT" type="password" autocomplete="off" spellcheck="false" placeholder="${S.has_token ? "Đã lưu, chỉ dán khi muốn đổi" : ""}"></label><label>Link mở bot (nếu có)<input id="nhL" type="url" placeholder="https://zalo.me/..." value="${esc(S.link || "")}"></label><button data-n="bot">Lưu</button></details>` : ""}</section>` : ""}
    <div class="row mf"><button data-n="x">Đóng</button></div>`;
  };
  async function open() {
    if (!o) return; const M = document.getElementById("modal"), B = document.getElementById("mbx"); B.classList.remove("wide"); code = "";
    if (!S) { try { S = await rpc("pmo_nhac"); } catch (e) { return o.toast(e.message); } if (!S) return; }
    const draw = () => { const T = B.querySelector("#nhT")?.value, L = B.querySelector("#nhL")?.value, d = B.querySelector("details")?.open; B.innerHTML = body(); if (T) B.querySelector("#nhT").value = T; if (L) B.querySelector("#nhL").value = L; if (d) B.querySelector("details").open = true; };
    const shown = () => M.classList.contains("open") && B.querySelector(".nhs"), close = () => { clearInterval(poll); M.classList.remove("open"); invite(); };
    const watch = done => { clearInterval(poll); let n = 0; poll = setInterval(async () => { if (!shown() || ++n > 200) return clearInterval(poll); try { S = await rpc("pmo_nhac"); } catch { return; } if (done()) { clearInterval(poll); code = ""; draw(); } }, 4000); };
    draw(); M.classList.add("open"); B.querySelector("button:not([data-n=x])")?.focus();
    const act = {
      on, off: async () => { await off(); o.toast("Đã tắt thông báo trên máy này"); }, test: async () => { await rpc("pmo_nhac_test", { p_endpoint: sub.endpoint }); o.toast("Đã gửi thử, chờ vài giây"); },
      ztest: async () => { await rpc("pmo_nhac_test"); o.toast("Đã gửi thử qua Zalo"); }, zoff: async () => { await rpc("pmo_zalo_off"); S = await rpc("pmo_nhac"); o.toast("Đã ngắt Zalo"); },
      code: async () => { code = await rpc("pmo_zalo_code"); watch(() => S.linked); }, copy: async () => { await navigator.clipboard.writeText(code); o.toast("Đã chép mã"); },
      bot: async () => { const t = B.querySelector("#nhT").value.trim(); if (!t && !S.has_token) throw new Error("Dán Bot Token trước."); await rpc("pmo_zalo_bot", { p_token: t, p_link: B.querySelector("#nhL").value.trim() }); B.querySelector("#nhT").value = ""; S = await rpc("pmo_nhac"); if (t) watch(() => S.bot || S.err); o.toast("Đã lưu"); }
    };
    B.onclick = async e => { const b = e.target.closest("[data-n]"); if (!b || b.disabled) return; if (b.dataset.n === "x") return close(); b.disabled = true; try { await act[b.dataset.n](); if (b.dataset.n !== "copy") draw(); } catch (x) { console.warn(x); o.toast(vi(x)); } finally { b.disabled = false; } };
  }
  window.PMO_NHAC = { init, open, off, state: () => S ? state() : "", ready: () => !!S };
})();
