/* =========================================================
   إشعارات المتصفح (Web Push) — من غير أي خدمة مدفوعة
   التسجيل بيحصل مرة واحدة لما الطالب يدوس «سماح بالإشعارات».
   ========================================================= */
(function () {
  "use strict";
  const KEY = (window.SITE_CONFIG && window.SITE_CONFIG.VAPID_PUBLIC_KEY) ||
    "BJ0pFVNiVCBliul1wy_5-lRN-fwDdX84HmDGVZIqTsHU6t9dHzf7jo9lK688ldciM4-PB6z5K2Qwfv7bW778nF8";

  function b64ToU8(s) {
    const p = "=".repeat((4 - (s.length % 4)) % 4);
    const b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/"));
    const out = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
    return out;
  }
  const supported = () => !!KEY && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

  async function register() {
    if (!supported()) return null;
    try { return await navigator.serviceWorker.register("sw.js"); } catch (e) { return null; }
  }

  async function current() {
    if (!supported()) return { state: "unsupported" };
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    return { state: sub ? "on" : (Notification.permission === "denied" ? "denied" : "off"), sub: sub };
  }

  async function enable() {
    if (!supported()) throw new Error("المتصفح ده مش بيدعم الإشعارات");
    if ("Notification" in window && Notification.permission === "denied") {
      throw new Error("الإشعارات مقفولة من إعدادات المتصفح — افتحها من إعدادات الموقع");
    }
    const reg = await register();
    if (!reg) throw new Error("مش قادر أسجّل الإشعارات، جرب من Chrome");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") throw new Error("لازم توافق على الإشعارات من المتصفح");
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(KEY) });
    }
    await DB.push.save(sub.toJSON());
    return true;
  }

  async function disable() {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (sub) {
      try { await DB.push.remove(sub.endpoint); } catch (e) { }
      await sub.unsubscribe();
    }
    return true;
  }

  window.PUSH = { supported, register, current, enable, disable };
})();
