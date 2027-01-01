/* =========================================================
   رسائل الواجهة — رسائل بتظهر للطالب في مودال
   - بتتقري من جدول front_messages في Supabase.
   - لو مفيش Supabase (وضع المعاينة) الملف مبيعملش حاجة خالص.
   - ?fm=1 في اللينك بيعرض الرسائل فورًا من غير ما يحسب «شفتها».
   ========================================================= */
(function () {
  "use strict";
  var C = window.SITE_CONFIG || {};
  var URL = C.SUPABASE_URL, KEY = C.SUPABASE_ANON_KEY;
  if (!URL || !KEY) return;

  var FORCE = /[?&]fm=1/.test(location.search);
  var QUEUE = [], busy = false;

  function me() { try { return (window.DB && DB.me) ? DB.me() : null; } catch (e) { return null; } }
  function today() { return new Date().toISOString().slice(0, 10); }

  function seenKey(m) {
    var u = me();
    var who = u && u.id ? u.id : "guest";
    if (m.once_per === "always") return null;
    if (m.once_per === "day") return "fm_seen_" + m.id + "_" + who + "_" + today();
    return "fm_seen_" + m.id + "_" + who;
  }
  function seen(k) {
    if (!k) return false;
    try { return (sessionStorage.getItem(k) || localStorage.getItem(k)) === "1"; } catch (e) { return false; }
  }
  function mark(k) {
    if (!k) return;
    try { sessionStorage.setItem(k, "1"); localStorage.setItem(k, "1"); } catch (e) {}
  }

  function fits(m) {
    var u = me();
    if (m.audience === "guests" && u) return false;
    if (m.audience === "students" && !u) return false;
    if (m.stage && (!u || u.stage !== m.stage)) return false;
    var now = Date.now();
    if (m.starts_at && Date.parse(m.starts_at) > now) return false;
    if (m.ends_at && Date.parse(m.ends_at) < now) return false;
    return true;
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function show(m) {
    busy = true;
    var back = el("div", "fm-back");
    var card = el("div", "fm-card");
    var wrap = el("div", "fm-wrap");
    if (m.image) {
      var img = el("img", "fm-img");
      img.src = m.image;
      img.alt = "";
      wrap.appendChild(img);
    }
    var x = el("button", "fm-x", "&times;");
    x.type = "button";
    x.setAttribute("aria-label", "قفل");
    wrap.appendChild(x);
    card.appendChild(wrap);

    var body = el("div", "fm-body");
    if (m.title) body.appendChild(el("div", "fm-title", m.title));
    if (m.body) body.appendChild(el("p", "fm-text", m.body));
    card.appendChild(body);

    var acts = el("div", "fm-acts");
    if (m.cta_label && m.cta_href) {
      var a = el("a", "fm-btn is-main", m.cta_label);
      a.href = m.cta_href;
      a.onclick = function () { close(); };
      acts.appendChild(a);
    }
    var ok = el("button", "fm-btn is-ghost", m.cta_label && m.cta_href ? "تمام" : "تمام، شكرًا");
    ok.type = "button";
    ok.onclick = close;
    acts.appendChild(ok);
    card.appendChild(acts);

    back.appendChild(card);
    document.body.appendChild(back);
    requestAnimationFrame(function () { back.classList.add("is-on"); });

    function close() {
      back.classList.remove("is-on");
      setTimeout(function () { if (back.parentNode) back.parentNode.removeChild(back); busy = false; next(); }, 200);
    }
    x.onclick = close;
    back.addEventListener("click", function (e) { if (e.target === back) close(); });
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape") { document.removeEventListener("keydown", esc); close(); }
    });
  }

  function next() {
    if (busy) return;
    var m = QUEUE.shift();
    if (!m) return;
    show(m);
  }

  function run(list) {
    var u = me();
    /* لو المستخدم لسه مش متحمّل، استنى شوية وبعدين جرّب تاني */
    if (!u && window.DB && DB.me) {
      var n = 0;
      var t = setInterval(function () {
        if (DB.me() || ++n > 20) { clearInterval(t); run(list); }
      }, 200);
      return;
    }
    QUEUE = list.filter(function (m) { return fits(m) && (FORCE || !seen(seenKey(m))); });
    QUEUE.forEach(function (m) { if (!FORCE) mark(seenKey(m)); });
    next();
  }

  var q = "/rest/v1/front_messages?select=*&active=eq.true&order=created_at.desc&limit=20";
  fetch(URL.replace(/\/$/, "") + q, {
    headers: { apikey: KEY, Authorization: "Bearer " + KEY }
  })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) { if (rows && rows.length) run(rows); })
    .catch(function () {});
})();
