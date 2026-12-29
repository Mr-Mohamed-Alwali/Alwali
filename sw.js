/* =========================================================
   Service Worker — إشعارات المتصفح (Web Push)
   بيستقبل الإشعار ويظهره حتى لو الموقع مقفول.
   ========================================================= */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; }
  catch (e) { d = { body: event.data ? event.data.text() : "" }; }
  const title = d.title || "منصة الوالي";
  const opts = {
    body: d.body || "",
    icon: "assets/img/crest.svg",
    badge: "assets/img/crest.svg",
    dir: "rtl",
    lang: "ar",
    tag: d.tag || "alwali",
    renotify: true,
    data: { url: d.url || "dashboard.html" }
  };
  event.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "dashboard.html";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const c of list) { if (c.url.indexOf(url) > -1) return c.focus(); }
      return self.clients.openWindow(url);
    })
  );
});
