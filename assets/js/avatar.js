/* =========================================================
   أفاتار المستر — بيطلّ من الجنب ويقول جملة قصيرة
   =========================================================
   Avatar.say("welcome" | "subscribe" | "joined" | "lesson_open" |
              "wrong" | "right" | "lesson_done" | "exam_pass" | "exam_fail")
   - بيظهر مرة واحدة بس لكل لحظة في الجلسة الواحدة.
   - مش بيظهر خالص لو الأدمن قافل المفتاح أو مفيش صورة مرفوعة.
   - بيختفي لوحده بعد ٦ ثواني، أو أول ما الطالب يدوس عليه.
   - مش بيمنع أي كليك برّه (الحاوية pointer-events:none).
   ========================================================= */
(function () {
  "use strict";

  const SHOW_MS = 6000;

  /* مدة الظهور لكل لحظة — بتتظبط من لوحة التحكم → محتوى الموقع → أفاتار المستر */
  function showMs(moment) {
    try {
      const v = Number(String(UI.t("avatar.ms." + moment) || "").trim());
      return v > 0 ? v : SHOW_MS;
    } catch (e) { return SHOW_MS; }
  }
  const LINES = {
    welcome:     "avatar.line.welcome",
    subscribe:   "avatar.line.subscribe",
    joined:      "avatar.line.joined",
    lesson_open: "avatar.line.lesson_open",
    wrong:       "avatar.line.wrong",
    right:       "avatar.line.right",
    lesson_done: "avatar.line.lesson_done",
    exam_pass:   "avatar.line.exam_pass",
    exam_fail:   "avatar.line.exam_fail"
  };

  let el = null;
  let timer = null;
  let outTimer = null;
  let lastMoment = "";
  let miniTimer = null;

  function flag(v) {
    v = String(v == null ? "" : v).trim().toLowerCase();
    return v === "1" || v === "true" || v === "on" || v === "yes";
  }

  function enabled() {
    try { return flag(UI.t("avatar.enabled")); } catch (e) { return false; }
  }

  /* صورة اللحظة، وإلا الصورة الافتراضية، وإلا مفيش ظهور */
  function imageSrc(moment) {
    try {
      return String(UI.t("image.avatar." + moment) || UI.t("image.avatar") || "").trim();
    } catch (e) { return ""; }
  }

  function lineFor(moment) {
    const key = LINES[moment];
    if (!key) return "";
    try { return String(UI.t(key) || "").trim(); } catch (e) { return ""; }
  }

  function seenThisSession(moment) {
    try { return sessionStorage.getItem("sobhy_av_" + moment) === "1"; } catch (e) { return false; }
  }
  function markSeen(moment) {
    try { sessionStorage.setItem("sobhy_av_" + moment, "1"); } catch (e) {}
  }

  function build(src) {
    if (el) {
      const img = el.querySelector("img");
      if (img.getAttribute("src") !== src) img.src = src;
      return el;
    }
    el = document.createElement("div");
    el.className = "avatar-peek";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML = '<div class="avatar-bubble"><p></p></div><img class="avatar-img" alt="">';
    el.addEventListener("click", hide);
    el.querySelector("img").src = src;
    document.body.appendChild(el);
    return el;
  }

  function hide() {
    clearTimeout(miniTimer);
    clearTimeout(timer);
    timer = null;
    if (!el) return;
    el.classList.remove("is-in");
    el.classList.add("is-out");            /* ينسحب ويرجع للحد بسرعة */
    el.setAttribute("aria-hidden", "true");
    clearTimeout(outTimer);
    outTimer = setTimeout(() => {
      if (el) el.classList.remove("is-out");
    }, 280);
  }

  function say(moment, opts) {
    opts = opts || {};
    if (!enabled()) return false;
    if (!LINES[moment]) return false;
    if (!opts.force && seenThisSession(moment)) return false;
    if (moment === lastMoment && el && el.classList.contains("is-in")) return false;
    const src = imageSrc(moment);
    if (!src) return false;
    const line = lineFor(moment);
    if (!line) return false;

    build(src);
    /* لو اللحظة ليها مكان مخصوص (رُكن الفيديو مثلًا) بنحطها جوّاه بدل الشاشة */
    let host = document.body, docked = false;
    if (opts.dock) {
      const d = document.querySelector(opts.dock);
      if (d) { host = d; docked = true; }
    }
    if (el.parentNode !== host) host.appendChild(el);
    el.classList.toggle("is-docked", docked);
    const sides = ["right", "left"];
    const side = sides[Math.floor(Math.random() * sides.length)];
    el.setAttribute("data-side", side);
    el.querySelector(".avatar-bubble p").textContent = line;
    el.setAttribute("aria-hidden", "false");
    clearTimeout(outTimer);
    el.classList.remove("is-in");
    el.classList.remove("is-out");
    void el.offsetWidth;               /* إعادة ضبط الحركة عشان تبدأ من الأول */
    el.classList.add("is-in");

    markSeen(moment);
    lastMoment = moment;
    /* بعد ما الكلام يتقري، الأفاتار بيصغّر لصورة صغيرة في الرُكن —
       عشان ما يغطّيش نص أو زرار وهو عائم على المحتوى */
    el.classList.remove("is-mini");
    clearTimeout(miniTimer);
    if (!docked) miniTimer = setTimeout(() => { if (el) el.classList.add("is-mini"); }, 3200);
    clearTimeout(timer);
    timer = setTimeout(hide, opts.ms || showMs(moment));
    return true;
  }

  /* يتنادى مرة واحدة بس لكل كورس (بمفتاح localStorage) */
  function once(key, moment) {
    try {
      const k = "sobhy_av_" + key;
      if (localStorage.getItem(k)) return false;
      localStorage.setItem(k, "1");
    } catch (e) { /* المتصفح قافل التخزين */ }
    return say(moment);
  }

  /* الأفاتار العائم بيختفي أول ما الطالب يعمل سكرول — عشان ما يغطّيش نص
     أو زرار وهو بيقرا. الرُكن المتحرك (is-docked) جوّه الفيديو مش بيتأثر. */
  let scrollStart = 0;
  addEventListener("scroll", () => {
    if (!el || !el.classList.contains("is-in") || el.classList.contains("is-docked")) return;
    if (!scrollStart) scrollStart = scrollY;
    if (Math.abs(scrollY - scrollStart) > 90) { scrollStart = scrollY; hide(); }
  }, { passive: true });

  /* أول ما الطالب يفتح المنصة في الجلسة دي */
  function welcome() { say("welcome"); }

  window.Avatar = { say: say, once: once, hide: hide, enabled: enabled, welcome: welcome };
  /* أول ما يفتح المنصة — مش في صفحة الدرس (هناك بيطلع «اسمع بتركيز» بدالها) */
  setTimeout(() => {
    try {
      /* صفحة تسجيل الدخول: الأفاتار بيظهر كل مرة تدخلها، مش مرة واحدة في الجلسة */
      if (/login\.html$/i.test(location.pathname)) { say("welcome", { force: true }); return; }
      if (!/lesson\.html$/i.test(location.pathname)) welcome();
    } catch (e) {}
  }, 1600);
})();
