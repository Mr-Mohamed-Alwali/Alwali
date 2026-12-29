/* =========================================================
   منطق شاشات الدخول والتسجيل
   الصفحة اللي بتستعمله بتحدد نفسها من data-auth في الـbody:
     data-auth="login"  → شاشة الاختيار + الدخول
     data-auth="signup" → تسجيل طالب (٣ خطوات) + تسجيل كادمن + حالة الانتظار
   ========================================================= */
(function () {
  "use strict";

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const NAME_MAX = 20;
  const AR_ONLY = /^[\u0600-\u06FF\s'’\-]+$/;
  const LATIN = /[A-Za-z]/;

  const GOVS = ["القاهرة","الجيزة","الإسكندرية","الدقهلية","الشرقية","المنوفية","القليوبية","البحيرة",
    "الغربية","بورسعيد","دمياط","الإسماعيلية","السويس","كفر الشيخ","الفيوم","بني سويف","المنيا",
    "أسيوط","سوهاج","قنا","الأقصر","أسوان","البحر الأحمر","الوادي الجديد","مطروح","شمال سيناء","جنوب سيناء"];
  const SYSTEMS = ["عام", "أزهر", "لغات"];

  const esc = t => String(t == null ? "" : t).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = n => String(n).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

  /* ---------- أدوات الحقول ---------- */
  function fieldOf(el) { return el.closest(".field"); }
  function bad(el, text) {
    const f = fieldOf(el); if (!f) return;
    f.classList.add("is-bad");
    const span = f.querySelector(".f-err span");
    if (span && text) span.textContent = text;
  }
  function good(el) { const f = fieldOf(el); if (f) f.classList.remove("is-bad"); }
  function msg(text, kind) {
    const box = $("#msg");
    if (!box) return;
    box.textContent = text || "";
    box.className = text ? "form-msg is-" + (kind || "error") : "form-msg";
  }

  /* اسم بالعربي: ممنوع إنجليزي، ٢ لـ٢٠ حرف */
  function checkName(el, opts) {
    opts = opts || {};
    const v = String(el.value || "").trim();
    if (LATIN.test(v)) { bad(el, "اكتب بالعربي فقط – مينفعش إنجليزي"); return false; }
    if (!v) { if (opts.optional) { good(el); return true; } bad(el, "الخانة دي مطلوبة."); return false; }
    if (!AR_ONLY.test(v)) { bad(el, "اكتب حروف عربي بس."); return false; }
    if (v.length < 2) { bad(el, "الاسم قصير أوي."); return false; }
    if (v.length > NAME_MAX) { bad(el, "أقصى حاجة " + num(NAME_MAX) + " حرف."); return false; }
    good(el); return true;
  }
  function checkPhone(el, label) {
    const d = String(el.value || "").replace(/\D/g, "");
    if (!d) { bad(el, "اكتب " + (label || "رقم الموبايل") + "."); return false; }
    if (d.length < 10 || d.length > 13) { bad(el, "الرقم مش مظبوط — اكتبه ١١ رقم."); return false; }
    if (!/^01/.test(d)) { bad(el, "رقم الموبايل يبدأ بـ ٠١."); return false; }
    good(el); return true;
  }
  function checkSelect(el) {
    if (!el.value) { bad(el, "اختار من القايمة."); return false; }
    good(el); return true;
  }

  /* ---------- تحقق مباشر وانت بتكتب ---------- */
  function wireLive() {
    $$("[data-name]").forEach(el => el.addEventListener("input", () => {
      const v = el.value.trim();
      if (LATIN.test(v)) return bad(el, "اكتب بالعربي فقط – مينفعش إنجليزي");
      if (v.length > NAME_MAX) return bad(el, "أقصى حاجة " + num(NAME_MAX) + " حرف.");
      good(el);
    }));
    $$("[data-phone]").forEach(el => el.addEventListener("input", () => {
      const d = el.value.replace(/\D/g, "");
      if (d.length >= 10 && /^01/.test(d)) good(el);
    }));
    $$("[data-select]").forEach(el => el.addEventListener("change", () => { if (el.value) good(el); }));
  }

  /* ---------- تعبئة القوايم ---------- */
  function fillSelects() {
    const grades = (window.SITE_CONFIG && SITE_CONFIG.GRADES) || [];
    const g = $("#grade");
    if (g && !g.options.length) {
      g.innerHTML = '<option value="">اختار صفك</option>' +
        grades.map(x => `<option value="${esc(x.k)}">${esc(x.n)}</option>`).join("");
    }
    const gov = $("#gov");
    if (gov && !gov.options.length) {
      gov.innerHTML = '<option value="">اختار المحافظة</option>' +
        GOVS.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join("");
    }
    const sys = $("#sys");
    if (sys && !sys.options.length) {
      sys.innerHTML = '<option value="">اختار النظام</option>' +
        SYSTEMS.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join("");
    }
  }

  /* ---------- الصورة: من إدارة المنصة (محتوى الموقع → الصور والشعار) ---------- */
  async function wirePhoto() {
    const img = $(".auth-photo-img");
    if (!img) return;
    const ph = $(".auth-photo-ph");
    let saved = "";
    const isLogin = document.body.dataset.auth === "login";
    try {
      const c = await DB.content();
      /* صفحة الدخول ليها صورتها الخاصة، ولو مفيش ترجع لصورة المستر */
      saved = (c && (isLogin ? (c["image.login_photo"] || c["image.teacher"]) : c["image.teacher"])) || "";
    } catch (e) { saved = ""; }

    /* الترتيب: الصورة اللي اترفعت من اللوحة → بعدين assets/img/teacher.jpg → بعدين البلوك الفاضي */
    const list = [];
    if (saved) list.push(saved);
    list.push(img.getAttribute("src") || "assets/img/teacher.jpg");

    img.classList.add("hide");
    let i = 0;
    const next = () => {
      if (i >= list.length) { if (ph) ph.style.display = ""; img.remove(); return; }
      const src = list[i++];
      const probe = new Image();
      probe.onload = () => {
        img.src = src;
        img.classList.remove("hide");
        if (ph) ph.style.display = "none";
      };
      probe.onerror = next;
      probe.src = src;
    };
    next();
  }

  /* ---------- تعليمات قبل ما تبدأ (مرة واحدة في الجلسة) ---------- */
  /* النصوص والأيقونات بتيجي من إدارة المنصة (site_content + signup_instructions)
     ولو مفيش داتا أو حصل خطأ، اللي مكتوب في signup.html بيفضل زي ما هو. */
  function prContent() {
    try { return (window.UI && UI.content) ? (UI.content() || {}) : {}; } catch (e) { return {}; }
  }
  function prIcon(name) {
    const P = (window.DB && DB.PRESTART_ICONS) || {};
    const d = P[name] || P.star || "";
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>";
  }
  function renderPrestart(rows) {
    const grid = $("#prestart-grid");
    if (!grid || !rows || !rows.length) return;
    grid.innerHTML = rows.map((r, i) => {
      const wide = (i === rows.length - 1 && rows.length % 3 === 1) ? " is-wide" : "";
      return `<div class="prestart-card${wide}">
        <div class="pc-head"><span class="pc-ico">${prIcon(r.icon)}</span><span class="pc-num">${num(i + 1)}</span></div>
        <h3>${esc(r.title || "")}</h3>
        <p>${esc(r.description || "")}</p>
      </div>`;
    }).join("");
  }
  async function loadPrestart() {
    if (!$("#prestart-grid")) return;
    try {
      const rows = await DB.signupInstructions();
      const active = (rows || []).filter(r => r.is_active !== false);
      if (active.length) renderPrestart(active);
    } catch (e) { /* الجدول لسه مش موجود؟ الافتراضي بيفضل */ }
  }
  function prestartGate() {
    const box = $("#prestart");
    if (!box) return;
    const c = prContent();
    /* المودال مقفول من اللوحة؟ */
    if (String(c["prestart.enabled"] == null ? "1" : c["prestart.enabled"]) === "0") return;
    const put = (sel, val) => { const el = $(sel); if (el && val) el.textContent = val; };
    put("#prestart-h", c["prestart.title"]);
    put("#prestart-band-t", c["prestart.welcome"]);
    put("#prestart-band-s", c["prestart.welcome_sub"]);
    put("#prestart-foot", c["prestart.foot"]);
    const KEY = "sobhy_prestart_seen";
    try { if (sessionStorage.getItem(KEY) === "1") return; } catch (e) { }
    box.hidden = false;
    document.body.classList.add("prestart-open");
    let closed = false;
    function close() {
      if (closed) return;
      closed = true;
      box.hidden = true;
      document.body.classList.remove("prestart-open");
      try { sessionStorage.setItem(KEY, "1"); } catch (e) { }
    }
    const ok = $("#prestart-ok");
    if (ok) ok.onclick = close;
    box.addEventListener("click", e => { if (e.target === box) close(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  }

  /* =========================================================
     صفحة الدخول: الاختيار + الفورم
     ========================================================= */
  function loginPage() {
    const views = { choice: $("#view-choice"), login: $("#view-login") };
    function show(v) {
      Object.keys(views).forEach(k => views[k] && views[k].classList.toggle("hide", k !== v));
      if (location.hash !== "#" + v) history.replaceState(null, "", "#" + v);
      msg("");
    }
    $$("[data-go]").forEach(b => b.onclick = () => {
      const to = b.dataset.go;
      if (to === "choice" || to === "login") return show(to);
      location.href = to;
    });
    show(location.hash === "#login" ? "login" : "choice");

    const form = $("#form-login");
    if (!form) return;
    form.onsubmit = async e => {
      e.preventDefault();
      const id = $("#identifier").value.trim();
      const pw = $("#password").value;
      if (!id) return msg("اكتب رقم موبايلك أو إيميلك.");
      if (!pw) return msg("اكتب كلمة السر.");
      const btn = $("#btn-login");
      btn.disabled = true; btn.textContent = "لحظة…";
      try {
        await DB.signIn(id, pw);
        const next = new URLSearchParams(location.search).get("next");
        location.href = next || (DB.isAdmin() ? "admin.html" : "dashboard.html");
      } catch (err) {
        msg(err.message || "الرقم أو كلمة السر غلط.");
        btn.disabled = false; btn.textContent = "دخول";
      }
    };
    /* أزرار المعاينة */
    if (window.DB && !DB.live) {
      const box = $("#demo-box");
      if (box) box.classList.remove("hide");
      $$("[data-demo]").forEach(b => b.onclick = async () => {
        const isAdmin = b.dataset.demo === "admin";
        $("#identifier").value = isAdmin ? "admin@demo.com" : "sara@demo.com";
        $("#password").value = "123456";
        try { await DB.signIn(isAdmin ? "admin@demo.com" : "sara@demo.com", "123456"); location.href = isAdmin ? "admin.html" : "dashboard.html"; }
        catch (err) { msg(err.message); }
      });
    }
  }

  /* =========================================================
     صفحة التسجيل: طالب (٣ خطوات) / كادمن / انتظار
     ========================================================= */
  function signupPage() {
    const views = { student: $("#view-student"), admin: $("#view-admin"), pending: $("#view-pending") };
    let step = 1;
    let adminName = "";

    function show(v) {
      Object.keys(views).forEach(k => views[k] && views[k].classList.toggle("hide", k !== v));
      msg("");
      window.scrollTo(0, 0);
    }

    const STEP = {
      1: { nm: "الخطوة الأولى", pc: "١٠٪", w: 10 },
      2: { nm: "الخطوة التانية", pc: "٦٠٪", w: 60 },
      3: { nm: "الخطوة الأخيرة", pc: "٩٠٪", w: 90 }
    };
    function paintStep() {
      const s = STEP[step];
      $("#step-nm").textContent = s.nm;
      $("#step-pc").textContent = s.pc;
      $("#step-fill").style.width = s.w + "%";
      $$("[data-step]").forEach(el => el.classList.toggle("hide", Number(el.dataset.step) !== step));
    }

    function validateStep() {
      if (step === 1) {
        const ok = ["#n1", "#n2", "#n3", "#n4"].map(s => checkName($(s)))
          .every(Boolean) && checkPhone($("#phone"), "رقم الموبايل") && checkSelect($("#grade"));
        if (!ok) msg("راجع الخانات الحمرا فوق.");
        return ok;
      }
      if (step === 2) {
        const ok = checkPhone($("#father"), "رقم الأب") && checkPhone($("#mother"), "رقم الأم") &&
          checkName($("#school"), { optional: true }) && checkSelect($("#gov")) && checkSelect($("#sys"));
        if (!ok) msg("راجع الخانات الحمرا فوق.");
        return ok;
      }
      return true;
    }

    $$("[data-next]").forEach(b => b.onclick = () => {
      if (!validateStep()) return;
      step = Math.min(3, step + 1); paintStep(); msg("");
    });
    $$("[data-prev]").forEach(b => b.onclick = () => { step = Math.max(1, step - 1); paintStep(); msg(""); });

    /* إرسال تسجيل الطالب */
    const fStudent = $("#form-student");
    if (fStudent) fStudent.onsubmit = async e => {
      e.preventDefault();
      if (!validateStep()) return;
      const pw = $("#pw").value, pw2 = $("#pw2").value;
      if (pw.length < 6) return msg("كلمة السر ٦ حروف على الأقل.");
      if (pw !== pw2) return msg("كلمة السر والتأكيد مش زي بعض.");
      if (!$("#terms").checked) return msg("لازم توافق على الشروط الأول.");

      const full_name = ["#n1", "#n2", "#n3", "#n4"].map(s => $(s).value.trim()).join(" ");
      const grade = $("#grade").value;
      const g = ((window.SITE_CONFIG && SITE_CONFIG.GRADES) || []).find(x => x.k === grade) || {};
      const phone = $("#phone").value.trim();
      const father = $("#father").value.trim();
      const btn = $("#btn-student");
      btn.disabled = true; btn.textContent = "بنعمل الحساب…";
      try {
        await DB.signUp({
          email: "", password: pw, full_name, phone,
          parent_phone: father, father_phone: father, mother_phone: $("#mother").value.trim(),
          stage: g.stage || "prep", grade, school: $("#school").value.trim(),
          governorate: $("#gov").value, study_system: $("#sys").value, team_request: false
        });
        msg("تمام! حسابك اتعمل، بنوديك على حسابك…", "ok");
        setTimeout(() => location.href = "dashboard.html", 700);
      } catch (err) {
        if (err && err.needsConfirm) {
          try { await DB.signIn(phone, pw); location.href = "dashboard.html"; return; } catch (_) { }
        }
        msg(err.message || "حصلت مشكلة، جرب تاني.");
        btn.disabled = false; btn.textContent = "طلب إنشاء حساب";
      }
    };

    /* إرسال طلب الكادمن */
    const fAdmin = $("#form-admin");
    if (fAdmin) fAdmin.onsubmit = async e => {
      e.preventDefault();
      const nameEl = $("#a-name");
      const okName = !!nameEl.value.trim();
      if (!okName) bad(nameEl, "اكتب اسمك."); else good(nameEl);
      const okPhone = checkPhone($("#a-phone"), "رقم الموبايل");
      const pw = $("#a-pw").value;
      if (!okName || !okPhone) return msg("راجع الخانات الحمرا فوق.");
      if (pw.length < 6) return msg("كلمة السر ٦ حروف على الأقل.");
      adminName = $("#a-name").value.trim();
      const btn = $("#btn-admin");
      btn.disabled = true; btn.textContent = "بنبعت الطلب…";
      try {
        await DB.signUp({ email: "", password: pw, full_name: adminName, phone: $("#a-phone").value.trim(), team_request: true });
        $("#pend-name").textContent = adminName;
        $("#pend-date").textContent = new Date().toLocaleString("ar-EG", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "long" });
        show("pending");
      } catch (err) {
        if (err && err.needsConfirm) {
          $("#pend-name").textContent = adminName;
          show("pending");
        } else {
          msg(err.message || "مش قادر أبعت الطلب، جرب تاني.");
          btn.disabled = false; btn.textContent = "إرسال الطلب";
        }
      }
    };

    /* راوتينج */
    const h = location.hash.replace("#", "");
    if (h === "admin") { show("admin"); }
    else if (h === "pending") { show("pending"); }
    else { show("student"); paintStep(); prestartGate(); loadPrestart(); }
    $$("[data-back-login]").forEach(b => b.onclick = () => location.href = "login.html");
  }

  /* ---------- الإقلاع ---------- */
  window.AUTH = {
    async boot() {
      await wirePhoto();
      fillSelects();
      wireLive();
      const kind = document.body.dataset.auth;
      if (kind === "login") loginPage();
      if (kind === "signup") signupPage();
    }
  };
})();
