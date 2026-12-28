/* =========================================================
   دعم المنصة — زر ثابت + بانل
   الطالب بيكتب اسمه وموبايله ونوع المشكلة، وبعدها بيكلم الأدمن
   في نفس البانل. الرسائل بتتحفظ، وبيشوف ردود الأدمن وعدّاد الجديد.
   ========================================================= */
(function () {
  "use strict";
  if (!window.DB) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let panel = null, thread = null, poll = null;

  function problems() {
    const raw = (window.UI && UI.t("support.problems")) || "مشكلة في الاشتراك, مشكلة في الفيديو, مشكلة في الامتحان, مشكلة في الحساب, حاجة تانية";
    return raw.split(",").map(s => s.trim()).filter(Boolean);
  }

  function build() {
    if (panel) return panel;
    const wrap = document.createElement("div");
    wrap.className = "sup-wrap";
    wrap.innerHTML = `
      <button class="sup-fab" id="sup-fab" aria-label="دعم المنصة"><span class="sup-dot hide" id="sup-dot"></span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.3-.6L3 21l1.7-4.4A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/></svg>
      </button>
      <div class="sup-panel hide" id="sup-panel">
        <div class="sup-head">
          <div>
            <b>دعم المنصة</b>
            <span>هنرد عليك في أقرب وقت</span>
          </div>
          <button class="sup-x" id="sup-close" aria-label="قفل">×</button>
        </div>
        <div class="sup-body" id="sup-body"></div>
      </div>`;
    document.body.appendChild(wrap);
    panel = wrap;
    wrap.querySelector("#sup-fab").onclick = () => { wrap.querySelector("#sup-panel").classList.toggle("hide"); if (!wrap.querySelector("#sup-panel").classList.contains("hide")) openPanel(); };
    wrap.querySelector("#sup-close").onclick = () => wrap.querySelector("#sup-panel").classList.add("hide");
    return wrap;
  }

  /* فتح بانل الدعم من برّه (زرار «كلم دعم المنصة» في الأسئلة الشائعة) */
  window.SUPPORT = {
    open: function () {
      const wrap = build();
      wrap.querySelector("#sup-panel").classList.remove("hide");
      openPanel();
    }
  };

  function formHTML(me) {
    return `
      <p class="sup-lead">اكتب اسمك ورقم موبايلك اللي مسجل على المنصة عشان نعرف نساعدك.</p>
      <div class="field"><label>الاسم</label><input class="input" id="sup-name" value="${esc(me ? me.full_name : "")}" placeholder="اسمك"></div>
      <div class="field"><label>رقم الموبايل</label><input class="input" id="sup-phone" dir="ltr" inputmode="tel" value="${esc(me ? me.phone : "")}" placeholder="01xxxxxxxxx"></div>
      <div class="field"><label>مشكلتك في إيه؟</label>
        <select class="select" id="sup-problem">${problems().map(p => `<option>${esc(p)}</option>`).join("")}</select>
      </div>
      <button class="btn btn-brand btn-block" id="sup-start">يلا نبدأ</button>
      <div class="form-msg" id="sup-msg"></div>`;
  }

  function threadHTML(t) {
    const closed = t.status === "closed";
    return `
      <div class="sup-thread" id="sup-thread">
        ${(t.messages || []).map(m => `<div class="sup-msg ${m.from_admin ? "is-admin" : "is-me"}"><span>${esc(m.body)}</span></div>`).join("") || `<div class="sup-empty">لسه مفيش رسائل — اكتب مشكلتك تحت.</div>`}
      </div>
      ${closed ? `<div class="sup-closed">المحادثة اتقفلت. لو محتاج حاجة تانية ابدأ محادثة جديدة.</div>` : `
      <div class="sup-input">
        <input class="input" id="sup-text" placeholder="اكتب رسالتك…" autocomplete="off">
        <button class="btn btn-brand" id="sup-send">إرسال</button>
      </div>`}`;
  }

  async function openPanel() {
    const box = panel.querySelector("#sup-body");
    const me = window.DB.me ? DB.me() : null;
    if (!me) {
      box.innerHTML = `<p class="sup-lead">سجّل دخول الأول عشان تقدر تكلم الدعم وتحتفظ بالمحادثة.</p>
        <a class="btn btn-brand btn-block" href="login.html">تسجيل الدخول</a>`;
      return;
    }
    box.innerHTML = `<div class="sup-loading">بيحمّل…</div>`;
    try {
      thread = await DB.support.mine();
    } catch (e) { thread = null; }
    if (!thread) { box.innerHTML = formHTML(me); wireForm(); return; }
    box.innerHTML = threadHTML(thread);
    wireThread();
    if (thread.student_unread) DB.support.markRead(thread.id, "student").catch(() => {});
    if (!poll) poll = setInterval(async () => {
      if (!thread || panel.querySelector("#sup-panel").classList.contains("hide")) return;
      try { const t = await DB.support.thread(thread.id); if (t && (t.messages || []).length !== (thread.messages || []).length) { thread = t; const b = panel.querySelector("#sup-body"); if (b) { b.innerHTML = threadHTML(t); wireThread(); } } } catch (e) {}
    }, 12000);
  }

  function wireForm() {
    const box = panel.querySelector("#sup-body");
    box.querySelector("#sup-start").onclick = async () => {
      const name = box.querySelector("#sup-name").value.trim();
      const phone = box.querySelector("#sup-phone").value.trim();
      const problem = box.querySelector("#sup-problem").value;
      const msg = box.querySelector("#sup-msg");
      if (!name || phone.length < 8) { msg.textContent = "اكتب اسمك ورقم موبايل صح."; msg.className = "form-msg err"; return; }
      try {
        const id = await DB.support.start({ name, phone, problem, message: problem });
        thread = await DB.support.thread(id);
        box.innerHTML = threadHTML(thread); wireThread();
      } catch (e) { msg.textContent = e.message || "حصلت مشكلة"; msg.className = "form-msg err"; }
    };
  }

  function wireThread() {
    const box = panel.querySelector("#sup-body");
    const send = box.querySelector("#sup-send");
    if (!send) return;
    const doSend = async () => {
      const inp = box.querySelector("#sup-text");
      const text = inp.value.trim();
      if (!text) return;
      inp.value = "";
      try {
        await DB.support.send(thread.id, text, false);
        thread = await DB.support.thread(thread.id);
        box.innerHTML = threadHTML(thread); wireThread();
        const th = box.querySelector("#sup-thread"); if (th) th.scrollTop = th.scrollHeight;
      } catch (e) { /* تجاهل */ }
    };
    send.onclick = doSend;
    box.querySelector("#sup-text").onkeydown = e => { if (e.key === "Enter") doSend(); };
  }

  /* نقطة إشعار لو في رد جديد من الأدمن */
  async function checkUnread() {
    try {
      if (!window.DB || !DB.me || !DB.me()) return;
      const t = await DB.support.mine();
      const dot = document.getElementById("sup-dot");
      if (!dot) return;
      if (t && t.student_unread > 0) dot.classList.remove("hide"); else dot.classList.add("hide");
    } catch (e) {}
  }
  setTimeout(checkUnread, 2500);
  setInterval(checkUnread, 30000);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
  window.Support = { open() { build(); panel.querySelector("#sup-panel").classList.remove("hide"); openPanel(); } };
})();
