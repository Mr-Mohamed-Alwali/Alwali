/* =========================================================
   الخطوط — تبويب «الخطوط» جوّه إدارة المنصة ← الموقع
   =========================================================
   بيرفع ملف الخط على Supabase Storage (باكِت fonts، ولو مش موجود
   بيرفع في media/fonts)، وبيحفظ الاختيار في site_content تحت:
     fonts.list    ← كل الخطوط المرفوعة (JSON)
     fonts.active  ← الخط المطبّق دلوقتي (JSON) — فاضي = الخط الأصلي
   و assets/js/content.js بيقرا fonts.active ويطبّقه على كل الصفحات.
   ========================================================= */
(function () {
  "use strict";

  const LIST_KEY = "fonts.list";
  const ACTIVE_KEY = "fonts.active";

  let list = [];
  let active = null;
  let busy = false;

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const kb = n => (n ? Math.max(1, Math.round(n / 1024)) + " كيلو" : "");
  const famOf = it => String(it.family || it.name || "SiteFont").replace(/["\\<>]/g, "").trim() || "SiteFont";
  const isActive = it => !!(active && active.url && it.url && active.url === it.url);

  /* هل الخط فيه حروف إنجليزي؟ بنرسم «ABab» على كانفس ونشوف في حبر ولا لأ.
     خطوط عربي بس بتبقى الحروف اللاتينية فيها فاضية — لو حطّيناها على المنصة
     كلها الإنجليزي والأرقام اللاتينية بتختفي. */
  async function latinBlank(file) {
    try {
      const face = new FontFace("ft-probe", await file.arrayBuffer());
      await face.load();
      document.fonts.add(face);
      const c = document.createElement("canvas");
      c.width = 260; c.height = 90;
      const x = c.getContext("2d");
      x.font = "56px ft-probe, monospace";
      x.fillStyle = "#000";
      x.fillText("ABab", 8, 66);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let ink = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 8) ink++;
      document.fonts.delete(face);
      return ink < 40;
    } catch (e) { return false; }
  }

  function toastMsg(msg, kind) {
    try { if (typeof window.toast === "function") return window.toast(msg, kind || "ok"); } catch (e) {}
    const el = $("ft-status");
    if (el) { el.textContent = msg; el.style.color = kind === "err" ? "var(--danger)" : ""; }
  }
  function say(msg, kind) {
    const el = $("ft-status");
    if (!el) return;
    el.textContent = msg || "";
    el.style.color = kind === "err" ? "var(--danger)" : kind === "ok" ? "var(--brand-text)" : "";
  }

  function markup() {
    return `
    <div class="card-panel">
      <div class="section-head" style="margin-bottom:14px">
        <div>
          <h2 style="font-size:1.15rem; margin:0">الخطوط</h2>
          <p style="font-size:.84rem; margin:4px 0 0">
            ارفع أي خط (ttf / otf / woff / woff2) وطبّقه على المنصة كلها بضغطة — من غير GitHub.
            «رجوع للخط الأصلي» بيرجّع خط المنصة الأساسي.
          </p>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" id="ft-pick">ارفع خط جديد</button>
          <button type="button" class="btn btn-ghost btn-sm" id="ft-reset">رجوع للخط الأصلي</button>
        </div>
      </div>
      <input type="file" id="ft-file" accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2" hidden>
      <p class="muted" id="ft-status" style="font-size:.82rem; margin:0">بيحمّل…</p>
      <p class="muted" style="font-size:.76rem; margin:8px 0 0">
        نصيحة: نسخة woff2 أخف من ttf بكتير (نص الحجم تقريبًا) وبتفتح أسرع للطلبة.
      </p>
    </div>

    <div class="card-panel" style="margin-top:16px">
      <h3 style="font-size:1rem; margin:0 0 6px">الخطوط المرفوعة</h3>
      <div id="ft-list"></div>
    </div>

    <div class="card-panel" style="margin-top:16px">
      <h3 style="font-size:1rem; margin:0 0 10px">معاينة الخط المطبّق</h3>
      <div id="ft-preview" dir="rtl">
        <div id="ft-pv-h" style="font-size:1.6rem; font-weight:700; line-height:1.45; margin:0 0 8px">منصة مستر محمد صبحي — الوالي</div>
        <p id="ft-pv-p" style="margin:0; line-height:1.95; font-size:.97rem">
          التاريخ والدراسات الاجتماعية حكاية مش حفظ. شرح مبسّط، ملازم، وامتحان بعد كل درس.
          الأرقام ١٢٣٤٥٦٧٨٩٠ — والحروف ABC abc 123.
        </p>
      </div>
    </div>`;
  }

  function renderPreview() {
    const box = $("ft-preview");
    if (!box) return;
    const stack = active && active.url
      ? '"' + famOf(active) + '","Palestine","IBM Plex Sans Arabic","Tajawal",system-ui,sans-serif'
      : '"Palestine","IBM Plex Sans Arabic","Tajawal",system-ui,sans-serif';
    let st = document.getElementById("ft-pv-face");
    if (!st) { st = document.createElement("style"); st.id = "ft-pv-face"; document.head.appendChild(st); }
    st.textContent = active && active.url
      ? '@font-face{font-family:"' + famOf(active) + '";src:url("' + active.url + '");font-weight:400;font-display:swap}'
      : "";
    box.style.fontFamily = stack;
  }

  function renderList() {
    const box = $("ft-list");
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<p class="muted" style="font-size:.86rem; margin:0">لسه مفيش خطوط مرفوعة. اضغط «ارفع خط جديد».</p>';
      return;
    }
    box.innerHTML = list.map((it, i) => `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:11px 0; border-bottom:1px solid var(--line)">
        <div style="min-width:0">
          <b style="display:block; font-size:.94rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">${esc(it.name || "خط")}</b>
          <span class="muted" style="font-size:.76rem">${esc(kb(it.size))}${it.at ? " · " + esc(String(it.at).slice(0, 10)) : ""}${it.arabicOnly ? " · عربي بس" : ""}</span>
        </div>
        <div class="btn-row" style="flex:none">
          ${isActive(it)
            ? '<span class="badge badge-active">مطبّق دلوقتي</span>'
            : `<button type="button" class="btn btn-brand btn-sm" data-apply="${i}">طبّق على المنصة</button>`}
          <button type="button" class="btn btn-ghost btn-sm" data-del="${i}">احذف</button>
        </div>
      </div>`).join("");
  }

  function render() {
    renderList();
    renderPreview();
  }

  async function load() {
    const c = await DB.content();
    try { list = JSON.parse(c[LIST_KEY] || "[]"); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    try { active = JSON.parse(c[ACTIVE_KEY] || "null"); } catch (e) { active = null; }
    if (active && !active.url) active = null;
    say(list.length ? "اختار خط وطبّقه، أو ارفع واحد جديد." : "ارفع أول خط من الزرار فوق.", "");
    render();
  }

  async function upload(file) {
    if (busy) return;
    busy = true;
    say("بيرفع… استنى شوية", "");
    try {
      const arabicOnly = await latinBlank(file);
      const up = await DB.uploadFont(file);
      const item = {
        arabicOnly: !!arabicOnly,
        name: String(file.name || "خط").replace(/\.[^.]+$/, "").slice(0, 60),
        family: "SiteFont-" + String(Date.now()).slice(-6),
        url: up.url,
        bucket: up.bucket,
        path: up.path,
        size: file.size || 0,
        at: new Date().toISOString()
      };
      list.push(item);
      await DB.saveContent({ [LIST_KEY]: JSON.stringify(list) });
      say(arabicOnly
        ? "اترفع ✅ — الخط ده عربي بس، فالإنجليزي هيفضل بخط المنصة تلقائيًا. دوس «طبّق على المنصة»."
        : "اترفع ✅ — دوس «طبّق على المنصة» عشان يظهر لكل الطلبة", "ok");
      render();
    } catch (e) {
      say("مش قادر أرفع: " + (e && e.message ? e.message : "خطأ"), "err");
    } finally {
      busy = false;
    }
  }

  async function applyAt(i) {
    const it = list[i];
    if (!it || busy) return;
    busy = true;
    say("بيطبّق…", "");
    try {
      active = { name: it.name, family: famOf(it), url: it.url, arabicOnly: !!it.arabicOnly };
      await DB.saveContent({ [ACTIVE_KEY]: JSON.stringify(active) });
      say("اتطبّق على المنصة كلها ✅ — افتح أي صفحة وشوف (Ctrl+F5 لو مش باين)", "ok");
      render();
    } catch (e) {
      active = null;
      say("مش قادر أطبّق: " + (e && e.message ? e.message : "خطأ"), "err");
    } finally { busy = false; }
  }

  async function removeAt(i) {
    const it = list[i];
    if (!it || busy) return;
    if (!confirm("تحذف الخط «" + (it.name || "") + "»؟")) return;
    busy = true;
    say("بيحذف…", "");
    try {
      await DB.deleteFontFile(it.url);
      list.splice(i, 1);
      const patch = { [LIST_KEY]: JSON.stringify(list) };
      if (isActive(it)) { active = null; patch[ACTIVE_KEY] = ""; }
      await DB.saveContent(patch);
      say("اتحذف", "ok");
      render();
    } catch (e) {
      say("مش قادر أحذف: " + (e && e.message ? e.message : "خطأ"), "err");
    } finally { busy = false; }
  }

  async function reset() {
    if (busy) return;
    busy = true;
    try {
      active = null;
      await DB.saveContent({ [ACTIVE_KEY]: "" });
      say("رجعت للخط الأصلي ✅", "ok");
      render();
    } catch (e) {
      say("مش قادر أرجع للخط الأصلي: " + (e && e.message ? e.message : "خطأ"), "err");
    } finally { busy = false; }
  }

  window.loadFontsEditor = async function () {
    const root = $("fonts-root");
    if (!root) return;
    if (!root.dataset.built) {
      root.innerHTML = markup();
      root.dataset.built = "1";
      $("ft-pick").onclick = () => $("ft-file").click();
      $("ft-file").onchange = e => {
        const f = e.target.files && e.target.files[0];
        e.target.value = "";
        if (f) upload(f);
      };
      $("ft-reset").onclick = reset;
      root.addEventListener("click", e => {
        const a = e.target.closest("[data-apply]");
        const d = e.target.closest("[data-del]");
        if (a) applyAt(Number(a.dataset.apply));
        if (d) removeAt(Number(d.dataset.del));
      });
    }
    try { await load(); }
    catch (e) { say("مش قادر أقرا الخطوط: " + (e && e.message ? e.message : "خطأ"), "err"); }
  };
})();
