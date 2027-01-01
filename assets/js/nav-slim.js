/* =========================================================
   ناف بار مبسّط — ٤ لينكات في النص
   بيقصّر اللينكات الموجودة نفسها (مش بيعمل لينكات جديدة)، فالأسماء
   والترتيب لسه بيتظبطوا من لوحة التحكم → محتوى الموقع → «بار اللينكات».
   عايز ٤ غيرهم؟ غيّر المسارات في WANT تحت.
   ========================================================= */
(function () {
  "use strict";
  var WANT = ["index.html", "courses.html", "bundles.html", "about.html"];
  var MAX = 4;

  function norm(href) {
    try {
      var u = new URL(href || "", location.href);
      return u.pathname.split("/").pop() || "index.html";
    } catch (e) { return String(href || ""); }
  }

  function apply() {
    var nav = document.querySelector(".site-header .nav-links");
    if (!nav) return false;
    if (nav.dataset.slim) return true;
    var links = [].filter.call(nav.children, function (e) { return e.tagName === "A"; });
    if (!links.length) return false;

    var keep = [];
    WANT.forEach(function (w) {
      for (var i = 0; i < links.length; i++) {
        if (keep.indexOf(links[i]) < 0 && norm(links[i].getAttribute("href")) === w) { keep.push(links[i]); break; }
      }
    });
    /* لو مالقيناش الأربعة بالمسارات، نكمّل من الترتيب نفسه لحد ٤ */
    for (var j = 0; j < links.length && keep.length < MAX; j++) {
      if (keep.indexOf(links[j]) < 0) keep.push(links[j]);
    }
    if (keep.length < 2) return false;

    links.forEach(function (a) { if (keep.indexOf(a) < 0 && a.parentNode) a.parentNode.removeChild(a); });
    nav.dataset.slim = "1";
    nav.classList.add("is-slim");
    return true;
  }

  if (apply()) return;
  var n = 0;
  var t = setInterval(function () {
    if (apply() || ++n > 40) clearInterval(t);
  }, 150);
})();
