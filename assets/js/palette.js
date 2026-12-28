/* =========================================================
   لوحة ألوان الموقع — مصدر الحقيقة الوحيد هو متغيرات الـCSS
   =========================================================
   الملف ده بيتحمّل في الـ<head> بتاع كل صفحة، قبل أي حاجة.
   شغله:
   ١) يقرأ الألوان المحفوظة من الكاش على المتصفح ويطبّقها فورًا
      (عشان مفيش «فلاش» بلون تاني لأي زائر راجع).
   ٢) بعد ما الصفحة تحمّل، يجيب الألوان المحفوظة من قاعدة البيانات
      ويطبّقها — ولو النت وقع أو مفيش ألوان محفوظة، بيفضل على
      الافتراضي اللي في الـCSS، فالموقع بيفتح عادي في كل الحالات.
   ٣) يوفّر واجهة صغيرة لتعديل الألوان من لوحة التحكم
      (assets/js/palette-admin.js).

   القيم الافتراضية هنا = نفس ألوان نسخة v8 بالظبط، يعني الموقع
   شكله ما بيتغيّرش قبل ما المستر يلمس أي حاجة.
   ========================================================= */
(function () {
  "use strict";

  const DB_KEY = "theme.palette";        // مفتاح التخزين في جدول site_content
  const CACHE_KEY = "sobhy_palette_v1";  // كاش على المتصفح لأول رسم للصفحة
  const DEMO_CONTENT_KEY = "sobhy_content_v1";
  const STYLE_ID = "sobhy-palette";
  const THEMES = ["dark", "light"];

  /* ---------- المجموعات ---------- */
  const GROUPS = [
    { id: "page",  title: "خلفية الموقع",        note: "اللون اللي ورا كل حاجة في الصفحة." },
    { id: "card",  title: "الكارت",              note: "خلفية الكارت، لون الحدود وسُمكها، واستدارة الحواف." },
    { id: "text",  title: "النصوص",              note: "النص الأساسي والنص الثانوي (الوصف والسطور الصغيرة)." },
    { id: "nav",   title: "الشريط العلوي",       note: "شريط التنقل اللي فوق في كل الصفحات." },
    { id: "btn",   title: "الأزرار",             note: "الزرار الأساسي (اشترك / افتح) والزرار الثانوي (الشبح)." },
    { id: "chip",  title: "الشيبس وأزرار الأكشن", note: "الشيبس الصغيرة على الكارت (زي «١ درس» و«من ٢٥٠ جنيه»)." },
    { id: "state", title: "نجاح / تحذير / خطأ",   note: "ألوان الحالات: مفعّل، مستني، موقوف أو خطأ." },
    { id: "cover", title: "غلاف الكورس (لما مفيش صورة)", note: "الشكل اللي بيظهر مكان الغلاف لو الكورس ملوش صورة." }
  ];

  /* ---------- التوكنز ----------
     def  : القيمة اللي بتتحط في الـCSS لو مفيش تعديل (نفس v8)
     pick : القيمة اللي بتظهر في منتقي اللون (hex) — للتوكنز اللي
            قيمتها الافتراضية معادلة (color-mix / var) بناخد اللون
            الناتج عنها عشان المنتقي يشتغل.                        */
  const TOKENS = [
    { id: "bg", group: "page", label: "خلفية الصفحة", vars: ["--bg"], kind: "color",
      def: { dark: "#080C14", light: "#F3F4F6" } },

    { id: "cardBg", group: "card", label: "خلفية الكارت", kind: "color",
      vars: ["--surface", "--card", "--surface-solid"],
      def: { dark: "#0D549B", light: "#FFFFFF" } },
    { id: "cardBd", group: "card", label: "لون حدود الكارت", kind: "color",
      vars: ["--line", "--border"],
      def: { dark: "#1F2937", light: "#D1D5DB" } },
    { id: "cardBw", group: "card", label: "سُمك الحدود", kind: "px", vars: ["--card-bw"],
      def: { dark: "1px", light: "1px" } },
    { id: "cardRadius", group: "card", label: "استدارة الحواف", kind: "px", vars: ["--card-radius"],
      def: { dark: "22px", light: "22px" } },

    { id: "text", group: "text", label: "النص الأساسي", kind: "color", vars: ["--text"],
      def: { dark: "#FFFFFF", light: "#111827" } },
    { id: "muted", group: "text", label: "النص الثانوي", kind: "color", vars: ["--muted"],
      def: { dark: "#B5ECFF", light: "#6B7280" } },

    { id: "navBg", group: "nav", label: "خلفية الشريط", kind: "color", vars: ["--nav-bg"], follows: "bg",
      def: { dark: "color-mix(in srgb, var(--bg) 78%, transparent)", light: "color-mix(in srgb, var(--bg) 78%, transparent)" },
      pick: { dark: "#080C14", light: "#F3F4F6" } },
    { id: "navInk", group: "nav", label: "لون نص الشريط", kind: "color", vars: ["--nav-ink"],
      def: { dark: "var(--muted)", light: "var(--muted)" },
      pick: { dark: "#B5ECFF", light: "#6B7280" } },

    { id: "cta", group: "btn", label: "الزرار الأساسي — الخلفية", kind: "color", vars: ["--cta"],
      def: { dark: "#0080FF", light: "#0861C5" } },
    { id: "ctaInk", group: "btn", label: "الزرار الأساسي — لون النص", kind: "color", vars: ["--cta-ink"],
      def: { dark: "#FFFFFF", light: "#FFFFFF" } },
    { id: "ctaHero", group: "btn", label: "زرار الشريط العلوي والهيرو (الأخضر)", kind: "color", vars: ["--cta-hero"],
      def: { dark: "#4BF7A1", light: "#4BF7A1" } },
    { id: "btn2Bg", group: "btn", label: "الزرار الثانوي — الخلفية", kind: "color", vars: ["--btn2-bg"],
      def: { dark: "var(--surface-2)", light: "var(--surface-2)" },
      pick: { dark: "#0E335D", light: "#D1D5DB" } },
    { id: "btn2Ink", group: "btn", label: "الزرار الثانوي — لون النص", kind: "color", vars: ["--btn2-ink"],
      def: { dark: "var(--text)", light: "var(--text)" },
      pick: { dark: "#FFFFFF", light: "#111827" } },

    { id: "chipBg", group: "chip", label: "الشيب — الخلفية", kind: "color", vars: ["--chip-bg"],
      def: { dark: "var(--surface-2)", light: "var(--surface-2)" },
      pick: { dark: "#0E335D", light: "#D1D5DB" } },
    { id: "chipInk", group: "chip", label: "الشيب — لون النص", kind: "color", vars: ["--chip-ink"],
      def: { dark: "var(--muted)", light: "var(--muted)" },
      pick: { dark: "#B5ECFF", light: "#6B7280" } },
    { id: "chipBd", group: "chip", label: "الشيب — لون الحدود", kind: "color", vars: ["--chip-bd"],
      def: { dark: "var(--line-strong)", light: "var(--line-strong)" },
      pick: { dark: "#0694FF", light: "#9CA3AF" } },

    { id: "ok", group: "state", label: "نجاح (مفعّل)", kind: "color", vars: ["--ok"],
      def: { dark: "#4BF7A1", light: "#0A8308" } },
    { id: "warn", group: "state", label: "تحذير (مستني)", kind: "color", vars: ["--warn"],
      def: { dark: "#FBBF24", light: "#B45309" } },
    { id: "danger", group: "state", label: "خطأ (موقوف)", kind: "color", vars: ["--danger"],
      def: { dark: "#F43F5E", light: "#9F1239" } },

    { id: "phBg", group: "cover", label: "خلفية الغلاف", kind: "color", vars: ["--ph-bg"],
      def: { dark: "#0A3D6E", light: "#EEF1F5" } },
    { id: "phBd", group: "cover", label: "حدود الغلاف", kind: "color", vars: ["--ph-bd"],
      def: { dark: "color-mix(in srgb, #FFFFFF 10%, transparent)", light: "color-mix(in srgb, #111827 10%, transparent)" },
      pick: { dark: "#23507C", light: "#E0E3E8" } },
    { id: "phInk", group: "cover", label: "نص الغلاف", kind: "color", vars: ["--ph-ink"],
      def: { dark: "#D8E3EC", light: "#374151" } },
    { id: "phDim", group: "cover", label: "كلمة «كورس» على الغلاف", kind: "color", vars: ["--ph-dim"],
      def: { dark: "#A6B7C6", light: "#6B7280" } }
  ];

  const BY_ID = {};
  TOKENS.forEach(t => { BY_ID[t.id] = t; });

  /* أزواج لازم تتقرأ: نص على خلفية. لو التباين ضعيف بنحذّره. */
  /* min: 4.5 للنصوص العادية، 3.0 لنصوص الأزرار والشيبس (خط عريض على لون مليان).
     بنحذّر بس لما يكون فيه تعديل من المستر — الافتراضي متظبط أصلًا. */
  const PAIRS = [
    { ink: "text",   bg: "bg",     min: 4.5, label: "النص الأساسي على خلفية الصفحة" },
    { ink: "muted",  bg: "bg",     min: 4.5, label: "النص الثانوي على خلفية الصفحة" },
    { ink: "text",   bg: "cardBg", min: 4.5, label: "النص الأساسي على الكارت" },
    { ink: "muted",  bg: "cardBg", min: 4.5, label: "النص الثانوي على الكارت" },
    { ink: "navInk", bg: "navBg",  min: 4.5, label: "نص الشريط العلوي على خلفيته" },
    { ink: "ctaInk", bg: "cta",    min: 3.0, label: "نص الزرار الأساسي على خلفيته" },
    { ink: "btn2Ink", bg: "btn2Bg", min: 3.0, label: "نص الزرار الثانوي على خلفيته" },
    { ink: "chipInk", bg: "chipBg", min: 3.0, label: "نص الشيب على خلفيته" },
    { ink: "phInk",  bg: "phBg",   min: 4.5, label: "نص الغلاف على خلفيته" },
    { ink: "phDim",  bg: "phBg",   min: 3.0, label: "كلمة «كورس» على الغلاف" }
  ];

  /* ---------- التحقق ---------- */
  const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
  const PX = /^(0|[0-9]{1,2}(?:\.[0-9])?)px$/;

  function validValue(token, v) {
    if (v == null) return null;
    const s = String(v).trim();
    if (!s) return null;
    if (token.kind === "px") {
      if (!PX.test(s.toLowerCase())) return null;
      const n = parseFloat(s);
      return n >= 0 && n <= 40 ? n + "px" : null;
    }
    return HEX.test(s) ? normalizeHex(s) : null;
  }

  function normalizeHex(h) {
    const s = String(h).trim();
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase();
    }
    return s.toUpperCase();
  }

  /* نسخة نظيفة من أي كائن محفوظ: بس التوكنز المعروفة والقيم الصحيحة */
  function normalize(raw) {
    const out = { dark: {}, light: {} };
    if (!raw || typeof raw !== "object") return out;
    THEMES.forEach(theme => {
      const src = raw[theme];
      if (!src || typeof src !== "object") return;
      Object.keys(src).forEach(id => {
        const t = BY_ID[id];
        if (!t) return;
        const v = validValue(t, src[id]);
        if (v) out[theme][id] = v;
      });
    });
    return out;
  }

  function clone(o) {
    return { dark: Object.assign({}, o.dark), light: Object.assign({}, o.light) };
  }

  /* ---------- الحالة ---------- */
  let saved = { dark: {}, light: {} };   // اللي مطبّق على الموقع
  let draft = { dark: {}, light: {} };   // اللي في المحرّر (مش محفوظ بالضرورة)
  let loaded = false;
  const listeners = [];

  function notify(what) {
    listeners.forEach(fn => { try { fn(what); } catch (e) {} });
  }

  /* ---------- التطبيق ---------- */
  function cssText() {
    const blocks = [];
    THEMES.forEach(theme => {
      const over = saved[theme] || {};
      const ids = Object.keys(over);
      if (!ids.length) return;
      const decls = [];
      ids.forEach(id => {
        const t = BY_ID[id];
        if (!t) return;
        t.vars.forEach(v => decls.push(v + ":" + over[id]));
      });
      const sel = theme === "light" ? '[data-theme="light"]' : ':root,[data-theme="dark"]';
      blocks.push(sel + "{" + decls.join(";") + "}");
    });
    return blocks.join("\n");
  }

  function applyAll() {
    let el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement("style");
      el.id = STYLE_ID;
      document.head.appendChild(el);
    }
    const txt = cssText();
    if (el.textContent !== txt) el.textContent = txt;
  }

  /* القيمة النهائية لتوكن في ثيم: تعديل محفوظ، وإلا الافتراضي */
  function valueOf(theme, id, fromDraft) {
    const t = BY_ID[id];
    if (!t) return "";
    const src = fromDraft ? draft : saved;
    const o = (src[theme] || {})[id];
    if (o) return o;
    return t.def[theme] || "";
  }

  /* قيمة hex للقراءة والحساب (لو القيمة معادلة، بناخد اللون المكافئ) */
  function hexOf(theme, id, fromDraft) {
    const t = BY_ID[id];
    if (!t) return null;
    const src = fromDraft ? draft : saved;
    const o = (src[theme] || {})[id];
    if (o && t.kind === "color") return o;
    if (t.kind === "color") {
      if (t.follows) return hexOf(theme, t.follows, fromDraft);
      if (t.pick && t.pick[theme]) return normalizeHex(t.pick[theme]);
      if (HEX.test(t.def[theme] || "")) return normalizeHex(t.def[theme]);
    }
    return null;
  }

  /* ---------- تباين ---------- */
  function srgb(c) { c = c / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function lum(hex) {
    const h = normalizeHex(hex).slice(1);
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b);
  }
  function contrastHex(a, b) {
    if (!a || !b) return null;
    const la = lum(a), lb = lum(b);
    const hi = Math.max(la, lb), lo = Math.min(la, lb);
    return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
  }

  /* كل مشاكل التباين في ثيم معيّن (من المسودة) */
  function problems(theme) {
    const out = [];
    PAIRS.forEach(p => {
      /* الافتراضي مش بنحذّر منه — بس اللي المستر غيّره */
      const touched = Boolean((draft[theme] || {})[p.ink]) || Boolean((draft[theme] || {})[p.bg]);
      if (!touched) return;
      const a = hexOf(theme, p.ink, true), b = hexOf(theme, p.bg, true);
      const r = contrastHex(a, b);
      if (r != null && r < p.min) out.push({ id: p.ink, on: p.bg, label: p.label, ratio: r, min: p.min, ink: a, bg: b });
    });
    return out;
  }

  /* ---------- التخزين ---------- */
  function readCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      return o && o.palette ? normalize(o.palette) : null;
    } catch (e) { return null; }
  }
  function writeCache(p) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ v: 1, palette: p })); } catch (e) {}
  }

  function parsePayload(txt) {
    try {
      const o = typeof txt === "string" ? JSON.parse(txt) : txt;
      if (!o || typeof o !== "object") return null;
      if (o.palette) return normalize(o.palette);
      return normalize(o);
    } catch (e) { return null; }
  }

  function supabaseConf() {
    const C = window.SITE_CONFIG || {};
    return (C.SUPABASE_URL && C.SUPABASE_ANON_KEY) ? C : null;
  }

  /* القراءة من قاعدة البيانات (anon يقدر يقرأ site_content) */
  function fetchRemote() {
    const C = supabaseConf();
    if (!C) {
      /* وضع المعاينة: المحتوى على المتصفح */
      try {
        const m = JSON.parse(localStorage.getItem(DEMO_CONTENT_KEY) || "{}");
        return Promise.resolve(parsePayload(m[DB_KEY] || ""));
      } catch (e) { return Promise.resolve(null); }
    }
    const url = C.SUPABASE_URL + "/rest/v1/site_content?select=value&key=eq." + encodeURIComponent(DB_KEY);
    return fetch(url, {
      headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + C.SUPABASE_ANON_KEY },
      cache: "no-store"
    }).then(r => (r.ok ? r.json() : null)).then(rows => {
      if (!Array.isArray(rows) || !rows.length) return null;
      return parsePayload(rows[0].value || "");
    }).catch(() => null);   // الشبكة وقعت؟ نكمّل بالافتراضي
  }

  function refresh() {
    return fetchRemote().then(p => {
      loaded = true;
      if (p) {
        saved = p;
        draft = clone(p);
        writeCache(p);
        applyAll();
      }
      notify("load");
      return saved;
    });
  }

  /* ---------- الحفظ ---------- */
  function payload(p) {
    return JSON.stringify({ v: 1, dark: p.dark, light: p.light });
  }

  function save() {
    const p = clone(draft);
    const txt = payload(p);
    const commit = () => {
      saved = p;
      writeCache(p);
      applyAll();
      notify("save");
      return true;
    };
    if (window.DB && DB.admin && DB.admin.saveContent) {
      return DB.admin.saveContent({ [DB_KEY]: txt }).then(commit);
    }
    return Promise.reject(new Error("مش قادر أوصل لقاعدة البيانات"));
  }

  /* ---------- الـAPI ---------- */
  window.PALETTE = {
    DB_KEY, GROUPS, TOKENS, PAIRS,
    themes: THEMES,

    loaded: () => loaded,
    saved: () => clone(saved),
    draft: () => clone(draft),

    value: (theme, id) => valueOf(theme, id, false),
    draftValue: (theme, id) => valueOf(theme, id, true),
    hex: (theme, id) => hexOf(theme, id, true),
    isOverride: (theme, id) => Boolean((draft[theme] || {})[id]),

    set(theme, id, v) {
      const t = BY_ID[id];
      if (!t) return false;
      const val = validValue(t, v);
      if (!val) return false;
      draft[theme] = draft[theme] || {};
      draft[theme][id] = val;
      notify("draft");
      return true;
    },
    revert(theme, id) {
      if (draft[theme]) delete draft[theme][id];
      notify("draft");
    },
    revertAll() {
      draft = { dark: {}, light: {} };
      notify("draft");
    },
    discard() {
      draft = clone(saved);
      notify("draft");
    },
    isDirty() {
      return JSON.stringify(draft) !== JSON.stringify(saved);
    },

    problems,
    contrast: contrastHex,
    hexOf,

    save, refresh,
    exportText() { return JSON.stringify({ v: 1, dark: draft.dark, light: draft.light }, null, 2); },
    importText(txt) {
      const p = parsePayload(txt);
      if (!p) throw new Error("النص ده مش نسخة احتياطية صالحة");
      draft = p;
      notify("draft");
      return true;
    },

    onChange(fn) { if (typeof fn === "function") listeners.push(fn); },
    _applyAll: applyAll
  };

  /* ---------- الإقلاع ---------- */
  (function boot() {
    const cached = readCache();
    if (cached) { saved = cached; draft = clone(cached); }
    applyAll();

    const go = () => { refresh().catch(() => {}); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
    else go();
  })();
})();
