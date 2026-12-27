/* =========================================================
   الباقات — عرض المسار: باقة الترم / باقة الشهر
   باقة الحصة (درس واحد) مالهاش مسار، وبتتعرض كمنتج لوحده.
   ========================================================= */
(function () {
  "use strict";
  const esc = s => (window.UI && UI.esc) ? UI.esc(s) : String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = n => (window.UI && UI.num) ? UI.num(n) : String(n);

  const KIND = {
    term:   { t: "باقة الترم",  hint: "كل كورسات الترم بالترتيب" },
    month:  { t: "باقة الشهر",  hint: "كورسات الشهر بالترتيب" },
    lesson: { t: "باقة الحصة",  hint: "درس واحد بيتباع لوحده" }
  };

  const STATE = {
    done:   { t: "خلصته",              c: "is-ok",   icon: "✓" },
    hw:     { t: "مستني واجبك",        c: "is-mid",  icon: "✎" },
    exam:   { t: "مستني الامتحان",     c: "is-mid",  icon: "✎" },
    locked: { t: "مقفول",              c: "is-idle", icon: "🔒" }
  };

  function chip(state) {
    const s = STATE[state] || STATE.locked;
    return `<span class="path-chip ${s.c}">${s.icon} ${esc(s.t)}</span>`;
  }

  /* المسار كامل: كل كورس بخطوة، والمفتوح دلوقتي واضح */
  function pathHTML(rows, bundleId) {
    if (!rows || !rows.length) return `<div class="empty">الباقة دي لسه مفيش فيها كورسات.</div>`;
    const current = rows.find(r => r.state === "hw" || r.state === "exam");
    const doneCount = rows.filter(r => r.done).length;

    const steps = rows.map(r => {
      const s = STATE[r.state] || STATE.locked;
      const isNow = current && current.course_id === r.course_id;
      let action = "";
      if (r.state === "hw")
        action = `<a class="btn btn-brand btn-sm" href="course.html?id=${r.course_id}">افتح الكورس وسلّم الواجب</a>`;
      else if (r.state === "exam")
        action = `<a class="btn btn-brand btn-sm" href="course.html?id=${r.course_id}">افتح الكورس واعمل الامتحان</a>`;
      else if (r.state === "done")
        action = `<a class="btn btn-ghost btn-sm" href="course.html?id=${r.course_id}">راجعه تاني</a>`;
      else
        action = `<span class="path-lock-note">بيفتح بعد ما تخلّص اللي قبله</span>`;

      return `
        <div class="path-step ${r.state}${isNow ? " is-now" : ""}">
          <div class="path-num">${r.done ? "✓" : num(r.pos)}</div>
          <div class="path-body">
            <div class="path-head">
              <span class="path-title">${esc(r.title)}</span>
              ${chip(r.state)}
            </div>
            <div class="path-meta">
              <span>خطوة ${num(r.pos)} من ${num(r.total)}</span>
              ${isNow ? `<span class="path-now">انت هنا</span>` : ""}
            </div>
            <div class="path-action">${action}</div>
          </div>
        </div>`;
    }).join("");

    const pct = Math.round(doneCount / rows.length * 100);
    return `
      <div class="path-top">
        <div class="path-bar"><i style="width:${pct}%"></i></div>
        <div class="path-top-txt">
          <b>${num(doneCount)} من ${num(rows.length)}</b> كورسات خلّصتها
          ${current ? `<span>· واقف دلوقتي على: <b>${esc(current.title)}</b></span>` : `<span>· الباقة خلصت كلها 🎉</span>`}
        </div>
      </div>
      <div class="path-list">${steps}</div>`;
  }

  /* شريط مختصر لصفحة الكورس/الدرس */
  function stripHTML(g) {
    if (!g || !g.row) return "";
    const r = g.row;
    const label = KIND[(g.bundle && g.bundle.kind) || "term"];
    const s = STATE[r.state] || STATE.locked;
    let msg = "";
    if (r.state === "hw") msg = "الخطوة اللي عليك: سلّم واجب الكورس ده. الامتحان بيفتح بعد الواجب.";
    else if (r.state === "exam") msg = "الواجب وصل ✓ — كمّل بالامتحان عشان الكورس اللي بعده يفتح.";
    else if (r.state === "done") msg = "الكورس ده خلصته — اللي بعده مفتوح.";
    return `
      <div class="path-strip ${s.c}">
        <div class="path-strip-head">
          <span class="path-strip-kind">${esc(label.t)}</span>
          <span class="path-strip-name">${esc(g.bundle.title)}</span>
          <span class="path-strip-pos">خطوة ${num(r.pos)} من ${num(r.total)}</span>
        </div>
        ${msg ? `<p class="path-strip-msg">${esc(msg)}</p>` : ""}
        <a class="path-strip-link" href="product.html?id=${g.bundle.id}">شوف المسار كله ›</a>
      </div>`;
  }

  function kindLabel(k) { return (KIND[k] || KIND.term).t; }

  window.BundleUI = { pathHTML, stripHTML, chip, kindLabel, KIND, STATE };
})();

/* =========================================================
   كارت الباقة / الحصة — شكل موحّد للأنواع التلاتة
   غلاف كبير فوق، الاسم، تواريخ + وصف، السعر على الشمال بالأزرق،
   وزرارين تحت بعض: «الدخول للكورس» (إطار) و«الاشتراك في الكورس!» (مليان)
   ========================================================= */
window.BundleCard = {
  card(b, kind) {
    const esc = UI.esc, icon = UI.icon, num = UI.num;
    const isLesson = kind === "lesson";
    const kindT = isLesson ? "باقة الحصة" : (b.kind === "month" ? "باقة الشهر" : "باقة الترم");
    const grade = b.grade ? (UI.gradeName(b.grade) || "") : "";
    const href = "product.html?id=" + encodeURIComponent(b.id) + (isLesson ? "&kind=lesson" : "");
    const cover = b.cover_url
      ? `<img src="${esc(b.cover_url)}" alt="${esc(b.title)}" loading="lazy">`
      : `<div class="prod-cover-fallback">${icon(isLesson ? "play" : "books")}
           <span class="pcf-kind">${esc(kindT)}${grade ? " · " + esc(grade) : ""}</span>
           <span class="pcf-title">${esc(b.title)}</span>
         </div>`;
    const d1 = UI.dateShort(b.starts_at), d2 = UI.dateShort(b.ends_at);
    const meta = [
      d1 ? `<span class="prod-meta-row">${icon("calendar")}<span>يبدأ: ${esc(d1)}</span></span>` : "",
      d2 ? `<span class="prod-meta-row">${icon("calendar")}<span>ينتهي: ${esc(d2)}</span></span>` : "",
      b.description ? `<span class="prod-desc">${esc(b.description)}</span>` : ""
    ].join("");
    return `<div class="prod-card">
      <a class="prod-cover" href="${href}" aria-label="${esc(b.title)}">${cover}</a>
      <h3 class="prod-title">${esc(b.title)}</h3>
      <div class="prod-body">
        <div class="prod-meta">${meta}</div>
        <div class="prod-price">${b.price ? num(b.price) + " جنيه" : "—"}${b.old_price ? `<s>${num(b.old_price)}</s>` : ""}</div>
      </div>
      <div class="prod-actions">
        <a class="btn btn-outline-brand btn-block" href="${href}">الدخول للكورس</a>
        <a class="btn btn-brand btn-block" href="${href}&buy=1">الاشتراك في الكورس!</a>
      </div>
    </div>`;
  }
};
