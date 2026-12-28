/* =========================================================
   الباقات — عرض المسار: باقة الترم / باقة الشهر
   باقة الحصة (درس واحد) مالهاش مسار، وبتتعرض كمنتج لوحده.
   ========================================================= */
(function () {
  "use strict";
  const esc = s => (window.UI && UI.esc) ? UI.esc(s) : String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = n => (window.UI && UI.num) ? UI.num(n) : String(n);
  const lat = n => (n == null || n === "" || isNaN(Number(n))) ? String(n == null ? "" : n) : Number(n).toLocaleString("en-US");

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
  /* كارت الباقة/الحصة — نفس الكارت الموحّد المستخدم في كل الصفحات */
  card(b, kind) {
    if (!window.ProductCard) return "";
    const icon = UI.icon, num = UI.num;
    const isLesson = kind === "lesson";
    const kindT = isLesson ? "باقة الحصة" : (b.kind === "month" ? "باقة الشهر" : "باقة الترم");
    const grade = b.grade ? (UI.gradeName(b.grade) || "") : "";
    const href = "product.html?id=" + encodeURIComponent(b.id) + (isLesson ? "&kind=lesson" : "");
    const d1 = UI.dateShort(b.starts_at), d2 = UI.dateShort(b.ends_at);
    return ProductCard.render({
      href: href,
      cover: b.cover_url || "",
      coverKind: kindT + (grade ? " · " + grade : ""),
      coverIcon: isLesson ? "play" : "books",
      title: b.title,
      chip: Number(b.price) > 0
        ? { text: Number(b.price).toLocaleString("en-US") + " جنيه", cls: "is-price" }
        : { text: "مجاني", icon: "check" },
      meta: [
        d1 ? { icon: "calendar", text: "يبدأ: " + d1 } : null,
        d2 ? { icon: "calendar", text: "ينتهي: " + d2 } : null
      ],
      desc: b.description || "",
      cta: { label: isLesson ? "اشترك في الحصة" : "افتح الباقة", href: href },
      cta2: b.old_price ? null : null
    });
  }
};

/* =========================================================
   إطار المحاضرة — المحاضرة هي التقسيمة الكبيرة،
   وجواها الأربعة أقسام في إطار واحد: الشرح، التطبيق التفاعلي،
   تسليم الواجب، الامتحان.
   ========================================================= */
window.LectureUI = {
  SECTIONS: [
    { k: "explain",  t: "الشرح",              ic: "play",   on: "فيديو الشرح + الملزمة", off: "لسه مفيش شرح مرفوع" },
    { k: "practice", t: "التطبيق التفاعلي",   ic: "spark",  on: "تطبيق تفاعلي",          off: "لسه ما اتحطش" },
    { k: "homework", t: "تسليم الواجب",       ic: "edit",   on: "سلّم واجبك",            off: "لسه ما اتحطش" },
    { k: "exam",     t: "الامتحان",           ic: "scroll", on: "امتحان المحاضرة",       off: "لسه ما اتحطش" }
  ],

  /* الأقسام الأربعة — locked معناه إن المحاضرة نفسها مقفولة */
  sections(o) {
    o = o || {};
    const esc = UI.esc, icon = UI.icon;
    const locked = !!o.locked;
    const href = o.href || "";
    return LectureUI.SECTIONS.map(s => {
      const on = !locked && (o.has ? !!o.has(s.k) : true);
      const state = locked ? "is-lock" : on ? "is-on" : "is-empty";
      const note = locked ? "بيفتح مع الاشتراك" : on ? s.on : s.off;
      const ic = locked ? "lock" : on ? s.ic : "clock";
      const inner = `
        <span class="ls-ic">${icon(ic)}</span>
        <span class="ls-txt"><b>${esc(s.t)}</b><small>${esc(note)}</small></span>
        <span class="ls-go">${locked ? "" : "›"}</span>`;
      if (locked) return `<div class="lec-sec ${state}" data-sec="${s.k}">${inner}</div>`;
      return `<a class="lec-sec ${state}" data-sec="${s.k}" href="${esc(href ? href + "#sec-" + s.k : "#")}">${inner}</a>`;
    }).join("");
  },

  /* الإطار الكامل: رأس المحاضرة + الأقسام + شريط الأزرار */
  frame(o) {
    o = o || {};
    const esc = UI.esc, num = UI.num;
    const pos = o.pos ? `<div class="lecture-num">${num(o.pos)}</div>` : "";
    const posLabel = o.pos ? `<span class="lecture-pos">${esc(UI.ordinal ? UI.ordinal(o.pos) : "")}${o.total ? "" : ""}</span>` : "";
    return `<article class="lecture-card${o.cls ? " " + o.cls : ""}"${o.id ? ` data-lecture-id="${esc(o.id)}"` : ""}>
      <div class="lecture-head">
        ${pos}
        <div class="lecture-titles">
          ${posLabel ? `<div class="lecture-posrow">${posLabel}${o.of ? `<span class="lecture-of">من ${num(o.of)}</span>` : ""}</div>` : ""}
          <h3 class="lecture-title">${esc(o.title || "")}</h3>
          <div class="lecture-meta">${o.meta || ""}</div>
        </div>
      </div>
      <div class="lecture-secs">${o.sections || ""}</div>
      ${o.foot ? `<div class="lecture-foot">${o.foot}</div>` : ""}
    </article>`;
  },
  /* كارت أسئلة (امتحان) — نفس شكل كارت الدرس، بيستخدم في الامتحان الشامل */
  quiz(o) {
    o = o || {};
    const esc = UI.esc, icon = UI.icon, num = UI.num;
    const qs = (o.questions || []).filter(q => q && q.q && Array.isArray(q.opts) && q.opts.length >= 2);
    if (!qs.length) return "";
    const qid = esc(o.id || "quiz");
    return `<div class="quiz-card" data-quiz="${qid}">
      <div class="quiz-top">${icon("quiz")}<b>${esc(o.title || "امتحان")}</b><small>${num(qs.length)} أسئلة</small></div>
      <div class="quiz-qs">${qs.map((q, qi) => `
        <div class="quiz-q">
          <p>${num(qi + 1)}. ${esc(q.q)}</p>
          ${q.opts.map((op, oi) => `<label class="quiz-opt" data-o="${oi}">
            <input type="radio" name="bq-${qid}-${qi}" value="${oi}"><span>${esc(op)}</span>
          </label>`).join("")}
        </div>`).join("")}</div>
      <div class="quiz-actions">
        <button type="button" class="btn btn-primary btn-sm" data-qsubmit disabled>صحّح الإجابات</button>
        <span class="quiz-result"></span>
      </div>
    </div>`;
  },

  /* تشغيل التصحيح على أي كارت أسئلة في الصفحة */
  wireQuiz(root, questions) {
    const qs = (questions || []).filter(q => q && q.q && Array.isArray(q.opts) && q.opts.length >= 2);
    (root || document).querySelectorAll(".quiz-card").forEach(card => {
      if (card.dataset.wired) return;
      card.dataset.wired = "1";
      const btn = card.querySelector("[data-qsubmit]");
      const res = card.querySelector(".quiz-result");
      let answered = 0, right = 0;
      const total = card.querySelectorAll(".quiz-q").length;
      card.querySelectorAll(".quiz-q").forEach((qEl, qi) => {
        qEl.querySelectorAll("input").forEach(inp => {
          inp.onchange = () => {
            const correct = Number(qs[qi] && qs[qi].a) || 0;
            const picked = Number(inp.value);
            qEl.querySelectorAll(".quiz-opt").forEach((opt, oi) => {
              opt.classList.remove("is-right", "is-wrong");
              if (oi === correct) opt.classList.add("is-right");
              else if (oi === picked) opt.classList.add("is-wrong");
            });
            qEl.querySelectorAll("input").forEach(i => { i.disabled = true; });
            answered++; if (picked === correct) right++;
            if (answered >= total && btn) btn.disabled = false;
          };
        });
      });
      if (btn) btn.onclick = () => {
        btn.disabled = true;
        if (res) {
          res.textContent = "نتيجتك: " + num(right) + " من " + num(total);
          res.classList.add(right === total ? "is-full" : right >= total / 2 ? "is-half" : "is-low");
        }
      };
    });
  }

};
