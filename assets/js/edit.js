/* =========================================================
   وضع التعديل داخل الموقع (للأدمن فقط)
   ---------------------------------------------------------
   الفكرة: الأدمن بيفتح أي صفحة بـ ?edit=1 فيقدر يعدّل النصوص
   والصور في مكانها بالظبط، بدل ما يدوّر عليها في لوحة التحكم.
   - أي حد غير الأدمن: الصفحة بتفتح عادي جدًا ومفيش أي حاجة بتظهر.
   - التعديلات بتتجمع في draft، وبتتحفظ مرة واحدة على site_content.
   - كروت الكورسات والدروس بياخدوا زرار «تعديل» بيفتح نافذة
     بتحفظ على الداتابيز على طول (courses / lessons / lesson_media).
   ========================================================= */
(function () {
  const P = new URLSearchParams(location.search);
  if (P.get("edit") !== "1") return;              /* مفيش وضع تعديل من غير ?edit=1 */
  if (!window.UI || !window.DB) return;

  const SC = window.SITE_CONTENT || { groups: [], defaults: {} };
  const KEYTYPE = {};
  (SC.groups || []).forEach(g => (g.items || []).forEach(it => { KEYTYPE[it.k] = it.type || "text"; }));

  const draft = {};
  let bar = null, countEl = null, saveBtn = null;

  /* ---------- أدوات صغيرة ---------- */
  function editUrl(on) {
    const u = new URL(location.href);
    if (on) u.searchParams.set("edit", "1"); else u.searchParams.delete("edit");
    return u.toString();
  }
  function go(on) { location.href = editUrl(on); }
  function esc(s) { return UI.esc(String(s == null ? "" : s)); }

  function countText(n) {
    if (!n) return "مفيش تعديلات";
    if (n === 1) return "تعديل واحد";
    if (n === 2) return "تعديلين";
    if (n <= 10) return UI.num(n) + " تعديلات";
    return UI.num(n) + " تعديل";
  }

  function refresh() {
    const n = Object.keys(draft).length;
    if (countEl) countEl.textContent = countText(n);
    if (saveBtn) { saveBtn.disabled = !n; saveBtn.textContent = "حفظ"; }
  }

  /* ---------- تعديل نص في مكانه ---------- */
  function startEdit(el) {
    if (el.dataset.editing) return;
    const key = el.getAttribute("data-edit");
    const original = el.textContent.replace(/\s+/g, " ").trim();
    const prev = draft[key] != null ? draft[key] : original;
    const area = KEYTYPE[key] === "area" || ["P", "DIV", "LI"].indexOf(el.tagName) > -1;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);

    const box = document.createElement(area ? "textarea" : "input");
    box.className = "edit-input";
    box.value = prev;
    box.setAttribute("dir", "rtl");
    box.style.left = Math.max(6, r.left) + "px";
    box.style.top = Math.max(6, r.top) + "px";
    box.style.width = Math.max(r.width, 160) + "px";
    box.style.height = (area ? Math.max(r.height, 64) : Math.max(r.height, 36)) + "px";
    box.style.font = cs.font || (cs.fontSize + " " + cs.fontFamily);
    document.body.appendChild(box);
    el.dataset.editing = "1";
    box.focus();
    if (box.select) box.select();

    let closed = false;
    function close(commit) {
      if (closed) return;
      closed = true;
      if (commit) {
        const v = box.value.replace(/[ \t]+/g, " ").trim();
        el.textContent = v;
        if (v && v !== original) draft[key] = v; else delete draft[key];
        refresh();
      }
      box.remove();
      delete el.dataset.editing;
    }
    box.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); close(false); }
      else if (e.key === "Enter" && (!area || e.ctrlKey || e.metaKey)) { e.preventDefault(); close(true); }
    });
    box.addEventListener("blur", () => close(true));
  }

  /* ---------- تعديل صورة في مكانها ---------- */
  function pickImage(el) {
    const key = el.getAttribute("data-edit-src");
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = "image/*";
    inp.addEventListener("change", async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      UI.toast("بيرفع الصورة…");
      try {
        const url = await DB.admin.uploadImage(f);
        el.setAttribute("src", url);
        draft[key] = url;
        refresh();
        UI.toast("الصورة اتغيرت — دوس «حفظ»");
      } catch (err) {
        UI.toast(err.message || "مش قادر أرفع الصورة", "err");
      }
    });
    inp.click();
  }

  /* ---------- الشريط الثابت ---------- */
  function buildBar() {
    bar = document.createElement("div");
    bar.className = "edit-bar";
    bar.innerHTML =
      '<div class="edit-bar-in">' +
        '<span class="edit-bar-tag">' + UI.icon("edit") + " وضع التعديل</span>" +
        '<span class="edit-bar-count" id="edit-count">مفيش تعديلات</span>' +
        '<button type="button" class="btn btn-primary btn-sm" id="edit-save">حفظ</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="edit-exit">خروج من التعديل</button>' +
      "</div>";
    document.body.appendChild(bar);
    countEl = bar.querySelector("#edit-count");
    saveBtn = bar.querySelector("#edit-save");
    saveBtn.addEventListener("click", save);
    bar.querySelector("#edit-exit").addEventListener("click", () => go(false));
    refresh();
  }

  async function save() {
    const keys = Object.keys(draft);
    if (!keys.length) return;
    saveBtn.disabled = true;
    saveBtn.textContent = "بيحفظ…";
    try {
      await DB.admin.saveContent(draft);
      sessionStorage.setItem("edit_saved", String(keys.length));
      go(true);
    } catch (e) {
      UI.toast(e.message || "مش قادر أحفظ، جرب تاني", "err");
      saveBtn.disabled = false;
      saveBtn.textContent = "حفظ";
    }
  }

  /* ---------- نافذة عامة ---------- */
  function openModal(title, bodyHtml) {
    const wrap = document.createElement("div");
    wrap.className = "edit-modal";
    wrap.innerHTML =
      '<div class="edit-modal-card" role="dialog" aria-modal="true">' +
        '<div class="edit-modal-head"><h3>' + esc(title) + "</h3>" +
        '<button type="button" class="mini-btn" data-close>' + UI.icon("close") + "</button></div>" +
        '<div class="edit-modal-body">' + bodyHtml + "</div>" +
      "</div>";
    document.body.appendChild(wrap);
    const close = () => wrap.remove();
    wrap.querySelector("[data-close]").addEventListener("click", close);
    wrap.addEventListener("click", e => { if (e.target === wrap) close(); });
    document.addEventListener("keydown", function onEsc(e) {
      if (e.key === "Escape") { close(); document.removeEventListener("keydown", onEsc); }
    });
    return { wrap, close, q: s => wrap.querySelector(s) };
  }

  /* ---------- تعديل كورس ---------- */
  async function openCourse(id) {
    let c;
    try { c = await DB.getCourse(id); } catch (e) { UI.toast("مش قادر أجيب الكورس", "err"); return; }
    if (!c) return;
    const stages = [["primary", "ابتدائي"], ["prep", "إعدادي"], ["secondary", "ثانوي"]];
    const m = openModal("تعديل الكورس", 
      '<form class="edit-form">' +
        '<div class="field"><label>اسم الكورس</label><input class="input" name="title" required value="' + esc(c.title) + '"></div>' +
        '<div class="form-row">' +
          '<div class="field"><label>السعر (جنيه)</label><input class="input" name="price" type="number" min="0" step="1" value="' + esc(c.price) + '"></div>' +
          '<div class="field"><label>السعر القديم (اختياري)</label><input class="input" name="old_price" type="number" min="0" step="1" value="' + esc(c.old_price || 0) + '"></div>' +
        "</div>" +
        '<div class="field"><label>المرحلة</label><select class="select" name="stage">' +
          stages.map(s => '<option value="' + s[0] + '"' + (c.stage === s[0] ? " selected" : "") + ">" + s[1] + "</option>").join("") +
        "</select></div>" +
        '<div class="field"><label>صورة الغلاف</label>' +
          '<div class="edit-cover">' +
            '<img id="edit-cover-img" src="' + esc(c.cover_url || "") + '" alt=""' + (c.cover_url ? "" : ' style="display:none"') + ">" +
            '<label class="mini-btn" style="cursor:pointer; margin:0">اختار صورة<input type="file" accept="image/*" id="edit-cover-file" style="display:none"></label>' +
            '<button type="button" class="mini-btn danger" id="edit-cover-clear"' + (c.cover_url ? "" : ' style="display:none"') + ">شيل الصورة</button>" +
          "</div>" +
          '<div class="muted" style="font-size:.78rem; margin-top:6px">لو سبتها فاضية، الموقع هيعمل غلاف تلقائي بلون الكورس.</div>' +
        "</div>" +
        '<label class="edit-check"><input type="checkbox" name="is_published"' + (c.is_published ? " checked" : "") + "> منشور (بيبان للطلبة)</label>" +
        '<div class="btn-row" style="margin-top:16px">' +
          '<button class="btn btn-primary btn-block" type="submit">حفظ الكورس</button>' +
          '<button class="btn btn-ghost" type="button" data-close>إلغاء</button>' +
        "</div>" +
      "</form>");

    let cover = c.cover_url || "";
    const img = m.q("#edit-cover-img"), clr = m.q("#edit-cover-clear");
    m.q("#edit-cover-file").addEventListener("change", async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      UI.toast("بيرفع الغلاف…");
      try {
        cover = await DB.admin.uploadImage(f);
        img.src = cover; img.style.display = "";
        clr.style.display = "";
      } catch (err) { UI.toast(err.message || "مش قادر أرفع الصورة", "err"); }
    });
    clr.addEventListener("click", () => { cover = ""; img.style.display = "none"; clr.style.display = "none"; });

    m.q("form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target, btn = f.querySelector('[type="submit"]');
      btn.disabled = true; btn.textContent = "بيحفظ…";
      try {
        await DB.admin.saveCourse({
          id: c.id,
          title: f.title.value.trim(),
          description: c.description || "",
          stage: f.stage.value,
          price: Number(f.price.value) || 0,
          old_price: Number(f.old_price.value) || 0,
          cover_url: cover || null,
          is_featured: !!c.is_featured,
          is_published: f.is_published.checked
        });
        sessionStorage.setItem("edit_saved", "1");
        go(true);
      } catch (err) {
        UI.toast(err.message || "مش قادر أحفظ الكورس", "err");
        btn.disabled = false; btn.textContent = "حفظ الكورس";
      }
    });
  }

  /* ---------- تعديل درس ---------- */
  async function openLesson(id) {
    let l;
    try { l = await DB.getLesson(id); } catch (e) { UI.toast("مش قادر أجيب الدرس", "err"); return; }
    if (!l) return;
    const media = (l.lesson_media && l.lesson_media[0]) || {};
    const m = openModal("تعديل الدرس",
      '<form class="edit-form">' +
        '<div class="field"><label>اسم الدرس</label><input class="input" name="title" required value="' + esc(l.title) + '"></div>' +
        '<div class="field"><label>وصف قصير (اختياري)</label><textarea class="input" name="description" rows="2">' + esc(l.description || "") + "</textarea></div>" +
        '<div class="form-row">' +
          '<div class="field"><label>المدة (دقيقة)</label><input class="input" name="duration_minutes" type="number" min="0" value="' + esc(l.duration_minutes || 0) + '"></div>' +
          '<div class="field"><label>الترتيب</label><input class="input" name="sort" type="number" min="1" value="' + esc(l.sort || 1) + '"></div>' +
        "</div>" +
        '<div class="field"><label>لينك فيديو يوتيوب (Unlisted)</label><input class="input" name="youtube_url" dir="ltr" placeholder="https://youtu.be/…" value="' + esc(media.youtube_url || "") + '"></div>' +
        '<div class="field"><label>لينك ملزمة PDF (اختياري)</label><input class="input" name="pdf_url" dir="ltr" placeholder="https://…pdf" value="' + esc(media.pdf_url || "") + '"></div>' +
        '<label class="edit-check"><input type="checkbox" name="is_free"' + (l.is_free ? " checked" : "") + "> درس مجاني (يفتح قبل الاشتراك)</label>" +
        '<div class="btn-row" style="margin-top:16px">' +
          '<button class="btn btn-primary btn-block" type="submit">حفظ الدرس</button>' +
          '<button class="btn btn-ghost" type="button" data-close>إلغاء</button>' +
        "</div>" +
      "</form>");

    m.q("form").addEventListener("submit", async e => {
      e.preventDefault();
      const f = e.target, btn = f.querySelector('[type="submit"]');
      btn.disabled = true; btn.textContent = "بيحفظ…";
      try {
        await DB.admin.saveLesson({
          id: l.id, course_id: l.course_id,
          title: f.title.value.trim(),
          description: f.description.value.trim(),
          duration_minutes: Number(f.duration_minutes.value) || 0,
          sort: Number(f.sort.value) || 1,
          is_free: f.is_free.checked,
          youtube_url: f.youtube_url.value.trim(),
          pdf_url: f.pdf_url.value.trim()
        });
        sessionStorage.setItem("edit_saved", "1");
        go(true);
      } catch (err) {
        UI.toast(err.message || "مش قادر أحفظ الدرس", "err");
        btn.disabled = false; btn.textContent = "حفظ الدرس";
      }
    });

    /* عناصر الدرس تحت بيانات الدرس */
    const bodyEl = m.wrap.querySelector(".edit-modal-body");
    if (bodyEl) bodyEl.appendChild(itemsEditor(l.id));
  }

  /* ---------- محرر عناصر الدرس (٤ أقسام) ---------- */
  const L_SECS = [
    { k: "explain", label: "الشرح" },
    { k: "practice", label: "التطبيق التفاعلي" },
    { k: "homework", label: "تسليم الواجب" },
    { k: "exam", label: "الامتحان" }
  ];
  const L_KINDS = [["video", "فيديو"], ["file", "ملف"], ["link", "لينك"], ["quiz", "اختبار"]];

  /* أسئلة الاختبار: كل سطر = سؤال | اختيار | اختيار | رقم الاختيار الصح (يبدأ من ١) */
  function parseQs(text) {
    return String(text || "").split("\n").map(l => l.trim()).filter(Boolean).map(l => {
      const parts = l.split("|").map(x => x.trim()).filter(Boolean);
      const q = parts.shift() || "";
      let a = 0;
      if (parts.length > 2 && /^\d+$/.test(parts[parts.length - 1])) a = Number(parts.pop()) - 1;
      if (a < 0 || a >= parts.length) a = 0;
      return { q, opts: parts, a };
    }).filter(x => x.q && x.opts.length >= 2);
  }
  function qsToText(qs) {
    return (Array.isArray(qs) ? qs : []).map(x => [x.q].concat(x.opts || [], [Number(x.a || 0) + 1]).join(" | ")).join("\n");
  }

  function itemsEditor(lessonId) {
    const box = document.createElement("div");
    box.className = "edit-items";
    box.innerHTML = '<div class="edit-items-head">عناصر الدرس <small>الأربع أقسام</small></div><div class="edit-items-body">بيحمّل…</div>';
    const body = box.querySelector(".edit-items-body");

    async function render() {
      let items = [];
      try { items = await DB.admin.itemsOfLesson(lessonId); }
      catch (e) { body.innerHTML = '<div class="muted">مش قادر أجيب العناصر: ' + esc(e.message || "") + "</div>"; return; }

      body.innerHTML = L_SECS.map(sec => {
        const list = items.filter(i => i.section === sec.k).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        const rows = list.map((it, idx) => `
          <div class="edit-item-row">
            <span class="ei-t">${esc(it.title)}</span>
            <span class="ei-k">${esc((L_KINDS.find(k => k[0] === it.kind) || ["", it.kind])[1])}</span>
            <span class="ei-acts">
              <button type="button" class="mini-btn" data-up="${esc(it.id)}" ${idx === 0 ? "disabled" : ""} title="فوق">↑</button>
              <button type="button" class="mini-btn" data-down="${esc(it.id)}" ${idx === list.length - 1 ? "disabled" : ""} title="تحت">↓</button>
              <button type="button" class="mini-btn" data-ei="${esc(it.id)}">تعديل</button>
              <button type="button" class="mini-btn danger" data-del="${esc(it.id)}">حذف</button>
            </span>
          </div>`).join("");
        return `<div class="edit-sec" data-sec="${sec.k}">
          <div class="edit-sec-head">
            <b>${esc(sec.label)}</b>
            <button type="button" class="mini-btn" data-add="${sec.k}">+ أضف عنصر</button>
          </div>
          <div class="edit-sec-body">${rows || '<div class="ei-empty">مفيش عناصر في القسم ده.</div>'}</div>
        </div>`;
      }).join("");

      body.querySelectorAll("[data-add]").forEach(b => b.onclick = () => openForm(b.closest(".edit-sec"), b.dataset.add, null, items));
      body.querySelectorAll("[data-ei]").forEach(b => b.onclick = () => {
        const it = items.find(x => x.id === b.dataset.ei);
        openForm(b.closest(".edit-sec"), it.section, it, items);
      });
      body.querySelectorAll("[data-del]").forEach(b => b.onclick = async () => {
        if (!confirm("حذف العنصر ده؟")) return;
        try { await DB.admin.deleteItem(b.dataset.del); render(); }
        catch (e) { UI.toast(e.message || "مش قادر أحذف", "err"); }
      });
      body.querySelectorAll("[data-up],[data-down]").forEach(b => b.onclick = async () => {
        const id = b.dataset.up || b.dataset.down;
        const dir = b.dataset.up ? -1 : 1;
        const it = items.find(x => x.id === id);
        const sibs = items.filter(x => x.section === it.section).sort((a, c) => (a.sort_order || 0) - (c.sort_order || 0));
        const i = sibs.findIndex(x => x.id === id);
        const j = i + dir;
        if (j < 0 || j >= sibs.length) return;
        try {
          await DB.admin.saveItem(Object.assign({}, sibs[i], { sort_order: j + 1 }));
          await DB.admin.saveItem(Object.assign({}, sibs[j], { sort_order: i + 1 }));
          render();
        } catch (e) { UI.toast(e.message || "مش قادر أرتّب", "err"); }
      });
    }

    function openForm(secEl, section, item, items) {
      const old = secEl.querySelector(".edit-item-form");
      if (old) old.remove();
      const form = document.createElement("form");
      form.className = "edit-item-form";
      form.innerHTML =
        '<input class="input" name="title" placeholder="عنوان العنصر (مثال: شرح الدرس)" value="' + esc(item ? item.title : "") + '" required>' +
        '<select class="select" name="kind">' + L_KINDS.map(k => '<option value="' + k[0] + '"' + (item && item.kind === k[0] ? " selected" : "") + ">" + k[1] + "</option>").join("") + "</select>" +
        '<input class="input" name="url" dir="ltr" placeholder="https://… (لينك الفيديو أو الملف)" value="' + esc(item ? item.url : "") + '">' +
        '<textarea class="textarea" name="questions" rows="5" style="display:none" placeholder="كل سطر سؤال: السؤال | اختيار | اختيار | رقم الصح&#10;مثال: عاصمة مصر هي | القاهرة | أسوان | 1"></textarea>' +
        '<div class="edit-item-form-row">' +
          '<label class="mini-btn" style="cursor:pointer;margin:0">ارفع ملف<input type="file" name="file" style="display:none"></label>' +
          '<button class="btn btn-primary btn-sm" type="submit">حفظ العنصر</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-cancel>إلغاء</button>' +
        "</div>";
      secEl.appendChild(form);
      const qsEl = form.querySelector('[name="questions"]');
      qsEl.value = qsToText(item && item.questions);
      const syncKind = () => { qsEl.style.display = form.kind.value === "quiz" ? "" : "none"; };
      form.kind.onchange = syncKind;
      syncKind();
      form.querySelector("[data-cancel]").onclick = () => form.remove();
      form.querySelector('[name="file"]').onchange = async e => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const lbl = form.querySelector("label.mini-btn");
        lbl.textContent = "بيرفع…";
        try {
          const url = await DB.admin.uploadFile(f, "lesson-files");
          form.url.value = url;
          lbl.textContent = "تم الرفع ✓";
        } catch (err) { UI.toast(err.message || "مش قادر أرفع الملف", "err"); lbl.textContent = "ارفع ملف"; }
      };
      form.onsubmit = async e => {
        e.preventDefault();
        const title = form.title.value.trim();
        const url = form.url.value.trim();
        const kind = form.kind.value;
        const qs = kind === "quiz" ? parseQs(qsEl.value) : null;
        if (!title) return UI.toast("اكتب عنوان العنصر", "err");
        if (!url && !(qs && qs.length)) return UI.toast("حط لينك أو ارفع ملف — أو اكتب أسئلة الاختبار", "err");
        if (kind === "quiz" && qsEl.value.trim() && !qs.length) return UI.toast("صيغة الأسئلة مش مفهومة — كل سطر: السؤال | اختيار | اختيار | رقم الصح", "err");
        const btn = form.querySelector('[type="submit"]');
        btn.disabled = true; btn.textContent = "بيحفظ…";
        try {
          const sameSec = items.filter(x => x.section === section);
          const sort = item ? (item.sort_order || 1) : sameSec.length + 1;
          const payload = {
            id: item ? item.id : null, lesson_id: lessonId, section,
            title, kind, url, sort_order: sort
          };
          if (kind === "quiz") payload.questions = qs;
          await DB.admin.saveItem(payload);
          render();
        } catch (err) {
          UI.toast(err.message || "مش قادر أحفظ العنصر", "err");
          btn.disabled = false; btn.textContent = "حفظ العنصر";
        }
      };
      form.title.focus();
    }

    render();
    return box;
  }

  /* ---------- أزرار «تعديل» على الكروت والدروس ---------- */
  function chip(text, cls) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "edit-chip " + (cls || "");
    b.textContent = text;
    return b;
  }

  function decorate() {
    /* كروت الكورسات */
    document.querySelectorAll(".course-card").forEach(card => {
      if (card.querySelector(":scope > .edit-chip")) return;
      let id = card.getAttribute("data-course-id");
      if (!id) {
        const a = card.querySelector('a[href*="course.html?id="]');
        if (a) id = (a.getAttribute("href").split("id=")[1] || "").split("&")[0];
      }
      if (!id) return;
      const b = chip("تعديل الكورس");
      b.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); openCourse(id); });
      card.appendChild(b);
    });

    /* صفحة الكورس: زرار تعديل الكورس جنب العنوان */
    const titleEl = document.getElementById("title");
    const courseId = UI.param("id");
    const loaded = document.getElementById("crumb-title") && document.getElementById("crumb-title").textContent.trim();
    if (titleEl && courseId && loaded && /course\.html$/.test(location.pathname)) {
      if (!document.getElementById("edit-course-btn")) {
        const b = chip("تعديل الكورس");
        b.id = "edit-course-btn";
        b.addEventListener("click", ev => { ev.preventDefault(); openCourse(courseId); });
        titleEl.parentNode.insertBefore(b, titleEl.nextSibling);
      }
    }

    /* صفوف الدروس */
    document.querySelectorAll("[data-lesson-id]").forEach(row => {
      if (row.querySelector(".edit-chip")) return;
      const b = chip("تعديل");
      b.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); openLesson(row.getAttribute("data-lesson-id")); });
      row.appendChild(b);
    });
  }

  function watch() {
    let tm = null;
    const run = () => { tm = null; decorate(); };
    new MutationObserver(() => { if (tm) return; tm = setTimeout(run, 120); })
      .observe(document.body, { childList: true, subtree: true });
    decorate();
    setTimeout(decorate, 600);
    setTimeout(decorate, 1500);
  }

  /* ---------- التشغيل ---------- */
  async function init() {
    if (!DB.isAdmin()) return;          /* مش أدمن → الصفحة عادية ومفيش أي حاجة */
    document.body.classList.add("edit-mode");
    buildBar();
    watch();

    /* كليكات التعديل — بالـcapture عشان الروابط متفتحش */
    document.addEventListener("click", e => {
      if (e.target.closest(".edit-bar") || e.target.closest(".edit-modal") || e.target.closest(".edit-chip")) return;
      const img = e.target.closest("[data-edit-src]");
      if (img) { e.preventDefault(); e.stopPropagation(); pickImage(img); return; }
      const el = e.target.closest("[data-edit]");
      if (el && !el.dataset.editing) {
        if ((e.ctrlKey || e.metaKey) && el.closest("a")) return;   /* Ctrl/Cmd + كليك = يفتح اللينك عادي */
        e.preventDefault(); e.stopPropagation(); startEdit(el);
      }
    }, true);

    const saved = sessionStorage.getItem("edit_saved");
    if (saved) {
      sessionStorage.removeItem("edit_saved");
      UI.toast(saved === "1" ? "تم الحفظ" : "اتحفظت " + UI.num(Number(saved)) + " تعديل");
    }
  }

  /* نستنى UI.boot بتاعة الصفحة تخلص (بعد ما البروفايل والمحتوى يتحمّلوا) */
  const boot = UI.boot;
  UI.boot = async function (opts) {
    const r = await boot.call(UI, opts);
    try { await init(); } catch (err) { console.error("[edit]", err); }
    return r;
  };
})();
