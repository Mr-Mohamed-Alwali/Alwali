/* =========================================================
   لوحة ولي الأمر — عرض بسيط: امتحانات · واجب · دروس
   بتستخدمها صفحة الطالب (dashboard) وصفحة اللينك (parent.html)
   ========================================================= */
(function () {
  "use strict";
  const esc = s => (window.UI && UI.esc) ? UI.esc(s) : String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const d = v => v ? new Date(v).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }) : "";

  const STATE = {
    pass:    { t: "نجح",                c: "is-ok" },
    fail:    { t: "مجابش الدرجة",        c: "is-bad" },
    none:    { t: "لسه متعملش",          c: "is-idle" },
    done:    { t: "سلّم",                c: "is-ok" },
    missing: { t: "ناقص",                c: "is-bad" },
    watched: { t: "شافه",                c: "is-ok" },
    opened:  { t: "فتحه ولسه مكمّلش",    c: "is-mid" },
    notopen: { t: "مافتحوش",             c: "is-idle" }
  };

  function block(title, hint, items, emptyText) {
    return `
      <div class="pv-block">
        <div class="pv-head"><h3>${esc(title)}</h3><span class="pv-hint">${esc(hint)}</span></div>
        ${items.length ? `<div class="pv-list">${items.join("")}</div>`
                       : `<div class="pv-empty">${esc(emptyText)}</div>`}
      </div>`;
  }

  function row(name, sub, state) {
    const st = STATE[state] || STATE.none;
    return `<div class="pv-row">
      <span class="pv-dot ${st.c}"></span>
      <span class="pv-name">${esc(name)}</span>
      ${sub ? `<span class="pv-sub">${esc(sub)}</span>` : ""}
      <span class="pv-state ${st.c}">${st.t}</span>
    </div>`;
  }

  function summaryHTML(data) {
    const exams = data.exams || [], hw = data.homework || [], lessons = data.lessons || [];
    const watched = lessons.filter(l => l.state === "done").length;
    const taken = exams.filter(e => e.done);
    const passed = taken.filter(e => e.pass).length;
    const hwDone = hw.filter(h => h.done).length;
    const pct = taken.length
      ? Math.round(taken.reduce((a, e) => a + (e.total ? (e.score || 0) / e.total : 0), 0) / taken.length * 100)
      : null;
    const overall = pct == null
      ? (watched || hwDone ? "بدأ يتحرك — لسه مفيش امتحانات" : "لسه مبدأش")
      : pct >= 85 ? "مستواه ممتاز"
      : pct >= 70 ? "مستواه جيد"
      : pct >= 50 ? "مستواه مقبول — محتاج متابعة"
      : "محتاج يذاكر أكتر";

    return `
      <div class="pv-top">
        <div class="pv-overall is-${pct == null ? "idle" : pct >= 70 ? "ok" : pct >= 50 ? "mid" : "bad"}">
          <b>${esc(overall)}</b>
          <span>متوسط الامتحانات: ${pct == null ? "—" : UI.num(pct) + "%"}</span>
        </div>
        <div class="pv-sum">
          <div><b>${UI.num(passed)} / ${UI.num(taken.length)}</b><span>امتحانات نجح فيها</span></div>
          <div><b>${UI.num(hwDone)} / ${UI.num(hw.length)}</b><span>واجبات سلّمها</span></div>
          <div><b>${UI.num(watched)} / ${UI.num(lessons.length)}</b><span>دروس خلّصها</span></div>
        </div>
      </div>`;
  }

  function detailHTML(data) {
    const exams = data.exams || [], hw = data.homework || [], lessons = data.lessons || [];
    const examRows = exams.map(e => {
      const state = !e.done ? "none" : (e.pass ? "pass" : "fail");
      const score = (e.done && e.score != null) ? ` — ${UI.num(e.score)}/${UI.num(e.total)}` : "";
      return row(e.title, (e.course || "") + score, state);
    });
    const hwRows = hw.map(h => row(h.title, h.course || "", h.done ? "done" : "missing"));
    const lessonRows = lessons.map(l => row(l.title, l.course || "",
      l.state === "done" ? "watched" : (l.state === "opened" ? "opened" : "notopen")));

    return block("الامتحانات", "الدرجة والنتيجة", examRows, "مفيش امتحانات مفتوحة لسه.") +
           block("الواجب", "سلّم ولا لسه", hwRows, "مفيش واجبات لسه.") +
           block("الدروس", "شافها ولا لأ", lessonRows, "مفيش دروس لسه.");
  }

  const link = (t, page) => page + "?t=" + encodeURIComponent(t);

  /* opts: { token, full } — full = صفحة التفاصيل المستقلة */
  function render(box, data, opts) {
    if (!box) return;
    opts = opts || {};
    if (!data || data.ok !== true) {
      box.innerHTML = `<div class="empty">اللينك ده مش شغال — اتأكد من الكود اللي بعتهولك المستر.</div>`;
      return;
    }
    const tok = opts.token || "";

    if (opts.full) {
      box.innerHTML = `
        ${summaryHTML(data)}
        <div class="pv-back">
          <a href="${tok ? link(tok, "parent.html") : "parent.html"}">‹ رجوع لصفحة الطالب</a>
        </div>
        <h2 class="pv-title">التفاصيل كلها</h2>
        ${detailHTML(data)}`;
      return;
    }

    box.innerHTML = `
      ${summaryHTML(data)}
      ${tok ? `<a class="pv-more" href="${link(tok, "parent-details.html")}">لو عايز تعرف التفاصيل<span class="pv-more-arrow">‹</span></a>` : ""}`;
  }

  window.ParentView = { render, detailHTML, summaryHTML };
})();
