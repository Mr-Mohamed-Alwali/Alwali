/* =========================================================
   واجهة مشتركة: أيقونات · هيدر · فوتر · أدوات صغيرة
   ========================================================= */
(function () {
  const C = window.SITE_CONFIG;

  /* ---------- أيقونات (خط ٢٤) ---------- */
  const P = {
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    scroll: '<path d="M6 3h11a2 2 0 0 1 2 2v13a3 3 0 0 0 3 3H8a2 2 0 0 1-2-2V3Z"/><path d="M9 7h7M9 11h7M9 15h4"/>',
    pyramid: '<path d="M12 3 3 20h18L12 3Z"/><path d="M12 3v17M7.5 11.5h9"/>',
    hourglass: '<path d="M7 3h10M7 21h10"/><path d="M17 3c0 4-5 5-5 9s5 5 5 9M7 3c0 4 5 5 5 9s-5 5-5 9"/>',
    books: '<path d="M4 4h5v16H4zM9 4h5v16H9z"/><path d="m14 5 4-1 3 15-4 1z"/>',
    timeline: '<path d="M4 12h16"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="12" r="2"/><path d="M7 10V6M17 14v4"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 21c0-3.6 3-5.5 6.5-5.5s6.5 1.9 6.5 5.5"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 21c0-2.4-.7-4-2-5"/>',
    logout: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M9 12h10M15 8l4 4-4 4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4"/>',
    arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    whatsapp: '<path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3Z"/><path d="M8.8 8.4c.3-.6.6-.6.9-.6h.6c.2 0 .5 0 .7.5l.7 1.6c.1.3 0 .5-.2.7l-.5.6c-.2.2-.3.3-.1.6.5.8 1.2 1.4 2 1.8.3.2.5.1.6-.1l.5-.6c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .5-.3 1.2-.6 1.4-.4.3-1 .5-1.7.4-1.4-.3-3-1.2-4.3-2.4-1-1-1.9-2.2-2.1-3.3-.1-.7 0-1.4.4-1.8Z"/>',
    youtube: '<rect x="2.5" y="6" width="19" height="12" rx="4"/><path d="m10 9.5 5 2.5-5 2.5v-5Z"/>',
    facebook: '<path d="M14 8h2.5V5H14c-2 0-3.5 1.5-3.5 3.5V11H8v3h2.5v7h3v-7H16l.5-3h-3V8.8c0-.5.3-.8.8-.8Z"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1"/>',
    phone: '<path d="M7 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 5 5a2 2 0 0 1 2-2Z"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.8 2.8M14.9 14.9l2.8 2.8M17.7 6.3l-2.8 2.8M9.1 14.9l-2.8 2.8"/>',
    cap: '<path d="m3 9 9-4 9 4-9 4-9-4Z"/><path d="M7 11v4c0 1.5 2.2 3 5 3s5-1.5 5-3v-4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L20 8l-4-4L4 16v4Z"/><path d="m14 6 4 4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2 1-1.2 1.8v.3"/><path d="M12 17h.01"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7Z"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
    belloff: '<path d="M18 8a6 6 0 0 0-9.3-5"/><path d="M6.4 6.6A6 6 0 0 0 6 8c0 6-2 7-2 7h13"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/><path d="M3 3l18 18"/>',
    wifi: '<path d="M2.5 8.8a14 14 0 0 1 19 0"/><path d="M5.6 12.2a9.5 9.5 0 0 1 12.8 0"/><path d="M8.7 15.5a5 5 0 0 1 6.6 0"/><path d="M12 19h.01"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
  };

  function icon(name, cls) {
    const d = P[name] || P.spark;
    return `<svg class="${cls || ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  }

  /* ---------- SEO ---------- */
  function ensureTag(tag, attrs) {
    const sel = Object.keys(attrs).filter(k => k !== "content").map(k => `[${k}="${attrs[k]}"]`).join("");
    let el = document.head.querySelector(tag + sel);
    if (!el) { el = document.createElement(tag); document.head.appendChild(el); }
    Object.keys(attrs).forEach(k => el.setAttribute(k, attrs[k]));
    return el;
  }

  /* ---------- روابط مقروءة (slug) للكورسات والباقات والحصص ---------- */
  const AR_SLUG = {
    "ا":"a","أ":"a","إ":"i","آ":"a","ب":"b","ت":"t","ث":"th","ج":"j","ح":"h","خ":"kh",
    "د":"d","ذ":"dh","ر":"r","ز":"z","س":"s","ش":"sh","ص":"s","ض":"d","ط":"t","ظ":"z",
    "ع":"a","غ":"gh","ف":"f","ق":"q","ك":"k","ل":"l","م":"m","ن":"n","ه":"h","ة":"h",
    "و":"w","ؤ":"w","ي":"y","ئ":"y","ى":"a","ء":"","ﻻ":"la","لا":"la",
    "٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9"
  };
  /* اسم عربي → سلَج لاتيني مقروء: الدراسات الاجتماعية → aldrasat-alajtmaayh */
  function slugify(str) {
    return String(str || "")
      .replace(/[\u064B-\u0652\u0640]/g, "")          /* تشكيل وتطويل */
      .split("").map(ch => (AR_SLUG[ch] != null ? AR_SLUG[ch] : ch)).join("")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70) || "item";
  }
  /* مسار الصفحة الثابتة للعنصر: c/<slug> للكورس، b/<slug> للباقة، l/<slug> للحصة */
  function slugPath(kind, item) {
    if (!item) return "";
    const slug = item.slug || slugify(item.title || item.name || "");
    const dir = kind === "bundle" ? "b" : kind === "lesson" ? "l" : "c";
    return dir + "/" + slug;
  }

  function seo(pageTitle, opts) {
    opts = opts || {};
    const C = window.SITE_CONFIG;
    const brandName = C.BRAND_NAME || C.TEACHER_NAME || "";
    const teacher = C.TEACHER_NAME || "";
    const site = C.SITE_NAME || "";
    const base = String(C.SITE_URL || "").replace(/\/+$/, "");

    /* الرابط الأساسي (canonical) — بيعرف يتعامل مع مجلد GitHub Pages */
    const relPath = location.pathname.replace(/index\.html$/, "");
    let basePath = "";
    try { basePath = base ? new URL(base).pathname.replace(/\/+$/, "") : ""; } catch (e) { basePath = ""; }
    let rel = relPath;
    if (basePath && rel.indexOf(basePath) === 0) rel = rel.slice(basePath.length) || "/";
    if (opts.canonicalPath) rel = "/" + String(opts.canonicalPath).replace(/^\/+/, "");
    const canonical = base ? base + (rel === "/" ? "/" : rel) : location.origin + rel;

    const fullTitle = opts.fullTitle || (pageTitle ? `${pageTitle} | ${site}` : `${site} | دراسات اجتماعية وتاريخ`);

    /* الوصف لازم يذكر الاسمين صريح: منصة الوالي + منصة مستر محمد صبحي + المادة */
    let desc = String(opts.description || C.SITE_DESCRIPTION || "").trim();
    if (desc.indexOf("منصة الوالي") === -1 || desc.indexOf("منصة مستر محمد صبحي") === -1) {
      desc += " — منصة الوالي (منصة مستر محمد صبحي)";
    }
    if (desc.indexOf("دراسات") === -1 || desc.indexOf("تاريخ") === -1) {
      desc += " — دراسات اجتماعية وتاريخ للمرحلة الإعدادية والثانوية والابتدائي";
    }
    if (brandName && desc.indexOf(brandName) === -1) desc += ` — ${brandName}`;
    /* صورة المشاركة: صورة الكورس لو موجودة، وإلا صورة المنصة */
    const image = opts.image ? String(opts.image) : (base ? base + "/assets/img/og.png" : "assets/img/og.png");

    document.title = fullTitle;

    const meta = (attr, key, val) => ensureTag("meta", { [attr]: key, content: val });
    meta("name", "description", desc);
    meta("name", "author", `${teacher} — ${site}`);
    meta("name", "keywords", `منصة الوالي, منصة مستر محمد صبحي, ${brandName}, ${teacher}, ${C.TEACHER_TITLE}, دراسات اجتماعية, تاريخ, جغرافيا, كورسات اونلاين, ابتدائي, إعدادي, ثانوي`);
    const robotsEl = document.head.querySelector('meta[name="robots"]');
    const pageNoindex = robotsEl && /noindex/i.test(robotsEl.getAttribute("content") || "");
    meta("name", "robots", (opts.noindex || pageNoindex) ? "noindex,nofollow" : "index,follow");

    meta("property", "og:type", opts.type || "website");
    meta("property", "og:site_name", site);
    meta("property", "og:title", fullTitle);
    meta("property", "og:description", desc);
    meta("property", "og:image", image);
    meta("property", "og:image:width", "1200");
    meta("property", "og:image:height", "630");
    meta("property", "og:image:alt", site);
    meta("property", "og:locale", "ar_EG");
    meta("property", "og:url", canonical);

    meta("name", "twitter:card", "summary_large_image");
    meta("name", "twitter:title", fullTitle);
    meta("name", "twitter:description", desc);
    meta("name", "twitter:image", image);

    const link = document.createElement("link");
    link.rel = "canonical";
    link.href = canonical;
    const old = document.head.querySelector('link[rel="canonical"]');
    if (old) old.remove();
    document.head.appendChild(link);
  }

  function brand(pageTitle, opts) {
    const C = window.SITE_CONFIG;
    seo(pageTitle, opts);
    document.querySelectorAll('[data-brand="site"]').forEach(e => e.textContent = C.SITE_NAME);
    document.querySelectorAll('[data-brand="brand"]').forEach(e => e.textContent = C.BRAND_NAME || C.TEACHER_NAME);
    document.querySelectorAll('[data-brand="teacher"]').forEach(e => e.textContent = C.TEACHER_NAME);
    document.querySelectorAll('[data-brand="teacher-line"]').forEach(e => e.textContent = "مستر / " + (C.BRAND_NAME || C.TEACHER_NAME));
    document.querySelectorAll('[data-brand="tagline"]').forEach(e => e.textContent = C.SITE_TAGLINE || "");
    document.querySelectorAll('[data-brand="title"]').forEach(e => e.textContent = C.TEACHER_TITLE || "");
  }

  /* ---------- أدوات ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const param = k => new URLSearchParams(location.search).get(k);
  const num = n => Number(n || 0).toLocaleString("ar-EG");
  const dur = m => { m = Number(m) || 0; return m >= 60 ? `${Math.floor(m / 60)} س ${m % 60 ? (m % 60) + " د" : ""}`.trim() : `${m} د`; };
  const waLink = txt => `https://wa.me/${C.WHATSAPP_NUMBER}?text=${encodeURIComponent(txt || "")}`;
  /* رقم أي حد (مصري) → صيغة دولية للواتساب: 01xxxxxxxxx → 201xxxxxxxxx */
  const waNumber = raw => {
    let d = String(raw == null ? "" : raw).replace(/[^\d]/g, "");
    if (!d) return "";
    if (d.indexOf("00") === 0) d = d.slice(2);
    if (d.indexOf("20") === 0 && d.length >= 12) return d;
    if (d.charAt(0) === "0") d = "20" + d.slice(1);
    else if (d.length === 10 && d.charAt(0) === "1") d = "20" + d;
    return (d.length >= 11 && d.length <= 15) ? d : "";
  };
  /* لينك واتساب لرقم شخص معيّن — بيرجع فاضي لو الرقم مش صالح */
  const waLinkTo = (raw, txt) => { const n = waNumber(raw); return n ? `https://wa.me/${n}?text=${encodeURIComponent(txt || "")}` : ""; };

  function ytId(url) {
    if (!url) return "";
    const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : (/^[A-Za-z0-9_-]{8,}$/.test(url) ? url : "");
  }

  function toast(msg, kind) {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.className = "toast " + (kind || "");
    t.textContent = msg;
    requestAnimationFrame(() => t.classList.add("show"));
    clearTimeout(t._tm);
    t._tm = setTimeout(() => t.classList.remove("show"), 3200);
  }

  /* ---------- الوضع الليلي ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem("sobhy_theme", t);
    const b = document.querySelector("[data-theme-toggle]");
    if (b) b.innerHTML = icon(t === "dark" ? "sun" : "moon");
  }
  const currentTheme = () => document.documentElement.getAttribute("data-theme") ||
    (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");

  /* ---------- الهيدر ---------- */
  const NAV_BASE = [
    { href: "index.html", key: "nav.home", label: "الرئيسية" },
    { href: "index.html#stages", key: "nav.stages", label: "الصفوف" },
    { href: "courses.html", key: "nav.courses", label: "الكورسات" },
    { href: "bundles.html", key: "nav.bundles", label: "الباقات" },
    { href: "index.html#why", key: "nav.why", label: "ليه معانا؟" },
    { href: "index.html#faq", key: "nav.faq", label: "الأسئلة الشائعة" },
    { href: "science.html", key: "nav.science", label: "دعم الطلاب", sub: "المحتوى العلمي", subKey: "nav.science_sub" },
    { href: "about.html", key: "nav.about", label: "عن المستر" }
  ];
  /* صفحات الأدمن بتتضاف على القائمة — بالترتيب اللي هو ظابطه */
  let PAGES = [];
  function navItems() {
    const extra = PAGES.filter(pg => pg.in_nav).map(pg => ({
      href: "page.html?s=" + encodeURIComponent(pg.slug),
      key: "page." + pg.slug,
      label: pg.title,
      sub: pg.subtitle || ""
    }));
    return NAV_BASE.concat(extra);
  }

  /* قائمة اللينكات النهائية: اللي الأدمن ظابطها في «بار اللينكات» الأول،
     ولو مفيش، بترجع للقائمة الأصلية + الصفحات. */
  function navList() {
    try {
      const raw = t("nav.items");
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) {
          const out = arr.map(x => ({
            label: String((x && x.label) || "").trim(),
            href: String((x && x.href) || "#").trim(),
            sub: String((x && x.sub) || "").trim()
          })).filter(x => x.label);
          if (out.length) return out;
        }
      }
    } catch (e) { }
    return navItems().map(x => ({ label: x.label, href: x.href, sub: x.sub || "", key: x.key, subKey: x.subKey }));
  }

  /* ---------- الإشعارات: جرس + قايمة + تشغيل إشعارات المتصفح ---------- */
  const NB_KEY = "sobhy_nb_read";
  const arNum = n => String(n).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[+d]);
  function nbReadMap() { try { return JSON.parse(localStorage.getItem(NB_KEY) || "{}"); } catch (e) { return {}; } }
  function nbSaveRead(m) { try { localStorage.setItem(NB_KEY, JSON.stringify(m)); } catch (e) { } }
  function nbAgo(ts) {
    const t = new Date(ts || 0).getTime();
    if (!t) return "";
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "دلوقتي";
    if (m < 60) return "منذ " + arNum(m) + " دقيقة";
    const h = Math.round(m / 60);
    if (h < 24) return "منذ " + arNum(h) + " ساعة";
    const d = Math.round(h / 24);
    return d === 1 ? "أمس" : "منذ " + arNum(d) + " يوم";
  }
  /* الإشعارات بتتولّد من بيانات الاشتراكات نفسها — مفيش جدول زيادة */
  async function nbNotices() {
    const p = DB.me();
    if (!p) return [];
    let subs = [];
    try { subs = await DB.mySubs(); } catch (e) { return []; }
    const now = Date.now(), out = [];
    (subs || []).forEach(s => {
      const title = (s.courses && s.courses.title) || "الكورس";
      const k = s.id || s.course_id || "";
      if (s.status === "active" && s.activated_at && (now - new Date(s.activated_at).getTime()) < 60 * 864e5) {
        out.push({ k: "act:" + k, cls: "ok", ic: "check", t: "اشتراكك اتفعّل",
          s: title + " بقى مفتوح على حسابك.", at: s.activated_at,
          href: "course.html?id=" + encodeURIComponent(s.course_id || "") });
      } else if (s.status === "pending") {
        out.push({ k: "pend:" + k, cls: "blue", ic: "clock", t: "طلب الاشتراك وصل للإدارة",
          s: "هنراجع التحويل ونفعّل " + title + "، عادةً في نفس اليوم.", at: s.started_at,
          href: "subscribe.html?id=" + encodeURIComponent(s.course_id || "") });
      }
    });
    return out.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0)).slice(0, 12);
  }
  /* push.js مش محمّل في كل الصفحات — بنجيبه عند الحاجة بدل ما نحطه في كل صفحة */
  let pushLoading = null;
  function ensurePush() {
    if (window.PUSH) return Promise.resolve(window.PUSH);
    if (pushLoading) return pushLoading;
    pushLoading = new Promise(resolve => {
      const sc = document.createElement("script");
      sc.src = "assets/js/push.js";
      sc.onload = () => resolve(window.PUSH || null);
      sc.onerror = () => resolve(null);
      document.head.appendChild(sc);
      setTimeout(() => resolve(window.PUSH || null), 1800);
    });
    return pushLoading;
  }
  async function nbPushState() {
    await ensurePush();
    if (!window.PUSH || !PUSH.supported()) return "unsupported";
    try { const st = await PUSH.current(); return st.state || "off"; } catch (e) { return "off"; }
  }
  function nbStrip(state, loggedIn) {
    if (!loggedIn) {
      return `<span class="nb-pi">${icon("belloff")}</span>
        <span class="nb-ptxt"><b>إشعارات المتصفح</b>
        <span>سجّل دخولك بحسابك الأول عشان تقدر تشغّل إشعارات اشتراكك.</span></span>`;
    }
    if (state === "on") {
      return `<span class="nb-pi">${icon("wifi")}</span>
        <span class="nb-ptxt"><b>إشعارات المتصفح</b><span>مفعّلة على الجهاز ده — هيوصلك إشعار لما اشتراكك يتفعّل.</span></span>
        <button class="nb-switch" type="button" data-nb-off title="اقفل الإشعارات" aria-label="اقفل إشعارات المتصفح"></button>`;
    }
    if (state === "denied") {
      return `<span class="nb-pi warn">${icon("lock")}</span>
        <span class="nb-ptxt"><b>الإشعارات مقفولة من المتصفح</b>
        <span>افتحها من إعدادات الموقع في المتصفح: الإعدادات ← إشعارات الموقع ← سماح.</span></span>`;
    }
    if (state === "unsupported") {
      return `<span class="nb-pi">${icon("belloff")}</span>
        <span class="nb-ptxt"><b>المتصفح ده مش بيدعم الإشعارات</b><span>افتح الموقع من Chrome عشان يوصلك إشعار على موبايلك.</span></span>`;
    }
    return `<span class="nb-pi">${icon("belloff")}</span>
      <span class="nb-ptxt"><b>شغّل إشعارات المتصفح</b>
      <span>هيوصلك إشعار على موبايلك لما اشتراكك يتفعّل. مجاني، وبنسألك مرة واحدة.</span></span>
      <button class="btn btn-primary nb-on" type="button" data-nb-on>اسمح بالإشعارات</button>`;
  }
  async function nbRender() {
    const wrap = document.querySelector("[data-nb]");
    if (!wrap) return;
    const state = await nbPushState();
    const ic = wrap.querySelector("[data-nb-ic]");
    if (ic) ic.innerHTML = icon(state === "on" ? "bell" : "belloff");
    const items = await nbNotices();
    const read = nbReadMap();
    const unread = items.filter(i => !read[i.k]).length;
    const cnt = wrap.querySelector("[data-nb-count]");
    if (cnt) { cnt.textContent = arNum(unread); cnt.hidden = !unread; }
    const strip = wrap.querySelector("[data-nb-push]");
    if (strip) {
      strip.className = "nb-push" + (state === "denied" ? " warn" : "");
      strip.innerHTML = nbStrip(state, !!DB.me());
      const on = strip.querySelector("[data-nb-on]");
      if (on) on.onclick = async e => {
        e.stopPropagation(); on.disabled = true; on.textContent = "بنجهّز…";
        try { await ensurePush(); await PUSH.enable(); toast("تم ✓ هيوصلك إشعار لما اشتراكك يتفعّل", "ok"); }
        catch (err) { toast(err && err.message ? err.message : "مش قادر أشغّل الإشعارات", "err"); }
        nbRender();
      };
      const off = strip.querySelector("[data-nb-off]");
      if (off) off.onclick = async e => {
        e.stopPropagation();
        try { await ensurePush(); await PUSH.disable(); toast("قفلنا إشعارات المتصفح", "ok"); } catch (err) { }
        nbRender();
      };
    }
    const list = wrap.querySelector("[data-nb-list]");
    if (list) {
      if (!DB.me()) {
        list.innerHTML = `<div class="nb-empty">${icon("user")}<div>سجّل دخولك بحسابك عشان توصلك إشعارات اشتراكك هنا.</div>
          <a class="btn btn-primary btn-sm" href="login.html">تسجيل الدخول</a></div>`;
      } else if (!items.length) {
        list.innerHTML = `<div class="nb-empty">${icon("bell")}<div>مفيش إشعارات لسه.<br>أول ما اشتراكك يتفعّل هتلاقي الخبر هنا.</div></div>`;
      } else {
        list.innerHTML = items.map(i => `<a class="nb-item${read[i.k] ? "" : " is-new"}" href="${esc(i.href)}" data-nb-k="${esc(i.k)}">
          <span class="nb-item-ic ${i.cls}">${icon(i.ic)}</span>
          <span class="nb-body"><b>${esc(i.t)}</b><span>${esc(i.s)}</span><em>${esc(nbAgo(i.at))}</em></span>
          ${read[i.k] ? "" : '<span class="nb-new"></span>'}</a>`).join("");
        list.querySelectorAll("[data-nb-k]").forEach(a => a.onclick = () => {
          const m = nbReadMap(); m[a.dataset.nbK] = 1; nbSaveRead(m);
        });
      }
    }
    const all = wrap.querySelector("[data-nb-readall]");
    if (all) all.onclick = e => {
      e.stopPropagation();
      const m = nbReadMap(); items.forEach(i => { m[i.k] = 1; }); nbSaveRead(m);
      nbRender(); toast("اتعلّموا مقروءين", "ok");
    };
  }
  function wireBell() {
    const wrap = document.querySelector("[data-nb]");
    if (!wrap) return;
    const btn = wrap.querySelector("[data-nb-btn]");
    const panel = wrap.querySelector("[data-nb-panel]");
    btn.onclick = e => {
      e.stopPropagation();
      const open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) nbRender();
    };
    panel.onclick = e => e.stopPropagation();
    document.addEventListener("click", () => {
      if (!panel.hidden) { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !panel.hidden) { panel.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    });
    nbRender();
  }

  function header() {
    const host = document.getElementById("site-header");
    if (!host) return;
    const p = DB.me();
    const here = location.pathname.split("/").pop() || "index.html";
    const NAV = navList();
    const linkHTML = n => n.sub
      ? `<a href="${n.href}" class="nav-two${n.href === here ? " is-active" : ""}"><span data-edit="${n.key || ""}">${n.label}</span><span class="nav-sub" data-edit="${n.subKey || ""}">${n.sub}</span></a>`
      : `<a href="${n.href}" class="${n.href === here ? "is-active" : ""}" data-edit="${n.key || ""}">${n.label}</a>`;
    const links = NAV.map(linkHTML).join("");

    const actions = p
      ? `<a class="btn btn-ghost btn-sm" href="dashboard.html">${icon("user")} صفحتي</a>
         ${p.role === "admin" ? `<a class="btn btn-brand btn-sm" href="admin.html">${icon("cap")} ${esc(t("admin.title") || "إدارة المنصة")}</a>` : ""}
         <button class="icon-btn" data-logout title="خروج">${icon("logout")}</button>`
      : `<a class="btn btn-brand btn-sm" href="login.html#register">حساب جديد</a>
         <a class="btn btn-outline-brand btn-sm" href="login.html">تسجيل الدخول</a>`;

    host.innerHTML = `
      ${DB.live ? "" : `<div class="demo-bar">وضع المعاينة: بيانات وهمية على متصفحك — مش مربوطة بـ Supabase لسه.</div>`}
      <header class="site-header">
        <div class="wrap nav">
          <a class="brand" href="index.html">
            <span class="brand-mark">${icon("compass")}</span>
            <span class="brand-text">
              <span class="brand-name">${esc(C.BRAND_NAME || C.SITE_NAME)}</span>
              <span class="brand-sub">${esc(C.SITE_TAGLINE || C.TEACHER_TITLE)}</span>
            </span>
          </a>
          <nav class="nav-links">${links}</nav>
          <div class="nav-actions">
            <button class="icon-btn" data-theme-toggle title="الوضع الليلي/النهاري"></button>
            <div class="nb-wrap" data-nb>
              <button class="icon-btn nb-btn" type="button" data-nb-btn title="الإشعارات" aria-label="الإشعارات" aria-expanded="false">
                <span class="nb-ic" data-nb-ic></span>
                <span class="nb-count" data-nb-count hidden></span>
              </button>
              <div class="nb-panel" data-nb-panel hidden>
                <div class="nb-head"><b>الإشعارات</b><button class="nb-mark" type="button" data-nb-readall>تعليم الكل كمقروء</button></div>
                <div class="nb-push" data-nb-push></div>
                <div class="nb-list" data-nb-list></div>
                <a class="nb-all" href="dashboard.html">كل الإشعارات في صفحتي</a>
              </div>
            </div>
            ${actions}
            <button class="icon-btn menu-btn" data-menu-open title="القائمة">${icon("menu")}</button>
          </div>
        </div>
      </header>
      <div class="mobile-menu" data-menu>
        <div class="mobile-menu-top">
          <span class="brand-name script">${esc(C.BRAND_NAME || C.SITE_NAME)}</span>
          <button class="icon-btn" data-menu-close>${icon("close")}</button>
        </div>
        <nav>${NAV.map(linkHTML).join("")}
          ${p ? `<a href="dashboard.html">صفحتي</a>${p.role === "admin" ? `<a href="admin.html">${esc(t("admin.title") || "إدارة المنصة")}</a>` : ""}` : ""}
        </nav>
        ${p ? `<button class="btn btn-ghost btn-block" data-logout>خروج</button>`
            : `<a class="btn btn-brand" href="login.html#register">حساب جديد</a><a class="btn btn-ghost" href="login.html">تسجيل الدخول</a>`}
      </div>`;

    /* ألوان البار واللوجو من إدارة المنصة */
    try {
      const barC = t("nav.bar_color"), inkC = t("nav.text_color"), navLogo = t("nav.logo");
      const hdrEl = host.querySelector(".site-header");
      if (hdrEl) {
        if (barC) hdrEl.style.setProperty("--nav-bg", barC);
        if (inkC) {
          hdrEl.style.setProperty("--nav-ink", inkC);
          host.querySelectorAll(".nav-links a, .nav-two").forEach(a => { a.style.color = inkC; });
        }
        if (navLogo) {
          const mark = hdrEl.querySelector(".brand .brand-mark");
          if (mark) { mark.classList.add("has-logo"); mark.innerHTML = `<img src="${esc(navLogo)}" alt="">`; }
        }
      }
    } catch (e) { }

    applyTheme(currentTheme());
    document.querySelectorAll("[data-theme-toggle]").forEach(b => b.onclick = () =>
      applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"));
    wireBell();
    document.querySelectorAll("[data-logout]").forEach(b => b.onclick = async () => {
      await DB.signOut(); location.href = "index.html";
    });
    const menu = host.querySelector("[data-menu]");
    host.querySelector("[data-menu-open]").onclick = () => menu.classList.add("is-open");
    host.querySelector("[data-menu-close]").onclick = () => menu.classList.remove("is-open");

    const hdr = host.querySelector(".site-header");
    addEventListener("scroll", () => hdr.classList.toggle("is-stuck", scrollY > 8), { passive: true });
  }

  /* ---------- الفوتر ---------- */
  /* الاسم في آخر الفوتر: لينك أزرق بيفتح فيسبوك صاحب المنصة في تاب جديد.
     اللينك بيتظبط من مكان واحد بس: مفتاح المحتوى footer.author_url
     (إدارة المنصة → محتوى الموقع)، وأصله في assets/js/content.js.
     نص السطر زي ما هو (footer.made) — بنستبدل الاسم اللي جواه باللينك بس. */
  function madeLine() {
    const raw = t("footer.made") || "";
    const name = t("footer.author_name") || "";
    const url = (t("footer.author_url") || "").trim();
    if (!name) return esc(raw);
    const inner = url
      ? `<a class="author-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`
      : `<span class="author-name" data-todo="footer.author_url">${esc(name)}</span>`;
    const i = raw.indexOf(name);
    if (i > -1) return esc(raw.slice(0, i)) + inner + esc(raw.slice(i + name.length));
    return (raw ? esc(raw) + " " : "") + inner;
  }

  function footer() {
    const host = document.getElementById("site-footer");
    if (!host) return;
    host.innerHTML = `
      <footer class="site-footer">
        <div class="wrap">
          <div class="footer-grid">
            <div>
              <div class="brand" style="margin:0 0 12px">
                <span class="brand-mark">${icon("compass")}</span>
                <span class="brand-text">
                  <span class="brand-name">${esc(C.BRAND_NAME || C.SITE_NAME)}</span>
                  <span class="brand-sub">${esc(C.SITE_TAGLINE || C.TEACHER_TITLE)}</span>
                </span>
              </div>
              <p class="muted" style="font-size:.88rem; max-width:34ch" data-edit="footer.about">منصة شرح للدراسات الاجتماعية والتاريخ لطلاب الابتدائي والإعدادي والثانوي — فيديوهات، ملازم، وامتحانات على كل درس.</p>
              <div class="socials">
                <a href="https://www.facebook.com/mr.mohamed.sobhy.535987" target="_blank" rel="noopener" title="فيسبوك">${icon("facebook")}</a>
                <a href="https://www.instagram.com/mohamed.gomaa.99" target="_blank" rel="noopener" title="انستجرام">${icon("instagram")}</a>
              </div>
            </div>
            <div>
              <h4 data-edit="footer.pages">الصفحات</h4>
              <a href="index.html">الرئيسية</a>
              <a href="courses.html?stage=primary">ابتدائي</a>
              <a href="courses.html?stage=prep">إعدادي</a>
              <a href="courses.html?stage=secondary">ثانوي</a>
              <a href="dashboard.html">لوحة الطالب</a>
            </div>
            <div>
              <h4 data-edit="footer.subs">الاشتراك</h4>
              <a href="index.html#faq">الأسئلة الشائعة</a>
              <a href="courses.html">الكورسات</a>
              <a href="login.html">تسجيل الدخول</a>
            </div>
          </div>
          <div class="copyright">
            <span>© ${new Date().getFullYear()} ${esc(C.BRAND_NAME || C.SITE_NAME)} — <span data-edit="footer.rights">${esc(t("footer.rights") || "كل الحقوق محفوظة.")}</span></span>
            <span data-edit="footer.made" data-edit-skip>${madeLine()}</span>
          </div>
        </div>
      </footer>`;
  }

  /* ---------- غلاف الكورس ---------- */
  function cover(c) {
    /* الغلاف: صورة الكورس بس. لو مفيش صورة: لون صافي واحد + الشعار — من غير أي نص */
    if (c.cover_url) return `<img src="${esc(c.cover_url)}" alt="" loading="lazy">`;
    const logo = contentMap["image.logo"];
    const seed = String(c.id || c.title || "").split("").reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const v = seed % 4;
    const mark = logo
      ? `<img class="cover-logo" src="${esc(logo)}" alt="" loading="lazy">`
      : `<span class="cover-mark">${icon(c.stage === "secondary" ? "pyramid" : c.stage === "prep" ? "map" : "cap")}</span>`;
    return `<span class="cover-art" data-v="${v}">${mark}</span>`;
  }

  /* ---------- كارت الكورس (مكوّن واحد مشترك لكل الكورسات) ---------- */
  /* كارت الكورس — بيتبني من الكارت الموحّد (assets/js/card.js) */
  function courseCard(c) {
    if (!window.ProductCard) return "";
    const upd = c.updated_at || c.created_at;
    const href = "course.html?id=" + esc(c.id);
    return ProductCard.render({
      href: href,
      cover: c.cover_url || "",
      coverKind: "كورس",
      coverIcon: "books",
      title: c.title,
      chip: Number(c.price) > 0
        ? { text: (DB.money ? DB.money(c.price) : c.price) + " جنيه", cls: "is-price" }
        : { text: "مجاني", icon: "check" },
      meta: [
        { icon: "books", text: num(c.lesson_count || 0) + " درس" },
        upd ? { icon: "clock", text: dateShort(upd) } : null
      ],
      desc: c.description || "",
      cta: { label: "افتح الكورس", href: href }
    });
  }

  function dateShort(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" });
  }

  /* ---------- حركة الظهور ---------- */
  function reveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach(i => i.classList.add("in")); return;
    }
    /* أي عنصر ظاهر في الشاشة دلوقتي يبان على طول */
    const showNow = (factor) => items.forEach(i => {
      const r = i.getBoundingClientRect();
      if (r.top < innerHeight * factor && r.bottom > 0) i.classList.add("in");
    });
    requestAnimationFrame(() => showNow(1.6));
    setTimeout(() => showNow(1.6), 300);
    setTimeout(() => showNow(4), 1200);

    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "-40px 0px -60px" });
    items.forEach((i, idx) => { i.style.transitionDelay = Math.min(idx % 4, 3) * 70 + "ms"; io.observe(i); });
  }

  /* ---------- محتوى الموقع ---------- */
  const SC = window.SITE_CONTENT || { groups: [], defaults: {} };
  let contentMap = {};

  const SETTINGS_MAP = {
    "site.name": "SITE_NAME",
    "site.brand_name": "BRAND_NAME",
    "site.teacher_name": "TEACHER_NAME",
    "site.teacher_title": "TEACHER_TITLE",
    "site.tagline": "SITE_TAGLINE",
    "site.description": "SITE_DESCRIPTION",
    "contact.whatsapp": "WHATSAPP_NUMBER",
    "contact.vodafone_cash": "VODAFONE_CASH"
  };

  function applyContent(root) {
    const scope = root || document;
    scope.querySelectorAll("[data-edit]").forEach(el => {
      if (el.hasAttribute("data-edit-skip")) return;
      const k = el.getAttribute("data-edit");
      const v = (contentMap[k] != null && contentMap[k] !== "") ? contentMap[k] : SC.defaults[k];
      if (v != null) el.textContent = v;
    });
    scope.querySelectorAll("[data-edit-src]").forEach(el => {
      const k = el.getAttribute("data-edit-src");
      const v = contentMap[k];
      const fb = el.getAttribute("data-src-default");
      if (v) el.setAttribute("src", v);
      else if (fb) el.setAttribute("src", fb);
    });
    const photo = contentMap["image.teacher"];
    const photoEl = document.querySelector('[data-edit-src="image.teacher"]');
    const crestEl = document.querySelector(".hero-arch .crest");
    if (photoEl) {
      photoEl.classList.toggle("hide", !photo);
      if (crestEl) crestEl.classList.toggle("hide", !!photo);
      const arch = document.querySelector(".hero-arch");
      if (arch) {
        arch.classList.toggle("has-photo", !!photo);
        const flag = String(contentMap["image.teacher_hide_caption"] || "").trim().toLowerCase();
        arch.classList.toggle("hide-caption", !!photo && (flag === "1" || flag === "true" || flag === "on"));
      }
    }
    const logo = contentMap["image.logo"];
    const fav = document.querySelector('link[rel="icon"]');
    if (logo && fav) fav.setAttribute("href", logo);
    // الشعار في الهيدر والفوتر: بدل أيقونة البوصلة، ومن غير تكرار مع اسم البراند
    document.querySelectorAll(".brand .brand-mark").forEach(mark => {
      const brand = mark.closest(".brand");
      if (logo) {
        mark.classList.add("has-logo");
        mark.innerHTML = `<img src="${esc(logo)}" alt="${esc(C.BRAND_NAME || C.SITE_NAME)}">`;
        if (brand) brand.classList.add("has-logo");
      } else {
        mark.classList.remove("has-logo");
        mark.innerHTML = icon("compass");
        if (brand) brand.classList.remove("has-logo");
      }
    });
    // شعار قائمة الموبايل
    const menuTop = document.querySelector(".mobile-menu-top");
    if (menuTop) {
      const prev = menuTop.querySelector(".menu-logo");
      if (prev) prev.remove();
      menuTop.classList.toggle("has-logo", !!logo);
      if (logo) {
        const img = document.createElement("img");
        img.className = "menu-logo";
        img.src = logo;
        img.alt = "";
        menuTop.insertBefore(img, menuTop.firstChild);
      }
    }
    const heroBg = contentMap["image.hero"];
    const hero = document.querySelector(".hero");
    if (hero) {
      if (heroBg) hero.style.setProperty("--hero-img", `url("${heroBg}")`);
      else hero.style.removeProperty("--hero-img");
    }
  }

  function t(key, vars) {
    let v = (contentMap[key] != null && contentMap[key] !== "") ? contentMap[key] : (SC.defaults[key] || "");
    if (vars) Object.keys(vars).forEach(x => { v = String(v).split("{" + x + "}").join(vars[x]); });
    return v;
  }

  async function loadContent() {
    try { contentMap = (await DB.content()) || {}; } catch (e) { contentMap = {}; }
    Object.keys(SETTINGS_MAP).forEach(k => {
      const v = contentMap[k];
      if (v) C[SETTINGS_MAP[k]] = v;
    });
  }

  /* ---------- إقلاع ---------- */
  const GRADES = (window.SITE_CONFIG && window.SITE_CONFIG.GRADES) || [];
  const gradeName = k => {
    const g = GRADES.find(x => x.k === k);
    if (g) return g.n;
    return ({ primary: "ابتدائي", prep: "إعدادي", secondary: "ثانوي" })[k] || k || "";
  };


  /* ترتيب عربي: 1 → الأولى … */
  function ordinal(n) {
    n = Number(n) || 0;
    var w = ["", "الأولى","التانية","التالتة","الرابعة","الخامسة","السادسة","السابعة","الثامنة","التاسعة","العاشرة",
             "الحادية عشرة","التانية عشرة","التالتة عشرة","الرابعة عشرة","الخامسة عشرة","السادسة عشرة","السابعة عشرة","الثامنة عشرة","التاسعة عشرة","العشرين"];
    return w[n] || ("رقم " + n);
  }

  window.UI = { icon, esc, param, dur, num, waLink, waNumber, waLinkTo, ytId, toast, reveal, applyTheme, brand, gradeName, navList,
    content: () => contentMap,
                t, applyContent, cover, courseCard, dateShort, ordinal, seo, slugify, slugPath, content: () => contentMap };

  window.UI.boot = async function (opts) {
    opts = opts || {};
    await DB.loadProfile();
    /* معاينة الأدمن كطالب: dashboard.html?preview=<id> — قراءة بس */
    try {
      var pvId = new URLSearchParams(location.search).get("preview");
      if (pvId && DB.isAdmin && DB.isAdmin() && DB.setViewAs) {
        var pvP = await DB.setViewAs(pvId);
        if (pvP) window.__PREVIEW = { id: pvP.id, name: pvP.full_name || "" };
      }
    } catch (e) { }
    await loadContent();
    try { PAGES = (DB.pages ? await DB.pages() : []) || []; } catch (e) { PAGES = []; }
    brand(document.body.dataset.title || "");
    header(); footer(); reveal();
    applyContent();
    if (opts.guard === "auth" && !DB.me()) { location.href = "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search); return null; }
    if (opts.guard === "admin" && !DB.isAdmin()) { location.href = DB.me() ? "dashboard.html" : "login.html"; return null; }
    return DB.me();
  };
})();

