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
    wifi: '<path d="M2.5 8.8a14 14 0 0 1 19 0"/><path d="M5.6 12.2a9.5 9.5 0 0 1 12.8 0"/><path d="M8.7 15.5a5 5 0 0 1 6.6 0"/><path d="M12 19h.01"/>'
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
    const image = base ? base + "/assets/img/og.png" : "assets/img/og.png";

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
    { href: "science.html", key: "nav.science", label: "دعم الطلاب", sub: "المحتوى العلمي", subKey: "nav.science_sub" }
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
    const NAV = navItems();
    const linkHTML = n => n.sub
      ? `<a href="${n.href}" class="nav-two${n.href === here ? " is-active" : ""}"><span data-edit="${n.key}">${n.label}</span><span class="nav-sub" data-edit="${n.subKey || ""}">${n.sub}</span></a>`
      : `<a href="${n.href}" class="${n.href === here ? "is-active" : ""}" data-edit="${n.key}">${n.label}</a>`;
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

  window.UI = { icon, esc, param, dur, num, waLink, waNumber, waLinkTo, ytId, toast, reveal, applyTheme, brand, gradeName,
    content: () => contentMap,
                t, applyContent, cover, courseCard, dateShort, ordinal, seo, slugify, slugPath, content: () => contentMap };

  window.UI.boot = async function (opts) {
    opts = opts || {};
    await DB.loadProfile();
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
