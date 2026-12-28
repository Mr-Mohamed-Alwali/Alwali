/* =========================================================
   تعديل أي نص في الموقع
   =========================================================
   المحتوى اللي في content.js بيغطي النصوص المهمة. الملف ده بيكمّل
   الباقي: أي نص ظاهر في أي صفحة يبقى قابل للتعديل من غير كود.

   إزاي:
   - كل نص ليه مفتاح ثابت مبني على مكانه في الصفحة: any.<صفحة>.<مسار>
   - التعديلات بتتخزن في نفس جدول site_content (نفس اللي content.js
     بيستخدمه)، فمفيش جدول جديد ومفيش حاجة بتتغيّر في الـCSS.
   - وضع التعديل: نفس ?edit=1 بتاع edit.js — دوس على أي نص واكتب مكانه.
   - أي صفحة بتطبّق التعديلات المحفوظة عند التحميل، ولو مفيش تعديل
     الصفحة بتظهر زي ما هي بالظبط.
   ========================================================= */
(function () {
  "use strict";
  if (!window.UI || !window.DB) return;

  const PAGE = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/i, "") || "index";
  const PREFIX = "any." + PAGE + ".";
  const SKIP_TAGS = /^(SCRIPT|STYLE|SVG|PATH|G|CIRCLE|RECT|LINE|POLYLINE|POLYGON|DEFS|USE|IMG|BR|HR|INPUT|TEXTAREA|SELECT|OPTION|IFRAME|VIDEO|AUDIO|CANVAS|SOURCE|TRACK)$/;
  const SKIP_ATTR = ["data-edit", "data-edit-skip", "data-no-anytext"];

  let map = {};
  let editing = false;

  /* ---------- المسار الثابت للعنصر ---------- */
  function pathOf(el) {
    const parts = [];
    let n = el;
    while (n && n !== document.body && n.parentElement) {
      parts.unshift(Array.prototype.indexOf.call(n.parentElement.children, n));
      n = n.parentElement;
    }
    return parts.join("-");
  }
  function elAt(path) {
    if (!path) return null;
    let n = document.body;
    const segs = String(path).split("-");
    for (let i = 0; i < segs.length; i++) {
      const idx = Number(segs[i]);
      if (!n || !n.children || !n.children[idx]) return null;
      n = n.children[idx];
    }
    return n;
  }

  /* ---------- هل العنصر نصوص بس؟ ---------- */
  function isTextLeaf(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS.test(el.tagName)) return false;
    if (el.children.length) return false;
    if (!el.textContent || !el.textContent.trim()) return false;
    if (el.closest("[data-edit]")) return false;          // بتاعة content.js
    for (let i = 0; i < SKIP_ATTR.length; i++) if (el.hasAttribute(SKIP_ATTR[i])) return false;
    if (el.isContentEditable) return false;
    if (el.closest("svg")) return false;
    return true;
  }

  /* ---------- تطبيق التعديلات المحفوظة ---------- */
  function applyAll() {
    Object.keys(map).forEach(k => {
      if (k.indexOf(PREFIX) !== 0) return;
      const v = map[k];
      if (v == null) return;
      const el = elAt(k.slice(PREFIX.length));
      if (!el || !isTextLeaf(el)) return;
      if (el.textContent !== v) el.textContent = v;
    });
  }

  function load() {
    if (window.UI.content) {
      map = UI.content() || {};
      applyAll();
      return Promise.resolve();
    }
    return DB.content().then(c => { map = c || {}; applyAll(); }).catch(() => {});
  }

  /* ---------- وضع التعديل ---------- */
  function save(key, value) {
    const payload = {};
    payload[key] = value;
    return DB.admin.saveContent(payload);
  }

  function wire(el) {
    el.setAttribute("data-anytext", "1");
    el.classList.add("anytext-hit");
    el.addEventListener("click", ev => {
      if (!editing) return;
      if (el.isContentEditable) return;
      ev.preventDefault();
      ev.stopPropagation();
      const key = PREFIX + pathOf(el);
      const before = el.textContent;
      el.setAttribute("contenteditable", "true");
      el.classList.add("anytext-on");
      el.focus();
      const finish = async () => {
        el.removeAttribute("contenteditable");
        el.classList.remove("anytext-on");
        el.removeEventListener("blur", finish);
        const after = el.textContent.replace(/\s+/g, " ").trim();
        if (!after || after === before.trim()) { el.textContent = before; return; }
        try {
          await save(key, after);
          map[key] = after;
          UI.toast("اتحفظ ✅ — النص ده هيفضل زي ما كتبته", "ok");
        } catch (e) {
          el.textContent = before;
          UI.toast(e.message || "مش قادر أحفظ", "err");
        }
      };
      el.addEventListener("blur", finish);
      el.addEventListener("keydown", e => {
        if (e.key === "Escape") { el.textContent = before; el.blur(); }
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); el.blur(); }
      });
    }, true);
  }

  function enableEditing() {
    editing = true;
    document.body.classList.add("anytext-mode");
    document.querySelectorAll("body *").forEach(el => {
      if (!isTextLeaf(el)) return;
      if (el.hasAttribute("data-anytext")) return;
      if (el.closest("[data-no-anytext]")) return;
      wire(el);
    });
  }

  /* ---------- الإقلاع ---------- */
  window.UI.boot = (function (orig) {
    return async function (opts) {
      const me = await orig.apply(this, arguments);
      await load();
      if (new URLSearchParams(location.search).get("edit") === "1" && me && me.role === "admin") {
        enableEditing();
        const bar = document.createElement("div");
        bar.className = "anytext-bar";
        bar.innerHTML = "دوس على أي نص في الصفحة واكتب مكانه — بيتحفظ لوحده.";
        document.body.appendChild(bar);
        setTimeout(() => bar.classList.add("is-out"), 6000);
      }
      return me;
    };
  })(window.UI.boot);

  window.ANYTEXT = { applyAll, reload: load, keyOf: el => PREFIX + pathOf(el) };
})();
