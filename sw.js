// Chỉ nhận và mở thông báo. Không lưu đệm trang, nên app luôn là bản mới nhất
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let m = {}; try { m = e.data.json(); } catch { }
  e.waitUntil(self.registration.showNotification(m.title || "PMO 2027", { body: m.body || "", icon: "icon-192.png", tag: m.tag, renotify: !!m.tag, lang: "vi", data: { url: m.url } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const u = e.notification.data?.url, hash = /^#[\w-]+$/.test(u || "") ? u : "#cua-toi";
  e.waitUntil((async () => {
    const c = (await self.clients.matchAll({ type: "window" })).find(x => x.url.startsWith(self.registration.scope));
    if (c) { c.postMessage({ go: hash }); return c.focus(); } return self.clients.openWindow(self.registration.scope + hash);
  })());
});
