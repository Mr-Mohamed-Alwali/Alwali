/* =========================================================
   ناف بار مبسّط — ٤ لينكات في النص
   غيّر اللينكات من السطور اللي تحت بس.
   ========================================================= */
(function () {
  "use strict";
  var LINKS = [
    { href: "index.html", label: "الرئيسية" },
    { href: "courses.html", label: "الكورسات" },
    { href: "subscribe.html", label: "اشترك" },
    { href: "about.html", label: "عن المنصة" }
  ];

  function apply() {
    var nav = document.querySelector(".site-header .nav-links");
    if (!nav) return false;
    if (nav.dataset.slim) return true;
    nav.dataset.slim = "1";
    nav.classList.add("is-slim");
    var here = location.pathname.split("/").pop() || "index.html";
    nav.innerHTML = LINKS.map(function (l) {
      return '<a href="' + l.href + '"' + (l.href === here ? ' class="is-active"' : "") + ">" + l.label + "</a>";
    }).join("");
    return true;
  }

  if (apply()) return;
  var n = 0;
  var t = setInterval(function () {
    if (apply() || ++n > 40) clearInterval(t);
  }, 150);
})();