/* =========================================================
   إضافات المنصة — كل حاجة من الملف ده
   بحث · استعادة كلمة السر · كمل من حيث وقفت · ٣ كروت ·
   إشعارات · دعوة صاحب · نقاط الدرس · ملء الشاشة · ورق الرسم
   ========================================================= */
(function () {
  "use strict";
  var DB = window.DB;
  if (!DB) return;
  var C = window.SITE_CONFIG || {};
  var UI = window.UI || {};
  var esc = UI.esc || function (s) { return String(s == null ? "" : s); };
  var icon = UI.icon || function () { return ""; };
  var num = UI.num || function (n) { return String(n == null ? "" : n); };
  var toast = UI.toast || function () { };

  var LIVE = !!DB.live;
  var BASE = String(C.SUPABASE_URL || "").replace(/\/+$/, "");
  var KEY = C.SUPABASE_ANON_KEY || "";
  var REF = (function () { try { return new URL(BASE).host.split(".")[0]; } catch (e) { return ""; } })();
  var PAGE = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  /* ---------------- اتصال البيانات (من غير ما نلمس db.js) ---------------- */
  function token() {
    try {
      var raw = localStorage.getItem("sb-" + REF + "-auth-token");
      if (!raw) {
        /* احتياط: أي مفتاح جلسة لسوبابيز على نفس المتصفح */
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i) || "";
          if (/^sb-.*-auth-token$/.test(k)) { raw = localStorage.getItem(k); if (raw) break; }
        }
      }
      if (!raw) return "";
      var o = JSON.parse(raw);
      return (o && o.access_token) || "";
    } catch (e) { return ""; }
  }
  async function rest(path, opts) {
    opts = opts || {};
    /* في وضع المعاينة مفيش أي كتابة في الداتابيز */
    if (window.__PREVIEW && opts.method && String(opts.method).toUpperCase() !== "GET") {
      throw new Error("وضع المعاينة للقراءة بس");
    }
    var h = { apikey: KEY, "Content-Type": "application/json" };
    var t = token();
    h.Authorization = "Bearer " + (t || KEY);
    if (opts.prefer) h.Prefer = opts.prefer;
    var r = await fetch(BASE + "/rest/v1/" + path, {
      method: opts.method || "GET", headers: h,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    var text = await r.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
    if (!r.ok) throw new Error((data && (data.message || data.hint || data.error_description)) || ("HTTP " + r.status));
    return data;
  }
  async function rpc(name, args) { return rest("rpc/" + name, { method: "POST", body: args || {} }); }

  /* وضع المعاينة: تخزين محلي بسيط بنفس الشكل */
  var DKEY = "alawi_extra_v1";
  function dget() { try { return JSON.parse(localStorage.getItem(DKEY) || "{}"); } catch (e) { return {}; } }
  function dset(o) { try { localStorage.setItem(DKEY, JSON.stringify(o)); } catch (e) { } }
  function dtab(name, seed) {
    var d = dget();
    if (!d[name]) { d[name] = seed || []; dset(d); }
    return d[name];
  }
  function dsave(name, rows) { var d = dget(); d[name] = rows; dset(d); }

  /* ---------------- أدوات ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }
  function wait(sel, cb, tries) {
    tries = tries == null ? 40 : tries;
    var n = $(sel);
    if (n) return cb(n);
    if (tries <= 0) return;
    setTimeout(function () { wait(sel, cb, tries - 1); }, 120);
  }
  /* عربي للمقارنة: شيل التشكيل ووحّد الحروف */
  function norm(s) {
    return String(s == null ? "" : s)
      .replace(/[\u064B-\u0652\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ة/g, "ه")
      .toLowerCase().trim();
  }
  function dstr(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("ar-EG", { day: "numeric", month: "long" });
  }
  function copyText(txt, msg) {
    var done = function () { toast(msg || "اتنسخ ✓", "ok"); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done, function () { fallback(); });
      } else fallback();
    } catch (e) { fallback(); }
    function fallback() {
      var t = document.createElement("textarea");
      t.value = txt; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); done(); } catch (e) { toast("انسخ اللينك يدوي", "err"); }
      t.remove();
    }
  }
  function origin() { return location.origin + location.pathname.replace(/[^/]*$/, ""); }
  function absUrl(u) {
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    return origin() + String(u).replace(/^\.?\//, "");
  }

  /* ---------------- شكل: ورق رسم + شاشة تحميل + حركات ---------------- */
  var CSS = [
    /* ورق الرسم: مربعات في قسم ونقط في اللي بعده، ثابتة تحت المحتوى */
    "body{--x-line:rgba(0,128,255,.055);--x-dot:rgba(0,128,255,.10)}",
    "[data-theme='light'] body{--x-line:rgba(0,128,255,.07);--x-dot:rgba(0,128,255,.12)}",
    "section.section,section.strip,section.hero{position:relative;isolation:isolate}",
    "section.section>.wrap,section.strip>.wrap,section.hero>.wrap,section.hero>.hero-inner{position:relative;z-index:1}",
    "section.section::before,section.strip::before{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;",
    "background-image:linear-gradient(var(--x-line) 1px,transparent 1px),linear-gradient(90deg,var(--x-line) 1px,transparent 1px);",
    "background-size:26px 26px;background-attachment:fixed;opacity:.9}",
    "section.section:nth-of-type(even)::before,section.strip:nth-of-type(even)::before{",
    "background-image:radial-gradient(var(--x-dot) 1.2px,transparent 1.2px);background-size:22px 22px;background-attachment:fixed}",
    /* شاشة التحميل */
    "#x-load{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;",
    "background:var(--bg,#080C14);transition:opacity .45s ease,visibility .45s}",
    "[data-theme='light'] #x-load{background:#fff}",
    "#x-load.is-off{opacity:0;visibility:hidden}",
    "#x-load .x-spin{width:46px;height:46px;border-radius:50%;border:3px solid rgba(0,128,255,.22);border-top-color:#0080ff;animation:x-spin .8s linear infinite}",
    "@keyframes x-spin{to{transform:rotate(360deg)}}",
    "#x-load .x-lt{font-weight:800;font-size:1.05rem;letter-spacing:.2px}",
    /* بحث */
    ".x-search-btn{position:relative}",
    "#x-sbox{position:fixed;inset:0;z-index:9000;background:rgba(4,8,16,.62);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:9vh 14px 14px}",
    "[data-theme='light'] #x-sbox{background:rgba(240,244,250,.72)}",
    "#x-sbox.hide{display:none}",
    "#x-sbox .x-sin{width:100%;max-width:640px;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:18px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.35)}",
    "#x-sbox .x-shead{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line,#243044)}",
    "#x-sbox input{flex:1;background:none;border:0;outline:0;color:inherit;font:inherit;font-size:1rem;min-width:0}",
    "#x-sbox .x-sres{max-height:58vh;overflow:auto;padding:6px}",
    "#x-sbox .x-sr{display:flex;gap:10px;align-items:flex-start;padding:11px 12px;border-radius:12px;color:inherit;text-decoration:none}",
    "#x-sbox .x-sr:hover{background:rgba(0,128,255,.09)}",
    "#x-sbox .x-sr i{flex:0 0 auto;width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:rgba(0,128,255,.14);color:var(--brand,#3b9bff)}",
    "#x-sbox .x-sr i svg{width:17px;height:17px}",
    "#x-sbox .x-sr b{display:block;font-size:.92rem;font-weight:700}",
    "#x-sbox .x-sr small{display:block;opacity:.62;font-size:.76rem;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:46ch}",
    "#x-sbox .x-sk{font-size:.68rem;opacity:.6;margin-inline-start:auto;flex:0 0 auto}",
    "#x-sbox .x-sempty{padding:26px 16px;text-align:center;opacity:.7;font-size:.88rem}",
    /* كروت صفحتي */
    ".x-3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 22px}",
    "@media(max-width:820px){.x-3{grid-template-columns:1fr}}",
    ".x-c{background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:16px;padding:15px;display:flex;flex-direction:column;gap:8px;text-decoration:none;color:inherit}",
    ".x-c .x-ci{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:rgba(0,128,255,.14);color:var(--brand,#3b9bff)}",
    ".x-c .x-ci svg{width:20px;height:20px}",
    ".x-c b{font-size:.95rem}",
    ".x-c small{opacity:.66;font-size:.8rem;line-height:1.6}",
    ".x-c .x-go{margin-top:auto;font-size:.8rem;font-weight:700;color:var(--brand,#3b9bff)}",
    ".x-notice{display:flex;gap:12px;align-items:flex-start;background:rgba(0,128,255,.09);border:1px solid rgba(0,128,255,.28);border-radius:14px;padding:13px 15px;margin-bottom:12px}",
    ".x-notice.ok{background:rgba(24,180,110,.1);border-color:rgba(24,180,110,.3)}",
    ".x-notice .x-ni{flex:0 0 auto;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:rgba(0,128,255,.16)}",
    ".x-notice .x-ni svg{width:18px;height:18px}",
    ".x-notice b{display:block;font-size:.92rem;margin-bottom:3px}",
    ".x-notice p{margin:0;font-size:.84rem;opacity:.8;line-height:1.7}",
    ".x-notice .x-x{margin-inline-start:auto;background:none;border:0;color:inherit;opacity:.5;cursor:pointer;font-size:1.1rem;line-height:1}",
    ".x-chip{display:inline-flex;align-items:center;gap:5px;font-size:.74rem;font-weight:700;padding:3px 9px;border-radius:999px;background:rgba(24,180,110,.14);color:#22c07d;border:1px solid rgba(24,180,110,.3);margin-inline-start:8px;vertical-align:middle}",
    ".x-chip.wait{background:rgba(255,176,32,.13);color:#e0a33a;border-color:rgba(255,176,32,.32)}",
    ".x-chip svg{width:12px;height:12px}",
    /* نقاط الدرس */
    ".x-notes{background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:16px;padding:16px 18px;margin:16px 0}",
    ".x-notes h3{font-size:1rem;margin:0 0 10px;display:flex;align-items:center;gap:8px}",
    ".x-notes ul{margin:0;padding-inline-start:20px}",
    ".x-notes li{font-size:.9rem;line-height:1.95;margin-bottom:2px}",
    /* ملء الشاشة */
    ".x-fs{position:absolute;inset-inline-end:10px;top:10px;z-index:5;display:inline-flex;align-items:center;gap:6px;",
    "background:rgba(8,12,20,.72);color:#fff;border:1px solid rgba(255,255,255,.22);border-radius:10px;padding:7px 11px;font:inherit;font-size:.78rem;cursor:pointer}",
    ".x-fs svg{width:15px;height:15px}",
    "#player{position:relative}",
    /* حركة الإجابة */
    "@keyframes x-shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(4px)}}",
    "@keyframes x-pop{0%{transform:scale(.96)}60%{transform:scale(1.03)}100%{transform:scale(1)}}",
    ".rv-item.is-bad{animation:x-shake .45s ease 1}",
    ".rv-item.is-ok .rv-state{color:#22c07d}",
    ".x-explain{margin-top:10px;padding:11px 13px;border-radius:12px;background:rgba(0,128,255,.08);border:1px solid rgba(0,128,255,.22);font-size:.86rem;line-height:1.85}",
    ".x-explain b{color:var(--brand,#3b9bff)}",
    ".exam-opt.is-on{animation:x-pop .22s ease 1}",
    ".exam-opt.is-on .eo-i{background:#22c07d;color:#04120b;border-color:#22c07d}",
    /* كارت الدعوة */
    ".x-ref{display:flex;gap:12px;flex-wrap:wrap;align-items:center}",
    ".x-ref .x-code{font-family:ui-monospace,monospace;font-size:1.05rem;font-weight:800;letter-spacing:2px;background:rgba(0,128,255,.12);border:1px dashed rgba(0,128,255,.4);border-radius:10px;padding:7px 13px}",
    /* استعادة كلمة السر */
    "#x-pw{position:fixed;inset:0;z-index:9500;background:rgba(4,8,16,.66);display:flex;align-items:center;justify-content:center;padding:18px}",
    "#x-pw.hide{display:none}",
    "#x-pw .x-pwbox{width:100%;max-width:420px;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:18px;padding:20px}",
    "#x-pw h3{margin:0 0 6px;font-size:1.05rem}",
    "#x-pw p{margin:0 0 14px;font-size:.85rem;opacity:.72;line-height:1.75}",
    ".x-forgot{display:inline-block;margin-top:8px;font-size:.82rem;font-weight:700;color:var(--brand,#3b9bff);cursor:pointer;background:none;border:0;padding:0;font-family:inherit}",
    /* لوحة أدوات المنصة */
    ".x-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 16px}",
    ".x-tabs button{border:1px solid var(--line,#243044);background:transparent;color:inherit;font:inherit;font-size:.82rem;font-weight:700;padding:7px 12px;border-radius:999px;cursor:pointer}",
    ".x-tabs button.is-on{background:rgba(0,128,255,.16);border-color:rgba(0,128,255,.45);color:var(--brand,#3b9bff)}",
    ".x-note{display:flex;gap:10px;align-items:flex-start;background:rgba(0,128,255,.07);border:1px solid rgba(0,128,255,.2);border-radius:12px;padding:11px 13px;font-size:.83rem;line-height:1.75;margin-bottom:14px}",
    ".x-note.ok{background:rgba(24,180,110,.1);border-color:rgba(24,180,110,.3)}",
    ".x-note svg{width:17px;height:17px;flex:0 0 auto;margin-top:2px}",
    ".x-form{background:rgba(127,127,127,.05);border:1px solid var(--line,#243044);border-radius:14px;padding:13px}",
    ".x-form .field{margin-bottom:10px}",
    /* صفحات المحتوى: نقاط وقوايم واضحة */
    ".page-body ul,.page-body ol{padding-inline-start:22px; margin:10px 0}",
    ".page-body ul{list-style:disc}",
    ".page-body ol{list-style:decimal}",
    ".page-body li{margin-bottom:6px; line-height:1.9}",
    ".page-body h2{margin-top:22px}",
    ".page-body h3{margin-top:18px}",
    /* ===== تطبيق الطالب ===== */
    "body.x-app{padding-bottom:150px}",
    "body.x-app #site-header{display:none}",
    "body.x-app main.section{padding-top:0}","body.x-app .wrap{max-width:820px}",
    ".x-ah{position:sticky;top:0;z-index:60;display:flex;align-items:center;gap:10px;padding:12px 14px;margin:0 -14px 14px;",
    "background:linear-gradient(135deg,#0E335D,#0A6BD8);color:#fff;border-radius:0 0 22px 22px}",
    ".x-av{width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,.2);display:grid;place-items:center;font-weight:800;font-size:1.05rem}",
    ".x-who{flex:1;min-width:0}.x-who b{display:block;font-size:.98rem}.x-who span{font-size:.76rem;opacity:.9}",
    ".x-hb{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.18);border:0;color:#fff;display:grid;place-items:center;cursor:pointer;position:relative;flex:0 0 auto}",
    ".x-hb svg{width:19px;height:19px}",
    ".x-hb .x-dot{position:absolute;top:7px;inset-inline-end:8px;width:7px;height:7px;border-radius:50%;background:#ff5252;border:1px solid #fff}",
    ".x-npanel{background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:14px;padding:10px;margin:-6px 0 14px}",
    ".x-np-item{padding:9px 4px;border-bottom:1px dashed var(--line,#243044)}",
    ".x-np-item:last-child{border:0}.x-np-item b{font-size:.88rem;display:block}",
    ".x-np-item p{margin:3px 0 0;font-size:.8rem;opacity:.75;line-height:1.7}",
    ".x-np-item em{font-size:.7rem;opacity:.55;font-style:normal}",
    ".x-np-empty{padding:14px;text-align:center;font-size:.84rem;opacity:.7}",
    ".x-cont{display:block;background:linear-gradient(135deg,#0E335D,#0A6BD8);color:#fff;border-radius:18px;padding:16px;text-decoration:none;",
    "box-shadow:0 8px 20px rgba(14,51,93,.25);margin-bottom:14px}",
    ".x-cont small{opacity:.85;font-size:.74rem}.x-cont h2{margin:6px 0 4px;font-size:1.02rem}",
    ".x-cont p{margin:0 0 10px;font-size:.79rem;opacity:.92}",
    ".x-bar{height:6px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden;margin-bottom:12px}",
    ".x-bar i{display:block;height:100%;background:#4ADE80;border-radius:99px}",
    ".x-cbtn{display:inline-block;background:#4ADE80;color:#06301A;font-weight:800;font-size:.82rem;padding:8px 15px;border-radius:12px}",
    ".x-sec{font-size:.9rem;margin:18px 2px 10px}",
    ".x-strip{display:flex;gap:8px;margin:0 0 14px;flex-wrap:wrap}",
    "/* شريط ترتيبك/آخر امتحان: سطر واحد مضغوط بدل كارت كبير فاضي */",
    ".x-strip .x-mini{flex:1 1 240px;display:flex;align-items:center;gap:8px;padding:9px 13px;border-radius:12px}",
    ".x-strip .x-mini small{margin:0;font-size:.78rem}",
    ".x-strip .x-mini b{font-size:.88rem}",
    ".x-mini{flex:1 1 0;min-width:0;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:14px;padding:11px 13px}",
    ".x-mini small{display:block;font-size:.72rem;opacity:.65;margin-bottom:5px}",
    ".x-mini b{font-size:1.05rem;font-weight:800}",
    ".x-mini .x-rank{font-size:.86rem;color:#22c07d}",
    ".x-row{display:flex;gap:10px;overflow-x:auto;padding:0 2px 6px;scroll-snap-type:x mandatory}",
    ".x-cc{min-width:190px;max-width:190px;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:16px;padding:11px;text-decoration:none;color:inherit;scroll-snap-align:start}",
    ".x-th{display:grid;place-items:center;aspect-ratio:16/10;border-radius:11px;overflow:hidden;background:linear-gradient(135deg,#0E335D,#1F7BE0);color:#fff;margin-bottom:9px}",
    ".x-th img{width:100%;height:100%;object-fit:cover}.x-th svg{width:26px;height:26px}",
    ".x-cc b{font-size:.82rem;display:block;margin-bottom:5px;line-height:1.5}",
    ".x-cc small{font-size:.72rem;opacity:.62}",
    ".x-pbar{height:5px;border-radius:99px;background:rgba(127,127,127,.22);margin-top:8px;overflow:hidden}",
    ".x-pbar i{display:block;height:100%;background:#22c07d}",
    ".x-grid4{display:grid;grid-template-columns:1fr 1fr;gap:10px}",
    ".x-q{position:relative;display:flex;align-items:center;gap:10px;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:16px;padding:13px 12px;color:inherit;text-decoration:none;font:inherit;cursor:pointer;text-align:start}",
    ".x-q span{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(0,128,255,.14);color:#3b9bff;flex:0 0 auto}",
    ".x-q span svg{width:19px;height:19px}.x-q b{font-size:.85rem}",
    ".x-q .x-badge{position:absolute;top:8px;inset-inline-end:10px;background:#ff5252;color:#fff;font-size:.66rem;font-weight:800;border-radius:99px;padding:1px 6px;font-style:normal}",
    ".x-sup{display:flex;align-items:center;gap:11px;background:rgba(0,128,255,.08);border:1px solid rgba(0,128,255,.26);border-radius:16px;padding:12px 14px;margin-top:12px;text-decoration:none;color:inherit}",
    ".x-sup span:first-child{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(0,128,255,.16);color:#3b9bff;flex:0 0 auto}",
    ".x-sup b{display:block;font-size:.88rem}.x-sup small{font-size:.76rem;opacity:.7}",
    ".x-go2{margin-inline-start:auto;font-size:.78rem;font-weight:800;color:#3b9bff}",
    ".x-next{display:flex;gap:12px;align-items:center;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:16px;padding:13px;text-decoration:none;color:inherit}",
    ".x-date{width:54px;height:54px;border-radius:14px;background:rgba(255,196,81,.16);color:#e0a33a;display:grid;place-items:center;font-weight:800;font-size:.72rem;text-align:center;flex:0 0 auto}",
    ".x-next b{display:block;font-size:.88rem}.x-next small{font-size:.76rem;opacity:.66}",
    ".x-parent{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:16px;padding:13px 14px;margin-top:14px}",
    ".x-parent b{display:block;font-size:.88rem}.x-parent small{font-size:.76rem;opacity:.66;line-height:1.7;display:block;margin-top:3px}",
    ".x-parent>div{flex:1 1 240px}",
    ".x-verif{display:flex;align-items:center;gap:7px;font-size:.78rem;opacity:.7;margin:12px 2px 0}",
    ".x-verif svg{width:15px;height:15px}",
    ".x-tabbar{position:fixed;left:0;right:0;bottom:0;z-index:70;display:flex;justify-content:space-around;",
    "background:var(--surface,#0f1826);border-top:1px solid var(--line,#243044);padding:8px 6px 11px}",
    ".x-tabbar button{flex:1;background:none;border:0;color:inherit;font:inherit;font-size:.7rem;opacity:.6;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;padding:2px}",
    ".x-tabbar button.on{opacity:1;color:#3b9bff;font-weight:800}",
    ".x-tabbar svg{width:20px;height:20px}",
    "/* على الموبايل زرار الدعم ميركبش على البار السفلي */",
    "@media(max-width:899px){body.x-app .sup-wrap{bottom:80px}}",
    ".x-load2{padding:34px 10px;text-align:center;font-size:.85rem;opacity:.6}",
    ".x-empty{text-align:center;padding:34px 16px;opacity:.85;display:flex;flex-direction:column;align-items:center;gap:10px;font-size:.88rem;line-height:1.8}",
    ".x-empty svg{width:34px;height:34px;opacity:.5}",
    ".x-gsum{display:flex;gap:10px;margin-bottom:14px}",
    ".x-list{display:flex;flex-direction:column;gap:9px}",
    ".x-grow{display:flex;align-items:center;gap:11px;background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:14px;padding:11px 13px;text-decoration:none;color:inherit}",
    ".x-gic{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:rgba(127,127,127,.14);flex:0 0 auto}",
    ".x-gic.ok{background:rgba(34,192,125,.16);color:#22c07d}.x-gic.bad{background:rgba(255,82,82,.16);color:#ff5252}",
    ".x-gic svg{width:18px;height:18px}",
    ".x-grow b{display:block;font-size:.86rem}.x-grow small{font-size:.72rem;opacity:.6}",
    ".x-gsc{margin-inline-start:auto;font-weight:800;font-size:.92rem}",
    ".x-acc{background:var(--card,#111a2b);border:1px solid var(--line,#243044);border-radius:16px;overflow:hidden}",
    ".x-accrow{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px 15px;border-bottom:1px solid var(--line,#243044);font-size:.86rem}",
    ".x-accrow:last-child{border:0}.x-accrow span:first-child{opacity:.65}",
    ".x-accbtns{display:flex;gap:9px;flex-wrap:wrap;margin-top:14px}",
    "@media(max-width:420px){.x-cc{min-width:168px;max-width:168px}}",
    "/* اسمه في الهيدر خلاص — مش محتاجين كارت ترحيب تاني */",
    "body.x-app .dash-identity{display:none}",
    "body.x-app .dash-head{display:none}",
    "/* قايمة الكورسات مكررة: موجودة في الرئيسية، فمش بنعرضها تاني في تاب كورساتي */",
    "body.x-app .x-dup{display:none}",
    "/* شريط وضع المعاينة (الأدمن بيشوف صفحة الطالب) */",
    ".x-pv{position:sticky;top:0;z-index:120;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#F5C451;color:#3A2A00;padding:9px 14px;font-size:.84rem;font-weight:800}",
    ".x-pv .x-pv-t{flex:1 1 auto}",
    ".x-pv a{background:#3A2A00;color:#fff;text-decoration:none;padding:6px 13px;border-radius:9px;font-size:.78rem;font-weight:800}",
    "body.x-preview main.section{padding-top:14px !important}",
    "body.x-preview #push-card,body.x-preview #old-code-card,body.x-preview #logout,body.x-preview #gate-form{display:none !important}",
    "body.x-preview #pv form,body.x-preview #pv input{display:none !important}",
    "/* لابتوب: نفس التابات بس بالعرض الأفقي تحت الهيدر */",
    "@media(min-width:900px){",
    ".x-tabbar{position:static;margin:0 0 18px;padding:0;gap:8px;justify-content:flex-start;background:transparent;border:0}",
    ".x-tabbar button{flex:0 0 auto;flex-direction:row;gap:7px;padding:9px 15px;border-radius:999px;",
    "border:1px solid var(--line,#243044);background:var(--card,#111a2b);font-size:.85rem;opacity:.8}",
    ".x-tabbar button.on{opacity:1;border-color:rgba(59,155,255,.55);background:rgba(59,155,255,.14);color:#3b9bff}",
    ".x-tabbar svg{width:17px;height:17px}",
    "body.x-app{padding-bottom:0}",
    ".x-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;overflow:visible;padding:0}",
    ".x-cc{min-width:0;max-width:100%}",
    ".x-grid4{grid-template-columns:repeat(4,minmax(0,1fr))}",
    "}"
  ].join("");

  function injectCSS() {
    if (document.getElementById("x-style")) return;
    var s = document.createElement("style");
    s.id = "x-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* شاشة التحميل: بتظهر فورًا وبتختفي أول ما الصفحة تخلص */
  function loader() {
    if (sessionStorage.getItem("x_loaded")) return;
    var el = document.createElement("div");
    el.id = "x-load";
    el.innerHTML = '<div class="x-spin"></div><div class="x-lt">' + esc((C.BRAND_NAME || C.SITE_NAME || "الوالي")) + "</div>";
    (document.body || document.documentElement).appendChild(el);
    var off = function () {
      try { sessionStorage.setItem("x_loaded", "1"); } catch (e) { }
      el.classList.add("is-off");
      setTimeout(function () { el.remove(); }, 600);
    };
    if (document.readyState === "complete") setTimeout(off, 180);
    else window.addEventListener("load", function () { setTimeout(off, 180); });
    setTimeout(off, 4500); /* لو حاجة علّقت، ما نغطّيش الصفحة */
  }

  /* الوضع الليلي: ?theme=dark|light للاختبار وللمشاركة، وما بيتخزنش */
  function themeParam() {
    var t = (new URLSearchParams(location.search)).get("theme");
    if (t !== "dark" && t !== "light") return;
    var set = function () {
      document.documentElement.setAttribute("data-theme", t);
      var b = document.querySelector("[data-theme-toggle]");
      if (b && UI.icon) b.innerHTML = UI.icon(t === "dark" ? "sun" : "moon");
    };
    set();
    setTimeout(set, 300); setTimeout(set, 1200);
  }

  /* زر الوضع الليلي لو الصفحة مفيهاش هيدر (الدخول والتسجيل واللوحة) */
  function themeFab() {
    setTimeout(function () {
      if (document.querySelector("[data-theme-toggle]")) return;
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("data-theme-toggle", "1");
      b.title = "الوضع الليلي/النهاري";
      b.setAttribute("aria-label", "الوضع الليلي/النهاري");
      b.style.cssText = "position:fixed;inset-inline-start:14px;bottom:14px;z-index:8000;width:42px;height:42px;border-radius:50%;" +
        "display:grid;place-items:center;cursor:pointer;background:rgba(127,127,127,.16);color:inherit;" +
        "border:1px solid rgba(127,127,127,.34);backdrop-filter:blur(6px)";
      document.body.appendChild(b);
      var paint = function () {
        var dark = document.documentElement.getAttribute("data-theme") === "dark";
        b.innerHTML = icon(dark ? "sun" : "moon");
      };
      paint();
      b.onclick = function () {
        var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        try { localStorage.setItem("sobhy_theme", next); } catch (e) { }
        paint();
      };
    }, 900);
  }

  /* إخفاء الأقسام الفاضية */
  function hideEmpty() {
    var run = function () {
      var c = document.getElementById("courses");
      if (c && !c.hidden) {
        var grid = c.querySelector(".course-grid,.prod-grid,.grid");
        var has = grid ? grid.querySelectorAll("a,.prod-card,.course-card").length : 0;
        if (grid && !has) c.style.display = "none";
      }
      $$(".prod-grid").forEach(function (g) {
        if (g.querySelector(".pv-empty,.empty") && !g.querySelector("a,.prod-card")) {
          var box = g.closest("section,div.card-panel");
          if (box) box.style.display = "none";
        }
      });
    };
    run(); setTimeout(run, 1200); setTimeout(run, 2600);
  }

  /* ---------------- بحث جوه المنصة ---------------- */
  var SIDX = null;
  async function index() {
    if (SIDX) return SIDX;
    var out = [];
    function add(t, d, href, k, ic) { if (t) out.push({ t: t, d: d || "", href: href, k: k, ic: ic }); }
    try {
      (await DB.listCourses({}) || []).forEach(function (c) {
        add(c.title, c.description, "course.html?id=" + encodeURIComponent(c.id), "كورس", "books");
      });
    } catch (e) { }
    try {
      (await DB.listBundles({}) || []).forEach(function (b) {
        add(b.title, b.subtitle || b.description, "product.html?id=" + encodeURIComponent(b.id), "باقة", "card");
      });
    } catch (e) { }
    try {
      (await DB.faqList() || []).forEach(function (q) {
        if (q.published === false) return;
        add(q.question_text, q.answer_text, "index.html#faq", "سؤال شائع", "quiz");
      });
    } catch (e) { }
    try {
      (await DB.pages() || []).forEach(function (p) {
        if (p.is_published === false) return;
        add(p.title, p.subtitle, "page.html?s=" + encodeURIComponent(p.slug), "صفحة", "file");
      });
    } catch (e) { }
    SIDX = out;
    return out;
  }
  function searchBox() {
    if (document.getElementById("x-sbox")) return;
    var box = document.createElement("div");
    box.id = "x-sbox";
    box.className = "hide";
    box.innerHTML = '<div class="x-sin" role="dialog" aria-label="بحث">' +
      '<div class="x-shead">' + icon("search") +
      '<input type="search" id="x-sinput" placeholder="دور على كورس، باقة، أو سؤال…" autocomplete="off">' +
      '<button class="icon-btn" type="button" data-x-sclose aria-label="قفل">' + icon("close") + "</button></div>" +
      '<div class="x-sres" id="x-sres"><div class="x-sempty">اكتب حاجة… الكورسات والباقات والأسئلة الشائعة كلها بتتفتش.</div></div></div>';
    document.body.appendChild(box);

    var inp = $("#x-sinput", box), res = $("#x-sres", box);
    function close() { box.classList.add("hide"); document.body.style.overflow = ""; }
    function open() {
      box.classList.remove("hide"); document.body.style.overflow = "hidden";
      setTimeout(function () { inp.focus(); }, 60);
      index();
    }
    box.addEventListener("click", function (e) {
      if (e.target === box || e.target.closest("[data-x-sclose]")) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !box.classList.contains("hide")) close();
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); open(); }
    });
    var tm = null;
    inp.addEventListener("input", function () {
      clearTimeout(tm);
      tm = setTimeout(async function () {
        var q = norm(inp.value);
        if (q.length < 2) {
          res.innerHTML = '<div class="x-sempty">اكتب حرفين على الأقل.</div>';
          return;
        }
        var all = await index();
        var hits = all.filter(function (x) { return norm(x.t + " " + x.d).indexOf(q) > -1; }).slice(0, 24);
        if (!hits.length) { res.innerHTML = '<div class="x-sempty">مفيش نتيجة لـ «' + esc(inp.value) + '».</div>'; return; }
        res.innerHTML = hits.map(function (h) {
          return '<a class="x-sr" href="' + esc(h.href) + '"><i>' + icon(h.ic) + "</i><span><b>" + esc(h.t) + "</b>" +
            (h.d ? "<small>" + esc(String(h.d).slice(0, 110)) + "</small>" : "") + "</span>" +
            '<span class="x-sk">' + esc(h.k) + "</span></a>";
        }).join("");
        $$("a", res).forEach(function (a) { a.onclick = function () { close(); }; });
      }, 130);
    });
    window.X = window.X || {};
    window.X.openSearch = open;
  }
  function searchButton() {
    wait(".nav-actions", function (nav) {
      if (nav.querySelector("[data-x-search]")) return;
      var b = document.createElement("button");
      b.className = "icon-btn x-search-btn";
      b.type = "button";
      b.setAttribute("data-x-search", "1");
      b.title = "بحث في المنصة";
      b.setAttribute("aria-label", "بحث في المنصة");
      b.innerHTML = icon("search");
      b.onclick = function () { if (window.X && window.X.openSearch) window.X.openSearch(); };
      var themeBtn = nav.querySelector("[data-theme-toggle]");
      if (themeBtn && themeBtn.nextSibling) nav.insertBefore(b, themeBtn.nextSibling);
      else nav.insertBefore(b, nav.firstChild);
    });
    searchBox();
  }

  /* ---------------- فوتر: الشروط وعن المستر ---------------- */
  function footerLinks() {
    wait("#site-footer .site-footer", function (ft) {
      var col = ft.querySelectorAll(".footer-grid > div")[1];
      if (!col || col.querySelector("[data-x-terms]")) return;
      var a1 = document.createElement("a");
      a1.href = "page.html?s=terms"; a1.textContent = "الشروط والخصوصية"; a1.setAttribute("data-x-terms", "1");
      var a2 = document.createElement("a");
      a2.href = "about.html"; a2.textContent = "عن المستر"; a2.setAttribute("data-x-terms", "1");
      col.appendChild(a1); col.appendChild(a2);
    });
  }

  /* ---------------- بيانات الطالب ---------------- */
  async function progressRows() {
    if (!LIVE) return dtab("progress");
    try {
      return (await rest("student_progress?select=kind,ref_id,status,score,total,course_id,updated_at&order=updated_at.desc&limit=60")) || [];
    } catch (e) { return []; }
  }
  async function myPaths() {
    var out = [];
    try {
      var bs = (await DB.myBundles()) || [];
      for (var i = 0; i < bs.length; i++) {
        if (bs[i].status !== "active" || !bs[i].bundle) continue;
        try {
          var p = await DB.bundlePath(bs[i].bundle_id);
          if (p && p.rows) p.rows.forEach(function (r) { out.push(r); });
        } catch (e) { }
      }
    } catch (e) { }
    return out;
  }
  async function notices() {
    var me = DB.me();
    if (!me) return [];
    if (!LIVE) return dtab("notices");
    try {
      return (await rest("student_notices?select=id,title,body,kind,created_at&or=(student_id.is.null,student_id.eq." +
        me.id + ")&order=created_at.desc&limit=6")) || [];
    } catch (e) { return []; }
  }

  /* ---------------- صفحتي: تطبيق الطالب ---------------- */
  /* هيدر باسمه وصفّه + كارت «كمّل من حيث وقفت» + كورساته + ٤ أزرار + اللي جاي + بار سفلي */
  var TABCUR = "home";
  function tabBar(host) {
    var T = [
      { k: "home", t: "الرئيسية", ic: "home" },
      { k: "courses", t: "كورساتي", ic: "books" },
      { k: "grades", t: "درجاتي", ic: "chart" },
      { k: "account", t: "حسابي", ic: "user" }
    ];
    host.innerHTML = '<nav class="x-tabbar">' + T.map(function (x) {
      return '<button type="button" data-xtb="' + x.k + '" class="' + (x.k === TABCUR ? "on" : "") + '">' +
        icon(x.ic) + "<span>" + x.t + "</span></button>";
    }).join("") + "</nav>";
    $$("[data-xtb]", host).forEach(function (b) {
      b.onclick = function () { goTab(b.dataset.xtb); };
    });
  }
  function goTab(k) {
    TABCUR = k;
    var map = { home: "#x-home", courses: "#x-courses", grades: "#x-grades", account: "#x-account" };
    Object.keys(map).forEach(function (key) {
      var el = $(map[key]);
      if (el) el.classList.toggle("hide", key !== k);
    });
    $$("[data-xtb]").forEach(function (b) { b.classList.toggle("on", b.dataset.xtb === k); });
    if (k === "grades") paintGrades();
    if (k === "account") paintAccount();
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
  }

  /* شريط صغير فوق: انت بتشوف الصفحة زي ما الطالب بيشوفها */
  function pvBar() {
    if (document.querySelector(".x-pv")) return;
    var p = window.__PREVIEW || {};
    var b = document.createElement("div");
    b.className = "x-pv";
    b.innerHTML = "<span>وضع المعاينة — صفحة الطالب: " + esc(p.name || "بدون اسم") + "</span>" +
      '<span class="x-pv-t"></span><a href="admin.html">رجوع للوحة</a>';
    document.body.insertBefore(b, document.body.firstChild);
  }

  async function dashboard() {
    if (PAGE !== "dashboard.html") return;
    var me = DB.me();
    if (!me) return;
    document.body.classList.add("x-app");
    if (window.__PREVIEW) { document.body.classList.add("x-preview"); pvBar(); }
    wait("#x-home", function () {
      if ($("#x-home").dataset.on) return;
      $("#x-home").dataset.on = "1";
      appHead(me);
      tabBar($("#x-tabbar") || document.body);
      paintHome(me);
      /* ?tab=grades / courses / account — بيفتح تاب معيّن على طول */
      try {
        var q = new URLSearchParams(location.search).get("tab");
        if (q && { home: 1, courses: 1, grades: 1, account: 1 }[q]) goTab(q);
      } catch (e) { }
    });
    var zero = function () {
      $$("#dash-body .stat b, #st-active, #st-lessons, #st-pending").forEach(function (b) {
        if ((b.textContent || "").trim() === "—") b.textContent = "٠";
      });
    };
    setTimeout(zero, 1400); setTimeout(zero, 3000);
  }

  function appHead(me) {
    var host = $("#x-apphead");
    if (!host) return;
    var g = me.grade ? UI.gradeName(me.grade) : (me.stage ? UI.gradeName(me.stage) : "");
    var ini = String(me.full_name || "ط").trim().charAt(0);
    host.innerHTML = '<div class="x-ah">' +
      '<div class="x-av">' + esc(ini) + "</div>" +
      '<div class="x-who"><b>' + esc(me.full_name || "أهلاً") + "</b><span>" + esc(g || "منصة الوالي") + "</span></div>" +
      '<button class="x-hb" type="button" data-x-bell aria-label="الإشعارات">' + icon("bell") + '<i class="x-dot" data-x-dot hidden></i></button>' +
      '<button class="x-hb" type="button" data-x-search2 aria-label="بحث">' + icon("search") + "</button>" +
      '<a class="x-hb" href="index.html" aria-label="الرئيسية">' + icon("compass") + "</a>" +
      '</div><div class="x-npanel hide" id="x-npanel"></div>';
    $("[data-x-search2]", host).onclick = function () { if (window.X && X.openSearch) X.openSearch(); };
    $("[data-x-bell]", host).onclick = function () {
      var p = $("#x-npanel");
      p.classList.toggle("hide");
      if (!p.classList.contains("hide")) paintNotices(p);
    };
  }

  async function paintNotices(host) {
    host.innerHTML = '<div class="x-np-empty">بيتحمّل…</div>';
    var nt = await notices();
    if (!nt.length) { host.innerHTML = '<div class="x-np-empty">مفيش إشعارات جديدة.</div>'; return; }
    host.innerHTML = nt.map(function (n) {
      return '<div class="x-np-item ' + (n.kind === "ok" ? "ok" : "") + '"><b>' + esc(n.title) + "</b>" +
        (n.body ? "<p>" + esc(n.body) + "</p>" : "") + "<em>" + esc(dstr(n.created_at)) + "</em></div>";
    }).join("");
    var dot = $("[data-x-dot]");
    if (dot) dot.hidden = false;
  }

  async function paintHome(me) {
    var host = $("#x-home");
    if (!host) return;
    host.innerHTML = '<div class="x-load2">بنجهّز صفحتك…</div>';

    var rows = await progressRows();
    var paths = await myPaths();
    var nt = await notices();
    var verified = me.phone_verified === true;
    if (LIVE) {
      try {
        var pr = await rest("profiles?select=phone_verified&id=eq." + me.id);
        if (pr && pr[0]) verified = pr[0].phone_verified === true;
      } catch (e) { }
    }

    /* آخر درس + نسبة التقدم */
    var last = rows.filter(function (r) { return r.kind === "lesson"; })[0];
    var lesson = null, course = null, pct = 0;
    if (last) {
      try { lesson = await DB.getLesson(last.ref_id); } catch (e) { }
      if (lesson) {
        course = lesson.courses || null;
        try {
          var ls = (await DB.lessonsOf(lesson.course_id)) || [];
          var doneIds = {};
          rows.forEach(function (r) { if (r.kind === "lesson" && r.course_id === lesson.course_id && r.status !== "todo") doneIds[r.ref_id] = 1; });
          pct = ls.length ? Math.round((ls.filter(function (l) { return doneIds[l.id]; }).length / ls.length) * 100) : 0;
        } catch (e) { }
      }
    }

    /* كورساته: اشتراكات مفعّلة + كورسات الباقات */
    var cards = [];
    try {
      var subs = (await DB.mySubs()) || [];
      var act = subs.filter(function (s) { return s.status === "active"; });
      for (var i = 0; i < act.length; i++) {
        var c = act[i].courses || null;
        if (!c) { try { c = await DB.getCourse(act[i].course_id); } catch (e) { } }
        if (c) cards.push({ c: c, pct: await coursePct(c.id, rows) });
      }
    } catch (e) { }
    if (!cards.length && paths.length) {
      var seen = {};
      paths.forEach(function (r) {
        if (!r.course || seen[r.course.id]) return;
        seen[r.course.id] = 1;
        cards.push({ c: r.course, pct: 0 });
      });
    }

    /* آخر نتيجة امتحان */
    var lastExam = rows.filter(function (r) { return r.kind === "exam" && r.score != null; })[0];

    /* اللي جاي: أقرب امتحان مفتوح */
    var nextExam = paths.filter(function (r) { return r.state === "exam" && r.course; })[0] || null;
    var nextTitle = "", nextSub = "", nextHref = "lesson-pack.html", nextDate = "";
    if (nextExam) {
      nextTitle = "امتحان " + (nextExam.course.title || "");
      nextSub = "مفتوح دلوقتي — سلّم الواجب عشان يفتح";
      nextHref = "course.html?id=" + encodeURIComponent(nextExam.course.id);
      nextDate = "امتحان";
    } else {
      try {
        var ex = (await DB.examsVisible(me.stage)) || [];
        var open = ex.filter(function (e) { return e.can_open !== false; })[0];
        if (open) {
          nextTitle = open.title;
          nextSub = num(open.qcount || 0) + " سؤال · " + num(open.duration_minutes || 0) + " دقيقة";
          nextHref = "exam.html?id=" + encodeURIComponent(open.id);
          nextDate = "امتحان";
        }
      } catch (e) { }
    }

    /* جملة الترتيب (من غير أرقام طلاب ولا أسماء) */
    var rankTxt = "";
    try {
      if (LIVE) {
        var rr = await rpc("my_rank", {});
        if (rr && rr.ok && rr.rank) rankTxt = "انت " + ordinalAr(rr.rank) + " في دفعته";
      } else {
        rankTxt = "انت الثالث في دفعته";
      }
    } catch (e) { }

    var hw = paths.filter(function (r) { return r.state === "hw" && r.course; });
    var contHref = lesson ? "lesson.html?id=" + encodeURIComponent(lesson.id) : "courses.html";
    var contTitle = lesson ? lesson.title : "ابدأ أول درس";
    var contSub = lesson
      ? ((course ? course.title + " · " : "") + "خلّصت " + num(pct) + "٪ من الكورس")
      : "اختار كورس وابدأ من أول درس";

    var html = "";

    /* الإشعارات المهمة */
    if (nt.length) {
      html += nt.slice(0, 2).map(function (n) {
        return '<div class="x-notice ' + (n.kind === "ok" ? "ok" : "") + '"><span class="x-ni">' +
          icon(n.kind === "ok" ? "check" : "bell") + "</span><div><b>" + esc(n.title) + "</b>" +
          (n.body ? "<p>" + esc(n.body) + "</p>" : "") + "</div></div>";
      }).join("");
    }

    /* كمّل من حيث وقفت */
    html += '<a class="x-cont" href="' + esc(contHref) + '">' +
      '<small>كمّل من حيث وقفت</small>' +
      "<h2>" + esc(contTitle) + "</h2>" +
      "<p>" + esc(contSub) + "</p>" +
      '<div class="x-bar"><i style="width:' + Math.max(4, pct) + '%"></i></div>' +
      '<span class="x-cbtn">' + (lesson ? "افتح الدرس" : "اختار كورس") + " ←</span></a>";

    /* نتيجة آخر امتحان + الترتيب */
    var strip = "";
    if (lastExam) {
      strip += '<div class="x-mini"><small>آخر امتحان</small><b>' + num(lastExam.score) +
        (lastExam.total ? " / " + num(lastExam.total) : "") + "</b></div>";
    }
    if (rankTxt) strip += '<div class="x-mini"><small>ترتيبك</small><b class="x-rank">' + esc(rankTxt) + "</b></div>";
    if (strip) html += '<div class="x-strip">' + strip + "</div>";

    /* كورساته */
    if (cards.length) {
      html += '<h3 class="x-sec">كورساتك</h3><div class="x-row">' + cards.slice(0, 8).map(function (x) {
        var lc = x.c.lesson_count || 0;
        return '<a class="x-cc" href="course.html?id=' + encodeURIComponent(x.c.id) + '">' +
          '<span class="x-th">' + (x.c.cover_url ? '<img src="' + esc(x.c.cover_url) + '" alt="" loading="lazy">' : icon("books")) + "</span>" +
          "<b>" + esc(x.c.title) + "</b>" +
          "<small>" + (lc ? num(lc) + " درس" : "كورس") + " · " + num(x.pct) + "٪ اتشاهد</small>" +
          '<div class="x-pbar"><i style="width:' + x.pct + '%"></i></div></a>';
      }).join("") + "</div>";
    }

    /* ٤ أزرار */
    html += '<h3 class="x-sec">روابط سريعة</h3><div class="x-grid4">' +
      '<a class="x-q" href="lesson-pack.html"><span>' + icon("quiz") + "</span><b>الامتحانات</b></a>" +
      '<button class="x-q" type="button" data-xgo="courses"><span>' + icon("edit") + "</span><b>الواجبات</b>" +
      (hw.length ? '<i class="x-badge">' + num(hw.length) + "</i>" : "") + "</button>" +
      '<button class="x-q" type="button" data-xgo="courses"><span>' + icon("file") + "</span><b>المذكرات</b></button>" +
      '<button class="x-q" type="button" data-xgo="grades"><span>' + icon("chart") + "</span><b>درجاتي</b></button>" +
      "</div>";

    /* الدعم العلمي */
    html += '<a class="x-sup" href="science.html"><span>' + icon("users") + "</span>" +
      "<div><b>الدعم العلمي</b><small>سؤال واقف معاك؟ ابعتلنا وهنرد عليك.</small></div>" +
      '<span class="x-go2">اسأل ←</span></a>';

    /* اللي جاي */
    if (nextTitle) {
      html += '<h3 class="x-sec">اللي جاي</h3><a class="x-next" href="' + esc(nextHref) + '">' +
        '<span class="x-date">' + esc(nextDate) + "</span>" +
        "<div><b>" + esc(nextTitle) + "</b><small>" + esc(nextSub) + "</small></div></a>";
    }

    /* ولي الأمر */
    html += '<div class="x-parent"><div><b>ولي أمرك يطمن عليك</b>' +
      '<small>ابعتله لينك صفحة المتابعة على واتساب — بيشوف درجاتك وواجباتك، ومش بيقدر يعدّل حاجة.</small></div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-xparent>ابعت لولي الأمر</button></div>';

    /* الرقم مؤكد؟ */
    if (me.phone && !verified) {
      html += '<p class="x-verif">' + icon("clock") + " رقمك لسه مستني تأكيد من إدارة المنصة.</p>";
    }

    host.innerHTML = html;
    $$("[data-xgo]", host).forEach(function (b) { b.onclick = function () { goTab(b.dataset.xgo); }; });
    var pb = $("[data-xparent]", host);
    if (pb) pb.onclick = async function () {
      pb.disabled = true;
      try {
        var tok = await DB.parentToken();
        var link = absUrl("parent.html?t=" + encodeURIComponent(tok || ""));
        var msg = "أهلاً، ده لينك متابعة " + (me.full_name || "") + " على منصة الوالي: " + link;
        var ph = me.parent_phone || "";
        var wa = ph ? (UI.waLinkTo(ph, msg) || "") : "";
        if (wa) location.href = wa;
        else copyText(msg, "اتنسخ ✓ ابعته لولي أمرك");
      } catch (e) { toast("حصلت مشكلة، جرب تاني", "err"); }
      pb.disabled = false;
    };
  }

  function ordinalAr(n) {
    n = Number(n) || 0;
    var w = ["", "الأول", "التاني", "التالت", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر",
      "الحادي عشر", "التاني عشر", "التالت عشر", "الرابع عشر", "الخامس عشر"];
    return w[n] || ("رقم " + num(n));
  }
  async function coursePct(courseId, rows) {
    try {
      var ls = (await DB.lessonsOf(courseId)) || [];
      var done = {};
      (rows || []).forEach(function (r) { if (r.kind === "lesson" && r.course_id === courseId && r.status !== "todo") done[r.ref_id] = 1; });
      var n = ls.filter(function (l) { return done[l.id]; }).length;
      return ls.length ? Math.round((n / ls.length) * 100) : 0;
    } catch (e) { return 0; }
  }

  /* درجاتي */
  var GRADED = null;
  async function paintGrades() {
    var host = $("#x-grades");
    if (!host || host.dataset.on) return;
    host.dataset.on = "1";
    host.innerHTML = '<div class="x-load2">بيتحمّل…</div>';
    var me = DB.me();
    var exams = [];
    try { exams = (await DB.examsVisible(me && me.stage)) || []; } catch (e) { }
    var rows = await progressRows();
    var mine = rows.filter(function (r) { return r.kind === "exam"; });
    var byId = {};
    exams.forEach(function (e) { byId[e.id] = e; });

    if (!mine.length) {
      host.innerHTML = '<div class="x-empty">' + icon("chart") + "<div>لسه ما عملتش امتحان.<br>أول امتحان تخلصه هتلاقي درجتك هنا.</div>" +
        '<a class="btn btn-primary btn-sm" href="lesson-pack.html">شوف الامتحانات</a></div>';
      return;
    }
    var total = 0, count = 0;
    mine.forEach(function (r) { if (r.score != null) { total += Number(r.score); count++; } });
    var avg = count ? Math.round(total / count) : 0;

    host.innerHTML = '<div class="x-gsum"><div class="x-mini"><small>امتحانات خلصتها</small><b>' + num(count) + "</b></div>" +
      '<div class="x-mini"><small>متوسط درجاتك</small><b>' + num(avg) + "</b></div></div>" +
      '<div class="x-list">' + mine.map(function (r) {
        var e = byId[r.ref_id] || {};
        var sc = r.score != null ? num(r.score) : "—";
        var tt = r.total != null ? " / " + num(r.total) : "";
        var pass = e.pass_mark && r.score != null ? Number(r.score) >= Number(e.pass_mark) : null;
        return '<a class="x-grow" href="exam.html?id=' + encodeURIComponent(r.ref_id) + '">' +
          '<span class="x-gic ' + (pass === false ? "bad" : pass === true ? "ok" : "") + '">' + icon("quiz") + "</span>" +
          "<div><b>" + esc(e.title || "امتحان") + "</b><small>" + esc(dstr(r.updated_at)) + "</small></div>" +
          '<span class="x-gsc">' + sc + tt + "</span></a>";
      }).join("") + "</div>";
  }

  /* حسابي */
  async function paintAccount() {
    var host = $("#x-account");
    if (!host || host.dataset.on) return;
    host.dataset.on = "1";
    var me = DB.me();
    var verified = false;
    if (LIVE) {
      try {
        var pr = await rest("profiles?select=phone_verified&id=eq." + me.id);
        if (pr && pr[0]) verified = pr[0].phone_verified === true;
      } catch (e) { }
    }
    var g = me.grade ? UI.gradeName(me.grade) : (me.stage ? UI.gradeName(me.stage) : "");
    host.innerHTML =
      '<div class="x-acc">' +
      '<div class="x-accrow"><span>الاسم</span><b>' + esc(me.full_name || "—") + "</b></div>" +
      '<div class="x-accrow"><span>الصف</span><b>' + esc(g || "—") + "</b></div>" +
      '<div class="x-accrow"><span>الموبايل</span><b dir="ltr">' + esc(me.phone || "—") +
      (me.phone ? '<span class="x-chip ' + (verified ? "" : "wait") + '">' + icon(verified ? "check" : "clock") + (verified ? "مؤكد" : "مستني تأكيد") + "</span>" : "") + "</b></div>" +
      '<div class="x-accrow"><span>موبايل ولي الأمر</span><b dir="ltr">' + esc(me.parent_phone || "—") + "</b></div>" +
      "</div>" +
      '<div class="x-accbtns">' +
      '<a class="btn btn-ghost btn-sm" href="parent.html" target="_blank" rel="noopener">صفحة ولي الأمر</a>' +
      '<a class="btn btn-ghost btn-sm" href="page.html?s=terms">الشروط والخصوصية</a>' +
      '<a class="btn btn-ghost btn-sm" href="about.html">عن المستر</a>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-xlogout>خروج من الحساب</button>' +
      "</div>";
    var lo = $("[data-xlogout]", host);
    if (lo) lo.onclick = async function () { await DB.signOut(); location.href = "index.html"; };
  }

  async function refCode(me) {
    if (!me) return "";
    if (!LIVE) {
      var d = dget(); d.ref = d.ref || {};
      if (!d.ref[me.id]) { d.ref[me.id] = Math.random().toString(36).slice(2, 8).toUpperCase(); dset(d); }
      return d.ref[me.id];
    }
    try {
      var rows = await rest("profiles?select=referral_code&id=eq." + me.id);
      return (rows && rows[0] && rows[0].referral_code) || "";
    } catch (e) { return ""; }
  }

  /* دعوة: ?ref=CODE بيتسجل بعد الدخول/التسجيل */
  async function claimRef() {
    var code = (new URLSearchParams(location.search)).get("ref");
    if (code) { try { localStorage.setItem("alawi_ref", code.trim()); } catch (e) { } }
    var saved = "";
    try { saved = localStorage.getItem("alawi_ref") || ""; } catch (e) { }
    if (!saved || !DB.me()) return;
    var me = DB.me();
    if (me.referred_by) { try { localStorage.removeItem("alawi_ref"); } catch (e) { } return; }
    try {
      var r = LIVE ? await rpc("claim_referral", { p_code: saved }) : { ok: true };
      if (r && (r.ok === true || r.error === "already")) {
        try { localStorage.removeItem("alawi_ref"); } catch (e) { }
      }
    } catch (e) { }
  }

  /* ---------------- استعادة كلمة السر ---------------- */
  function forgotUI() {
    if (PAGE !== "login.html" && PAGE !== "signup.html") return;
    var pw = $("#password");
    if (!pw) return;
    var box = pw.closest(".field") || pw.parentNode;
    if (box.querySelector("[data-x-forgot]")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "x-forgot";
    b.setAttribute("data-x-forgot", "1");
    b.textContent = "نسيت كلمة السر؟";
    box.appendChild(b);
    b.onclick = openForgot;
  }
  function openForgot() {
    var box = $("#x-pw");
    if (!box) {
      box = document.createElement("div");
      box.id = "x-pw";
      box.innerHTML = '<div class="x-pwbox"><h3>نسيت كلمة السر؟</h3>' +
        '<p>اكتب رقم الموبايل اللي سجلت بيه. الطلب بيوصل للمستر، وهو بيبعتلك كلمة سر مؤقتة على واتساب.</p>' +
        '<div class="field"><label>رقم الموبايل</label>' +
        '<input class="input" id="x-pw-phone" type="tel" dir="ltr" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
        '<div class="form-msg" id="x-pw-msg"></div>' +
        '<div class="btn-row" style="margin-top:12px"><button class="btn btn-primary" type="button" id="x-pw-send">ابعت الطلب</button>' +
        '<button class="btn btn-ghost" type="button" id="x-pw-close">إلغاء</button></div></div>';
      document.body.appendChild(box);
      $("#x-pw-close", box).onclick = function () { box.classList.add("hide"); };
      box.addEventListener("click", function (e) { if (e.target === box) box.classList.add("hide"); });
      $("#x-pw-send", box).onclick = async function () {
        var phone = ($("#x-pw-phone").value || "").replace(/[^\d]/g, "");
        var msg = $("#x-pw-msg");
        if (phone.length < 10) { msg.className = "form-msg is-error"; msg.textContent = "اكتب رقم صحيح (١١ رقم)."; return; }
        this.disabled = true; this.textContent = "بيبعت…";
        try {
          if (!LIVE) { msg.className = "form-msg is-ok"; msg.textContent = "وضع المعاينة: الطلب اتسجل ✓"; this.disabled = false; this.textContent = "ابعت الطلب"; return; }
          var r = await rpc("request_password_reset", { p_phone: phone });
          if (r && r.ok) {
            msg.className = "form-msg is-ok";
            msg.textContent = "وصل الطلب ✓ المستر هيبعتلك كلمة سر مؤقتة على واتساب في أقرب وقت.";
            this.textContent = "اتبعت ✓";
          } else {
            msg.className = "form-msg is-error";
            msg.textContent = r && r.error === "many" ? "بعّتت طلبات كتير. استنى ساعة وجرب تاني." : "الرقم مش صح، جرب تاني.";
            this.disabled = false; this.textContent = "ابعت الطلب";
          }
        } catch (e) {
          msg.className = "form-msg is-error";
          msg.textContent = "حصلت مشكلة، جرب تاني.";
          this.disabled = false; this.textContent = "ابعت الطلب";
        }
      };
    }
    box.classList.remove("hide");
    var me = DB.me();
    if (me && me.phone) $("#x-pw-phone").value = me.phone;
    setTimeout(function () { $("#x-pw-phone").focus(); }, 80);
  }

  /* ---------------- صفحة الدرس: نقاط + ملء الشاشة ---------------- */
  async function lessonPage() {
    if (PAGE !== "lesson.html") return;
    var id = UI.param ? UI.param("id") : "";
    if (!id) return;

    wait("#player", function (player) {
      var tries = 0;
      var t = setInterval(function () {
        tries++;
        var fr = player.querySelector("iframe");
        if (fr && !player.querySelector(".x-fs")) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "x-fs";
          b.innerHTML = icon("play") + " ملء الشاشة";
          b.onclick = function () {
            var el = player;
            try {
              if (el.requestFullscreen) el.requestFullscreen();
              else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
              else toast("متصفحك مش بيدعم ملء الشاشة", "err");
            } catch (e) { toast("مش قادر أفتح ملء الشاشة", "err"); }
          };
          player.appendChild(b);
          clearInterval(t);
        }
        if (tries > 30) clearInterval(t);
      }, 300);
    });

    var notes = "";
    try {
      if (LIVE) {
        var rows = await rest("lessons?id=eq." + encodeURIComponent(id) + "&select=notes");
        notes = (rows && rows[0] && rows[0].notes) || "";
      } else {
        var d = dget(); notes = (d.notes && d.notes[id]) || "";
      }
    } catch (e) { }
    if (!notes) return;

    wait("#player", function (player) {
      if ($("#x-notes")) return;
      var box = document.createElement("div");
      box.className = "x-notes";
      box.id = "x-notes";
      var lines = String(notes).split(/\r?\n/).map(function (s) { return s.replace(/^[-•*]\s*/, "").trim(); }).filter(Boolean);
      box.innerHTML = "<h3>" + icon("scroll") + " نقاط الدرس</h3><ul>" +
        lines.map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>";
      player.parentNode.insertBefore(box, player.nextSibling);
    });
  }

  /* ---------------- صورة مشاركة لكل كورس ---------------- */
  async function ogImage() {
    if (PAGE !== "course.html" && PAGE !== "product.html") return;
    var id = UI.param ? UI.param("id") : "";
    if (!id || !UI.seo) return;
    try {
      var c = await DB.getCourse(id);
      if (!c || !c.cover_url) return;
      UI.seo(c.title, { image: absUrl(c.cover_url), canonicalPath: UI.slugPath("course", c), description: c.description || "" });
    } catch (e) { }
  }


  /* ---------------- صفحات جاهزة لو الـSQL لسه ما اتشغّلش ---------------- */
  var FALLBACK = {
    terms: {
      title: "شروط الاستخدام وسياسة الخصوصية",
      sub: "اقراها مرة واحدة — بتشرح حقوقك وواجباتك على المنصة.",
      html: '<h2>شروط الاستخدام</h2>' +
        '<p>المنصة دي لشرح الدراسات الاجتماعية والتاريخ. الحساب شخصي، وبيتفتح لصاحبه بس.</p>' +
        '<ul><li><b>الحساب شخصي:</b> ممنوع تشارك رقمك أو كلمة السر أو تسيب حسابك مفتوح لغيرك. الحساب اللي بيتشارك بيتوقف من غير استرداد.</li>' +
        '<li><b>المحتوى:</b> الفيديوهات والملازم والامتحانات ملك المنصة. ممنوع تحميلها أو إعادة نشرها أو بيعها.</li>' +
        '<li><b>الاشتراك:</b> الاشتراك بيفتح الكورس على حسابك للمدة المتفق عليها، وبيتفعّل بعد مراجعة التحويل.</li>' +
        '<li><b>الدفع:</b> الدفع فودافون كاش أو كود سنتر. لو التحويل غلط أو الصورة مش واضحة، الطلب بيترجع لك.</li>' +
        '<li><b>الاستخدام العادل:</b> ممنوع أي محاولة للوصول لبيانات طالب تاني أو تخريب المنصة.</li></ul>' +
        '<h2>سياسة الخصوصية</h2>' +
        '<ul><li><b>بنجمع إيه:</b> اسمك، رقم موبايلك، رقم ولي الأمر، صفك الدراسي، ونتايج امتحاناتك — عشان المنصة تشتغل وتفتح لك محتواك.</li>' +
        '<li><b>مين يشوفها:</b> إدارة المنصة بس. ولي أمرك بيشوف ملخص تقدّمك من صفحة المتابعة بالرقم اللي سجلته، ومش بيقدر يعدّل حاجة.</li>' +
        '<li><b>بنشاركها مع حد؟</b> لأ. مفيش بيع أو مشاركة لبياناتك مع أي جهة تانية.</li>' +
        '<li><b>الدفع:</b> إحنا مش بنشوف بيانات كارت. التحويل بيتم من محفظتك، وإحنا بنشوف رقم المحوّل وصورة التحويل بس.</li>' +
        '<li><b>حذف حسابك:</b> اطلب من إدارة المنصة في أي وقت، وبنشيل بياناتك واشتراكاتك.</li></ul>'
    },
    about: {
      title: "عن المستر",
      sub: "محمد صبحي — مدرس الدراسات الاجتماعية والتاريخ",
      html: '<h2>مستر محمد صبحي</h2>' +
        '<p>مدرس الدراسات الاجتماعية والتاريخ للمرحلة الابتدائية والإعدادية والثانوية.</p>' +
        '<p>المنصة معمولة عشان الشرح يبقى معاك في أي وقت: فيديو لكل درس، ملزمة PDF تذاكر منها، وامتحان على كل درس يقولك غلطت فين وليه. وتقدر تسأل في أي حاجة واقفة معاك.</p>' +
        '<h3>إزاي تبدأ؟</h3><ol><li>اعمل حساب برقم موبايلك.</li><li>اختار صفك والكورس اللي محتاجه.</li><li>اشترك، وفريق المنصة بيفعّل حسابك بعد التحويل.</li></ol>'
    }
  };
  function fallbackPage() {
    if (PAGE !== "page.html") return;
    var slug = (UI.param ? UI.param("s") : "") || "";
    var f = FALLBACK[slug];
    if (!f) return;
    var t = setInterval(function () {
      var body = document.getElementById("pg-body");
      if (!body) return;
      var empty = body.querySelector(".empty");
      if (!empty) { clearInterval(t); return; }   /* الصفحة موجودة في قاعدة البيانات */
      clearInterval(t);
      document.getElementById("pg-title").textContent = f.title;
      document.getElementById("crumb-here").textContent = f.title;
      var sub = document.getElementById("pg-sub");
      if (sub) sub.textContent = f.sub;
      body.innerHTML = f.html;
      document.title = f.title + " — " + ((C.SITE_NAME || C.BRAND_NAME || ""));
      if (UI.seo) UI.seo(f.title, { description: f.sub });
    }, 400);
    setTimeout(function () { clearInterval(t); }, 9000);
  }

  /* ---------------- الإقلاع ---------------- */
  ready(function () {
    injectCSS();
    loader();
    themeParam();
    searchButton();
    footerLinks();
    hideEmpty();
    forgotUI();
    dashboard();
    lessonPage();
    ogImage();
    fallbackPage();
    themeFab();
    /* الدعوة بعد ما الحساب يتحمّل */
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (DB.me()) { clearInterval(t); claimRef(); }
      if (n > 40) clearInterval(t);
    }, 250);
  });

  /* للأدمن */
  window.X = window.X || {};
  window.X.rest = rest;
  window.X.rpc = rpc;
  window.X.live = LIVE;
  window.X.dtab = dtab;
  window.X.dsave = dsave;
  window.X.dget = dget;
  window.X.dset = dset;
  window.X.icon = icon;
  window.X.esc = esc;
  window.X.num = num;
  window.X.norm = norm;
  window.X.absUrl = absUrl;
  window.X.copyText = copyText;
  window.X.origin = origin;
})();
