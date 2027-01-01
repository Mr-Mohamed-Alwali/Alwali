/* =========================================================
   admin-flow.js — مسار الكورسات في إدارة المنصة
   الأبواب (باقة الترم / الاشتراك الشهري / الحصص المنفصلة)
   ← الصف ← الباقة ← المحاضرة (فيديو، ملزمة، واجب، اختبار)
   بيسند نفسه على نفس فورمات الصفحة — مفيش نسخة تانية من أي فورم.
   ========================================================= */
(function () {
  "use strict";
  var DB = window.DB;
  if (!DB) return;
  var esc = UI.esc, num = UI.num, toast = UI.toast;
  var GRADES = (window.SITE_CONFIG && SITE_CONFIG.GRADES) || [];

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function money(n) { return num(n) + " جنيه"; }
  function gName(k) { var g = GRADES.filter(function (x) { return x.k === k; })[0]; return g ? g.n : "من غير صف"; }
  function gStage(k) { var g = GRADES.filter(function (x) { return x.k === k; })[0]; return g ? g.stage : "prep"; }
  function icon(n) { try { return UI.icon(n); } catch (e) { return ""; } }
  function dur(m) { return m ? num(m) + " دقيقة" : "من غير مدة"; }

  var S = {
    door: "term", grade: null, bundle: null, mode: "bundle",
    bundles: [], courses: [], exams: [], access: [], lessons: {}, at: 0
  };
  var DOORS = {
    term: { t: "باقة الترم", s: "كورس الترم كامل: كل المحاضرات + امتحاناتها، بسعر واحد.", flag: "term" },
    month: { t: "الاشتراك الشهري", s: "شهر واحد: محاضرات الشهر + امتحانها.", flag: "month" },
    lessons: { t: "الحصص المنفصلة", s: "حصة واحدة بتتباع لوحدها، ومعاها اختبارها.", flag: "single" }
  };

  /* ---------- تنقّل بين الشاشات ---------- */
  function goView(name) {
    $$("[data-view]").forEach(function (v) { v.classList.toggle("hide", v.dataset.view !== name); });
    var nav = $('.adm-groups [data-panel="courses"]');
    if (nav) $$(".adm-groups [data-panel]").forEach(function (x) { x.classList.toggle("is-active", x === nav); });
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
  }
  function goPanel(name) {
    var b = $('[data-panel="' + name + '"]');
    if (b) { b.click(); return true; }
    return false;
  }
  function waitFor(sel, cb, tries) {
    tries = tries == null ? 25 : tries;
    var n = $(sel);
    if (n) return cb(n);
    if (tries <= 0) return;
    setTimeout(function () { waitFor(sel, cb, tries - 1); }, 120);
  }

  /* ---------- تحميل ---------- */
  async function loadAll(force) {
    if (!force && S.at && Date.now() - S.at < 12000) return;
    var r = await Promise.all([
      DB.admin.bundles(),
      DB.listCourses({}),
      DB.admin.exams().catch(function () { return []; }),
      DB.admin.bundleRequests().catch(function () { return []; })
    ]);
    S.bundles = r[0] || []; S.courses = r[1] || []; S.exams = r[2] || []; S.access = r[3] || [];
    S.at = Date.now();
  }
  async function loadLessons(force) {
    var map = force ? {} : S.lessons;
    await Promise.all(S.courses.map(async function (c) {
      if (map[c.id] && !force) return;
      map[c.id] = await DB.lessonsOf(c.id).catch(function () { return []; });
    }));
    S.lessons = map;
    return map;
  }
  function courseOf(id) { return S.courses.filter(function (c) { return c.id === id; })[0] || null; }
  function lessonsOf(courseId) { return (S.lessons[courseId] || []); }
  function allLessons() {
    var out = [];
    S.courses.forEach(function (c) {
      lessonsOf(c.id).forEach(function (l) { out.push(Object.assign({}, l, { course: c })); });
    });
    return out;
  }
  function bundleLessons(b) {
    var out = [];
    (b.course_ids || []).forEach(function (cid) { lessonsOf(cid).forEach(function (l) { out.push(l); }); });
    return out;
  }
  function bundleExams(b) {
    var flag = b.kind === "month" ? "month" : "term";
    return S.exams.filter(function (e) {
      if (e.kind !== "final") return false;
      if (b.grade && e.grade && e.grade !== b.grade) return false;
      var sc = e.scope_flags || [];
      return !sc.length || sc.indexOf(flag) > -1;
    });
  }
  function bundleStudents(b) {
    return S.access.filter(function (a) { return a.bundle_id === b.id || (a.bundle && a.bundle.id === b.id); });
  }

  /* =========================================================
     ١) الأبواب
     ========================================================= */
  async function renderDoors() {
    var box = $("#doors-body");
    if (!box) return;
    box.innerHTML = '<div class="empty">بيتحمّل…</div>';
    try { await loadAll(true); await loadLessons(true); }
    catch (e) { box.innerHTML = '<div class="empty">' + esc(e.message || "مش قادر أحمّل البيانات") + "</div>"; return; }

    var counts = {
      term: S.bundles.filter(function (b) { return (b.kind || "term") === "term"; }).length,
      month: S.bundles.filter(function (b) { return b.kind === "month"; }).length,
      lessons: allLessons().filter(function (l) { return l.sell_alone; }).length
    };
    box.innerHTML = '<div class="door-grid">' + ["term", "month", "lessons"].map(function (k) {
      var d = DOORS[k];
      return '<button type="button" class="door" data-door="' + k + '">' +
        '<span class="door-ico">' + icon(k === "lessons" ? "video" : "books") + "</span>" +
        "<h3>" + d.t + "</h3><p>" + d.s + "</p>" +
        '<div class="door-meta"><span class="badge badge-free">' + num(counts[k]) + " " +
          (k === "lessons" ? "حصة" : "باقة") + "</span></div>" +
        '<span class="door-go">اختار الصف ←</span></button>';
    }).join("") + "</div>";

    $$("[data-door]", box).forEach(function (b) {
      b.onclick = function () { S.door = b.dataset.door; renderGrades(); };
    });
  }

  /* =========================================================
     ٢) اختيار الصف
     ========================================================= */
  async function renderGrades() {
    var d = DOORS[S.door];
    var box = $("#grade-body");
    if (!box) return;
    goView("grade");
    $("#grade-crumb").innerHTML = 'إدارة المنصة › <a href="#" data-back-doors>الكورسات</a> › <b>' + d.t + "</b>";
    $("#grade-title").textContent = d.t + " — اختار الصف";
    $("#grade-sub").textContent = S.door === "lessons"
      ? "دوس على الصف اللي عايز تشوف حصصه المنفصلة."
      : "دوس على الصف اللي عايز تضيف له باقة. الصفوف اللي فيها باقة بتفتح على طول.";

    await loadAll(); await loadLessons();
    box.innerHTML = GRADES.map(function (g) {
      var n = 0, hint = "";
      if (S.door === "lessons") {
        n = allLessons().filter(function (l) { return l.sell_alone && l.course && l.course.grade === g.k; }).length;
        hint = n ? num(n) + " حصة" : "مفيش حصص";
      } else {
        var kind = S.door === "month" ? "month" : "term";
        n = S.bundles.filter(function (b) { return (b.kind || "term") === kind && b.grade === g.k; }).length;
        hint = n ? num(n) + " باقة" : "مفيش باقة";
      }
      return '<button type="button" class="gcard' + (n ? " has" : "") + '" data-grade="' + g.k + '">' +
        "<b>" + g.n + "</b><span>" + hint + "</span></button>";
    }).join("");

    $$("[data-grade]", box).forEach(function (b) {
      b.onclick = function () {
        S.grade = b.dataset.grade;
        if (S.door === "lessons") return openPkg(null, "lessons");
        var kind = S.door === "month" ? "month" : "term";
        var found = S.bundles.filter(function (x) { return (x.kind || "term") === kind && x.grade === S.grade; })[0];
        if (found) return openPkg(found.id, "bundle");
        openPkg(null, "bundle", { grade: S.grade, kind: kind });
      };
    });
    var back = $("[data-back-doors]");
    if (back) back.onclick = function (ev) { ev.preventDefault(); goView("courses"); };
  }

  /* =========================================================
     ٣) جوّه الباقة / الحصص المنفصلة
     ========================================================= */
  async function openPkg(bundleId, mode, seed) {
    S.mode = mode || "bundle";
    S.bundle = bundleId ? (S.bundles.filter(function (b) { return b.id === bundleId; })[0] || null) : null;
    if (S.bundle) {
      S.grade = S.bundle.grade || S.grade;
      S.door = S.bundle.kind === "month" ? "month" : "term";
    }
    goView("pkg");
    await paintPkg(seed);
  }

  async function paintPkg(seed) {
    var wrap = $("#pkg-body");
    if (!wrap) return;
    var b = S.bundle;
    var isLessons = S.mode === "lessons";
    var title = isLessons ? "الحصص المنفصلة — " + gName(S.grade) : (b ? b.title : "باقة جديدة — " + gName(S.grade));

    $("#pkg-crumb").innerHTML = 'إدارة المنصة › <a href="#" data-back-doors>الكورسات</a> › ' +
      '<a href="#" data-back-grades>' + DOORS[S.door].t + "</a> › <b>" + esc(isLessons ? gName(S.grade) : (b ? b.title : "باقة جديدة")) + "</b>";

    var meta = isLessons
      ? [{ t: gName(S.grade) }, { t: num(allLessons().filter(function (l) { return l.sell_alone && l.course && l.course.grade === S.grade; }).length) + " حصة" }]
      : b ? [
          { t: b.active ? "ظاهر" : "مقفول", cls: b.active ? "badge-active" : "badge-off" },
          { t: gName(b.grade) },
          { t: money(b.price) },
          { t: num(bundleLessons(b).length) + " محاضرة" },
          { t: num(bundleExams(b).length) + " امتحان شامل" }
        ] : [{ t: gName(S.grade) }, { t: "لسه ما اتحفظتش" }];

    wrap.innerHTML =
      '<div class="card-panel">' +
        '<div class="pkg-hero">' +
          '<div class="pkg-cover">' + (b && b.cover_url ? '<img src="' + esc(b.cover_url) + '" alt="">' : icon("books")) + "</div>" +
          '<div style="min-width:0"><h2>' + esc(title) + "</h2>" +
            '<div class="meta-row">' + meta.map(function (m) {
              return '<span class="badge ' + (m.cls || "badge-free") + '">' + esc(m.t) + "</span>";
            }).join("") + "</div></div>" +
        "</div>" +
        '<div class="btn-row" style="margin-top:14px">' +
          '<button class="btn btn-primary btn-sm" type="button" data-add-open>أضف</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-pkg-courses>قائمة الكورسات</button>' +
          (isLessons ? "" : '<button class="btn btn-ghost btn-sm" type="button" data-pkg-toggle>' + (b && b.active ? "إخفاء الباقة" : "إظهار الباقة") + "</button>") +
        "</div>" +
      "</div>" +
      (isLessons ? "" :
        '<div class="cr-tabs" data-tabs="pkg">' +
          '<button type="button" data-ptab="lect" class="is-active">المحاضرات</button>' +
          '<button type="button" data-ptab="exams">الامتحانات الشاملة</button>' +
          '<button type="button" data-ptab="stud">الطلاب</button>' +
          '<button type="button" data-ptab="set">الإعدادات</button>' +
        "</div>") +
      '<div data-ppane="lect"></div>' +
      (isLessons ? "" :
        '<div data-ppane="exams" class="hide"></div>' +
        '<div data-ppane="stud" class="hide"></div>' +
        '<div data-ppane="set" class="hide"></div>');

    $$("[data-back-doors]", wrap).forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); goView("courses"); }; });
    $$("[data-back-grades]", wrap).forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); renderGrades(); }; });
    var tg = $("[data-pkg-toggle]", wrap);
    if (tg) tg.onclick = async function () {
      if (!b) return;
      tg.disabled = true;
      try { await DB.admin.setBundleActive(b.id, !b.active); toast(b.active ? "الباقة بقت مخفية" : "الباقة ظهرت للطلاب", "ok"); await loadAll(true); await paintPkg(); }
      catch (e) { toast(e.message || "حصلت مشكلة", "err"); tg.disabled = false; }
    };
    var pc = $("[data-pkg-courses]", wrap);
    if (pc) pc.onclick = function () {
      if (goPanel("courses")) { var leg = $("#courses-legacy"); if (leg) leg.classList.remove("hide"); var dr = $("#doors-wrap"); if (dr) dr.classList.add("hide"); }
    };
    var addOpen = $("[data-add-open]", wrap);
    if (addOpen) addOpen.onclick = function () { openChooser({ context: isLessons ? "lessons" : "bundle" }); };

    $$("[data-ptab]", wrap).forEach(function (t) {
      t.onclick = function () {
        $$("[data-ptab]", wrap).forEach(function (x) { x.classList.toggle("is-active", x === t); });
        $$("[data-ppane]", wrap).forEach(function (p) { p.classList.toggle("hide", p.dataset.ppane !== t.dataset.ptab); });
        if (t.dataset.ptab === "set") paintSettings();
      };
    });

    paintLectures();
    if (!isLessons) { paintExams(); paintStudents(); paintSettings(seed); }
  }

  /* ---------- تاب المحاضرات ---------- */
  function paintLectures() {
    var box = $('[data-ppane="lect"]');
    if (!box) return;
    var isLessons = S.mode === "lessons";
    var groups = [];

    if (isLessons) {
      groups = [{ id: null, title: "حصص " + gName(S.grade), lessons: allLessons().filter(function (l) { return l.sell_alone && l.course && l.course.grade === S.grade; }) }];
    } else if (S.bundle) {
      groups = (S.bundle.course_ids || []).map(function (cid) {
        var c = courseOf(cid);
        return { id: cid, title: c ? c.title : "كورس محذوف", lessons: lessonsOf(cid) };
      });
    }

    if (!groups.length) {
      box.innerHTML = '<div class="card-panel"><div class="empty">الباقة دي مفيش فيها كورسات لسه — ضيف كورس من «الإعدادات»، وبعدها المحاضرات.</div></div>';
      return;
    }

    box.innerHTML = groups.map(function (g) {
      var rows = g.lessons.length ? g.lessons.map(function (l, i) {
        var m = (l.lesson_media && l.lesson_media[0]) || {};
        return '<div class="admin-item">' +
          '<div class="lesson-num">' + num(i + 1) + "</div>" +
          '<div class="t"><h4>' + esc("المحاضرة " + num(i + 1)) + "</h4>" +
            '<div class="s" style="font-weight:700; color:var(--text)">' + esc(l.title) + "</div>" +
            '<div class="s">' + esc(dur(l.duration_minutes)) + (l.is_free ? " · مجاني" : " · مدفوع") +
              (m.youtube_url ? " · فيديو ✓" : " · <span style='color:var(--danger)'>مفيش فيديو</span>") +
              (m.pdf_url ? " · PDF ✓" : "") + "</div></div>" +
          '<div class="row-actions"><button class="mini-btn" data-open-lect="' + l.id + '">افتح المحاضرة</button></div>' +
        "</div>";
      }).join("") : '<div class="empty">مفيش محاضرات في الكورس ده لسه.</div>';

      return '<div class="card-panel" style="margin-bottom:14px">' +
        '<div class="section-head" style="margin-bottom:12px">' +
          "<div><h3 style=\"font-size:1rem; margin:0\">" + esc(g.title) + "</h3>" +
            '<div class="muted" style="font-size:.8rem; margin-top:4px">' + num(g.lessons.length) + " محاضرة</div></div>" +
          '<div class="btn-row">' +
            (g.id ? '<button class="btn btn-ghost btn-sm" type="button" data-add-course="' + g.id + '">أضف</button>' : "") +
          "</div></div>" + rows + "</div>";
    }).join("");

    $$("[data-open-lect]", box).forEach(function (b) { b.onclick = function () { openLecture(b.dataset.openLect); }; });
    $$("[data-add-course]", box).forEach(function (b) {
      b.onclick = function () { openChooser({ context: isLessons ? "lessons" : "bundle", courseId: b.dataset.addCourse }); };
    });
  }

  /* ---------- تاب الامتحانات الشاملة ---------- */
  function paintExams() {
    var box = $('[data-ppane="exams"]');
    if (!box) return;
    if (!S.bundle) {
      box.innerHTML = '<div class="card-panel"><div class="empty">احفظ الباقة الأول، وبعدها الامتحانات الشاملة.</div></div>';
      return;
    }
    var list = bundleExams(S.bundle);
    box.innerHTML = '<div class="card-panel">' +
      '<div class="section-head" style="margin-bottom:12px"><div>' +
        '<h3 style="font-size:1rem; margin:0">الامتحانات الشاملة</h3>' +
        '<div class="muted" style="font-size:.8rem; margin-top:4px">امتحانات على الكورس كله — مش جوّه محاضرة. الطالب بيشوفها لو معاه الباقة.</div>' +
      "</div>" +
      '<button class="btn btn-primary btn-sm" type="button" data-add-final>أضف امتحان شامل</button></div>' +
      (list.length ? list.map(function (e) {
        return '<div class="admin-item"><div class="t">' +
          "<h4>" + esc(e.title) + "</h4>" +
          '<div class="s">' + (e.kind === "final" ? (e.close_after_days ? "شامل · يقفل بعد " + num(e.close_after_days) + " يوم" : "شامل") : "حصة") +
            " · " + num(e.total_mark) + " درجة · " + num(e.qcount || 0) + " سؤال</div></div>" +
          '<div class="row-actions">' +
            '<span class="badge ' + (e.status === "published" ? "badge-active" : "badge-pending") + '">' + (e.status === "published" ? "منشور" : "مسودة") + "</span>" +
            '<button class="mini-btn" data-open-exam="' + e.id + '">الأسئلة والتعديل</button></div></div>';
      }).join("") : '<div class="empty">مفيش امتحانات شاملة للباقة دي لسه.</div>') +
      "</div>";

    var add = $("[data-add-final]", box);
    if (add) add.onclick = function () {
      openExamForm({ kind: "final", grade: S.bundle.grade, scope: S.bundle.kind === "month" ? "month" : "term", title: "الامتحان الشامل — " + (S.bundle.title || "") });
    };
    $$("[data-open-exam]", box).forEach(function (b) {
      b.onclick = function () {
        goPanel("exams");
        waitFor('[data-ex-edit="' + b.dataset.openExam + '"]', function (el) { el.click(); });
      };
    });
  }

  /* ---------- تاب الطلاب ---------- */
  function paintStudents() {
    var box = $('[data-ppane="stud"]');
    if (!box) return;
    if (!S.bundle) { box.innerHTML = ""; return; }
    var rows = bundleStudents(S.bundle);
    box.innerHTML = '<div class="card-panel">' +
      '<div class="section-head" style="margin-bottom:12px"><div>' +
        '<h3 style="font-size:1rem; margin:0">طلاب الباقة</h3>' +
        '<div class="muted" style="font-size:.8rem; margin-top:4px">مين معاه الباقة دلوقتي.</div></div>' +
        '<span class="badge badge-free">' + num(rows.filter(function (r) { return r.status === "active"; }).length) + " مفعّل · " +
        num(rows.filter(function (r) { return r.status !== "active"; }).length) + " مش مفعّل</span></div>" +
      (rows.length ? rows.map(function (a) {
        var st = a.status === "active" ? ["مفعّل", "badge-active"] : a.status === "pending" ? ["مستني", "badge-pending"] : ["موقوف", "badge-off"];
        var who = (a.student && (a.student.full_name || a.student.phone)) || "طالب";
        return '<div class="admin-item"><div class="t"><h4>' + esc(who) + "</h4>" +
          '<div class="s">' + esc((a.student && a.student.phone) || "") + " · " + money(a.amount) + " · " +
          esc(a.started_at ? new Date(a.started_at).toLocaleDateString("ar-EG") : "") + "</div></div>" +
          '<div class="row-actions"><span class="badge ' + st[1] + '">' + st[0] + "</span>" +
          '<button class="mini-btn" data-acc="' + a.id + '" data-st="' + (a.status === "active" ? "suspended" : "active") + '">' +
          (a.status === "active" ? "إيقاف" : "تفعيل") + "</button></div></div>";
      }).join("") : '<div class="empty">مفيش طلبة على الباقة دي لسه.</div>') + "</div>";

    $$("[data-acc]", box).forEach(function (b) {
      b.onclick = async function () {
        b.disabled = true;
        try { await DB.admin.setBundleAccess(b.dataset.acc, b.dataset.st); toast("اتغيّرت الحالة", "ok"); await loadAll(true); paintStudents(); paintLectures(); }
        catch (e) { toast(e.message || "حصلت مشكلة", "err"); b.disabled = false; }
      };
    });
  }

  /* ---------- تاب الإعدادات ---------- */
  function paintSettings(seed) {
    var box = $('[data-ppane="set"]');
    if (!box) return;
    var b = S.bundle || {};
    var kind = (seed && seed.kind) || b.kind || (S.door === "month" ? "month" : "term");
    var grade = (seed && seed.grade) || b.grade || S.grade || "";
    var ids = b.course_ids || [];
    var all = S.courses;

    box.innerHTML = '<div class="card-panel">' +
      '<div class="section-head" style="margin-bottom:12px"><div>' +
        '<h3 style="font-size:1rem; margin:0">إعدادات الباقة</h3>' +
        '<div class="muted" style="font-size:.8rem; margin-top:4px">الاسم والسعر والكورسات اللي جوّه الباقة.</div></div></div>' +
      '<form id="flow-bundle">' +
        '<div class="panel-grid" style="grid-template-columns:1fr 1fr">' +
          "<div>" +
            '<div class="field"><label>نوع الباقة</label><select class="select" name="kind">' +
              '<option value="term"' + (kind === "term" ? " selected" : "") + ">باقة الترم</option>" +
              '<option value="month"' + (kind === "month" ? " selected" : "") + ">الاشتراك الشهري</option></select></div>" +
            '<div class="field"><label>الصف</label><select class="select" name="grade">' +
              GRADES.map(function (g) { return '<option value="' + g.k + '"' + (g.k === grade ? " selected" : "") + ">" + g.n + "</option>"; }).join("") +
            "</select></div>" +
            '<div class="field"><label>اسم الباقة</label><input class="input" name="title" required value="' + esc(b.title || (DOORS[kind].t + " — " + gName(grade))) + '"></div>' +
            '<div class="field"><label>الوصف</label><textarea class="textarea" name="description">' + esc(b.description || "") + "</textarea></div>" +
          "</div><div>" +
            '<div class="form-row">' +
              '<div class="field"><label>السعر (جنيه)</label><input class="input" name="price" type="number" min="0" value="' + (b.price || 0) + '"></div>' +
              '<div class="field"><label>السعر قبل الخصم</label><input class="input" name="old_price" type="number" min="0" value="' + (b.old_price || 0) + '"></div>' +
            "</div>" +
            '<div class="field"><label>الشهر <span class="hint">(للاشتراك الشهري)</span></label><input class="input" name="month" value="' + esc(b.month || "") + '"></div>' +
            '<div class="field"><label>صورة الغلاف <span class="hint">(اختياري)</span></label><input class="input" name="cover_url" dir="ltr" value="' + esc(b.cover_url || "") + '" placeholder="https://..."></div>' +
            '<label class="switch" style="margin-bottom:14px"><input type="checkbox" name="active"' + (b.active === false ? "" : " checked") + "> متاحة للبيع</label>" +
          "</div>" +
        "</div>" +
        '<div class="field"><label>كورسات الباقة <span class="hint">(الترتيب هنا هو ترتيب المسار)</span></label>' +
          '<div class="stack" style="max-height:230px; overflow:auto; border:1px solid var(--line); border-radius:12px; padding:10px">' +
            (all.length ? all.map(function (c) {
              return '<label style="display:flex; gap:8px; align-items:center; font-size:.85rem">' +
                '<input type="checkbox" name="courses" value="' + c.id + '"' + (ids.indexOf(c.id) > -1 ? " checked" : "") + ">" +
                "<span>" + esc(c.title) + ' <span class="muted">· ' + esc(gName(c.grade)) + "</span></span></label>";
            }).join("") : '<div class="empty">مفيش كورسات — اعمل كورس الأول من «قائمة الكورسات».</div>') +
          "</div></div>" +
        '<div class="btn-row"><button class="btn btn-primary" type="submit">حفظ الباقة</button></div>' +
      "</form></div>";

    var f = $("#flow-bundle", box);
    f.onsubmit = async function (ev) {
      ev.preventDefault();
      var picked = $$('input[name="courses"]:checked', f).map(function (i) { return i.value; });
      if (!f.title.value.trim()) return toast("اكتب اسم الباقة", "err");
      if (!picked.length) return toast("اختار كورس واحد على الأقل", "err");
      try {
        await DB.admin.saveBundle({
          id: b.id || undefined, kind: f.kind.value, title: f.title.value.trim(),
          grade: f.grade.value || null, month: f.month.value || null,
          price: f.price.value, old_price: f.old_price.value,
          description: f.description.value.trim(), course_ids: picked, active: f.active.checked,
          cover_url: (f.cover_url.value || "").trim()
        });
        toast("اتحفظت الباقة ✅", "ok");
        await loadAll(true); await loadLessons(true);
        var kind2 = f.kind.value;
        var found = S.bundles.filter(function (x) { return (x.kind || "term") === kind2 && x.grade === f.grade.value; })[0];
        if (found) { S.bundle = found; await paintPkg(); }
      } catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
    };
  }

  /* =========================================================
     الأضف: بيسأل الأول هتضيف إيه
     ========================================================= */
  function openChooser(opts) {
    closeChooser();
    opts = opts || {};
    var isLessons = opts.context === "lessons";
    var pick = isLessons
      ? [{ k: "lecture", t: "محاضرة", s: "فيديو + ملزمة + واجب" }, { k: "quiz", t: "اختبار الحصة", s: "اختبار قصير على الحصة نفسها" }]
      : [{ k: "lecture", t: "محاضرة", s: "فيديو + ملزمة + واجب + اختبار المحاضرة" }, { k: "final", t: "امتحان شامل", s: "على الكورس كله — مش جوّه محاضرة" }];

    var scrim = h("div", "adm-chooser-scrim");
    scrim.id = "adm-chooser";
    scrim.innerHTML = '<div class="adm-chooser">' +
      "<h3>هتضيف إيه؟</h3>" +
      '<p class="step-sub" style="margin-inline-start:0">اختار النوع، وبعدها الفورم بيفتح على طول.</p>' +
      '<div class="ch-opts">' + pick.map(function (p) {
        return '<button type="button" class="ch-opt" data-pick="' + p.k + '"><b>' + p.t + "</b><span>" + p.s + "</span></button>";
      }).join("") + "</div>" +
      '<button class="btn btn-ghost btn-block" type="button" data-ch-cancel>إلغاء</button>' +
      "</div>";
    document.body.appendChild(scrim);
    scrim.onclick = function (ev) { if (ev.target === scrim) closeChooser(); };
    $("[data-ch-cancel]", scrim).onclick = closeChooser;
    $$("[data-pick]", scrim).forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.pick;
        closeChooser();
        if (k === "final") {
          var bb = S.bundle || {};
          return openExamForm({ kind: "final", grade: bb.grade || S.grade, scope: bb.kind === "month" ? "month" : "term", title: "الامتحان الشامل — " + (bb.title || gName(S.grade)) });
        }
        if (k === "quiz") return openExamForm({ kind: "lesson", grade: S.grade, scope: "single", title: "اختبار الحصة" });
        askCourse(opts.courseId);
      };
    });
  }
  function closeChooser() { var e = $("#adm-chooser"); if (e) e.remove(); }

  function askCourse(courseId) {
    if (courseId) return openLessonForm(courseId);
    var ids = S.bundle ? (S.bundle.course_ids || []) : [];
    if (!ids.length) {
      toast("الباقة مفيش فيها كورسات — ضيف كورس من «الإعدادات» الأول", "err");
      var t = $('[data-ptab="set"]'); if (t) t.click();
      return;
    }
    if (ids.length === 1) return openLessonForm(ids[0]);
    var scrim = h("div", "adm-chooser-scrim");
    scrim.id = "adm-chooser";
    scrim.innerHTML = '<div class="adm-chooser"><h3>المحاضرة تتبع أنهي كورس؟</h3>' +
      '<div class="ch-opts">' + ids.map(function (cid) {
        var c = courseOf(cid);
        return '<button type="button" class="ch-opt" data-c="' + cid + '"><b>' + esc(c ? c.title : "كورس") + "</b></button>";
      }).join("") + "</div>" +
      '<button class="btn btn-ghost btn-block" type="button" data-ch-cancel>إلغاء</button></div>';
    document.body.appendChild(scrim);
    $("[data-ch-cancel]", scrim).onclick = closeChooser;
    $$("[data-c]", scrim).forEach(function (b) { b.onclick = function () { closeChooser(); openLessonForm(b.dataset.c); }; });
  }

  /* ---------- فتح الفورمات الموجودة نفسها ---------- */
  function openLessonForm(courseId) {
    if (!goPanel("lessons")) return toast("مش لاقي تاب الدروس", "err");
    var sel = $("#lesson-course");
    if (sel && courseId) { sel.value = courseId; sel.dispatchEvent(new Event("change")); }
    waitFor('#lesson-form input[name="title"]', function (t) {
      t.focus(); t.scrollIntoView({ behavior: "smooth", block: "center" });
      var nb = $("#lesson-reset"); if (nb) { /* درس جديد */ }
    });
  }

  function openExamForm(o) {
    if (!goPanel("exams")) return toast("مش لاقي تاب الامتحانات", "err");
    waitFor("#exam-new", function () {
      $("#exam-new").click();
      waitFor("#exam-form", function (f) {
        var kind = o.kind === "final" ? "final" : "lesson";
        var r = f.querySelector('input[name="kind"][value="' + kind + '"]');
        if (r) { r.checked = true; r.dispatchEvent(new Event("change")); }
        if (o.grade) {
          var st = f.querySelector('select[name="stage"]');
          if (st) { st.value = gStage(o.grade); st.dispatchEvent(new Event("change")); }
          var g = $("#exam-grade");
          if (g) { g.value = o.grade; }
        }
        f.querySelectorAll('input[name="scope"]').forEach(function (c) { c.checked = (c.value === (o.scope || "single")); });
        if (o.title && f.title) f.title.value = o.title;
        if (f.title) { f.title.focus(); }
        f.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }

  /* =========================================================
     ٤) صفحة المحاضرة
     ========================================================= */
  async function openLecture(lessonId) {
    var lesson = null;
    try { lesson = await DB.getLesson(lessonId); } catch (e) { lesson = null; }
    if (!lesson) return toast("مش لاقي المحاضرة", "err");
    var m = (lesson.lesson_media && lesson.lesson_media[0]) || {};
    var course = courseOf(lesson.course_id);
    var idx = (lessonsOf(lesson.course_id) || []).map(function (l) { return l.id; }).indexOf(lessonId);
    goView("lect");
    var wrap = $("#lect-body");
    $("#lect-crumb").innerHTML = 'إدارة المنصة › <a href="#" data-back-doors>الكورسات</a> › ' +
      '<b>' + esc(course ? course.title : "المحاضرة") + "</b> › " + esc(lesson.title);

    wrap.innerHTML =
      '<div class="card-panel">' +
        '<div class="pkg-hero">' +
          '<div class="pkg-cover">' + icon("video") + "</div>" +
          '<div style="min-width:0"><h2>' + esc(lesson.title) + "</h2>" +
            '<div class="meta-row">' +
              '<span class="badge badge-free">' + esc(dur(lesson.duration_minutes)) + "</span>" +
              '<span class="badge badge-free">' + (m.youtube_url ? "فيديو ✓" : "مفيش فيديو") + "</span>" +
              '<span class="badge badge-free">' + (m.pdf_url ? "ملزمة ✓" : "مفيش ملزمة") + "</span>" +
              '<span class="badge badge-free" id="lect-hw-badge">واجب</span>' +
              '<span class="badge badge-free">اختبار المحاضرة</span>' +
            "</div>" +
            '<div class="muted" style="font-size:.8rem; margin-top:6px">' +
              esc((course ? course.title : "") + (idx > -1 ? " · المحاضرة " + num(idx + 1) : "")) + "</div>" +
          "</div>" +
        "</div>" +
        '<div class="btn-row" style="margin-top:14px">' +
          '<button class="btn btn-primary btn-sm" type="button" data-save-media>حفظ الفيديو والملزمة</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-back-pkg>رجوع للباقة</button>' +
        "</div>" +
      "</div>" +

      '<div class="card-panel">' +
        '<div class="step-head"><span class="step-num">١</span><h3>الفيديو</h3></div>' +
        '<p class="step-sub">لينك يوتيوب Unlisted — مش بيوصل للطالب غير لو معاه الباقة.</p>' +
        '<input class="input" id="lect-yt" dir="ltr" placeholder="https://www.youtube.com/watch?v=..." value="' + esc(m.youtube_url || "") + '">' +
      "</div>" +

      '<div class="card-panel">' +
        '<div class="step-head"><span class="step-num">٢</span><h3>الملزمة PDF</h3></div>' +
        '<p class="step-sub">ملزمة المحاضرة — الطالب بيحمّلها من صفحة المحاضرة.</p>' +
        '<input class="input" id="lect-pdf" dir="ltr" placeholder="https://drive.google.com/..." value="' + esc(m.pdf_url || "") + '">' +
      "</div>" +

      '<div class="card-panel" id="lect-hw">' +
        '<div class="step-head"><span class="step-num">٣</span><h3>الواجب</h3><span class="badge badge-free" id="lect-hw-count">…</span></div>' +
        '<p class="step-sub">اكتب رقم السؤال بس زي «س ٣» — أو السؤال كامل. سطر واحد لكل سؤال، والطالب بيكتب إجابته تحته.</p>' +
        '<div id="lect-hw-list"></div>' +
        '<form id="lect-hw-form" style="margin-top:14px; border-top:1px dashed var(--line); padding-top:14px">' +
          '<div class="form-row">' +
            '<div class="field"><label>السؤال</label><input class="input" name="prompt" placeholder="س ٣" required></div>' +
            '<div class="field"><label>الإجابة المتوقعة</label><input class="input" name="expected" placeholder="اكتب الإجابة الصح"></div>' +
          "</div>" +
          '<button class="btn btn-primary btn-sm" type="submit">ضيف السؤال</button>' +
        "</form>" +
        '<div id="lect-hw-answers" style="margin-top:18px"></div>' +
      "</div>" +

      '<div class="card-panel">' +
        '<div class="step-head"><span class="step-num">٤</span><h3>اختبار المحاضرة</h3><span class="badge badge-free" id="lect-quiz-count">…</span></div>' +
        '<p class="step-sub">اختبار صغير على المحاضرة نفسها — حاجة تانية خالص غير الامتحانات الشاملة اللي بتتضاف على الكورس كله.</p>' +
        '<div class="btn-row" style="margin-bottom:12px"><button class="btn btn-primary btn-sm" type="button" data-add-quiz>أضف اختبار المحاضرة</button></div>' +
        '<div id="lect-quiz-list"></div>' +
      "</div>";

    $$("[data-back-doors]", wrap).forEach(function (a) { a.onclick = function (ev) { ev.preventDefault(); goView("courses"); }; });
    var back = $("[data-back-pkg]", wrap);
    if (back) back.onclick = function () { if (S.mode === "lessons") { openPkg(null, "lessons"); } else if (S.bundle) { openPkg(S.bundle.id, "bundle"); } else { goView("courses"); } };

    var save = $("[data-save-media]", wrap);
    save.onclick = async function () {
      save.disabled = true;
      try {
        await DB.admin.saveLesson(Object.assign({}, lesson, {
          youtube_url: ($("#lect-yt").value || "").trim(),
          pdf_url: ($("#lect-pdf").value || "").trim()
        }));
        toast("اتحفظ الفيديو والملزمة ✅", "ok");
        await loadLessons(true);
      } catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      save.disabled = false;
    };

    var quizAdd = $("[data-add-quiz]", wrap);
    quizAdd.onclick = function () {
      openExamForm({ kind: "lesson", grade: course ? course.grade : S.grade, scope: "single", title: "اختبار المحاضرة — " + lesson.title });
    };

    $("#lect-hw-form", wrap).onsubmit = async function (ev) {
      ev.preventDefault();
      var f = ev.target;
      var prompt = f.prompt.value.trim();
      if (!prompt) return;
      try {
        await DB.admin.saveHomeworkQuestion({ lesson_id: lesson.id, prompt: prompt, expected_answer: f.expected.value.trim() });
        f.reset(); f.prompt.focus();
        toast("اتضاف السؤال ✅", "ok");
        paintHomework(lesson.id);
      } catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
    };

    paintHomework(lesson.id);
    paintLectureQuiz(lesson, course);
    if (window.XA && XA.lectureExtras) { try { XA.lectureExtras(lesson); } catch (e) { } }
  }

  async function paintHomework(lessonId) {
    var listBox = $("#lect-hw-list"), ansBox = $("#lect-hw-answers");
    if (!listBox) return;
    var qs = [], ans = [];
    try { qs = await DB.admin.homeworkOf(lessonId); } catch (e) { qs = []; }
    try { ans = await DB.admin.homeworkAnswers(lessonId); } catch (e) { ans = []; }

    var badge = $("#lect-hw-count"); if (badge) badge.textContent = num(qs.length) + " سؤال · " + num(ans.length) + " إجابة";
    var hb = $("#lect-hw-badge"); if (hb) hb.textContent = "واجب: " + num(qs.length) + " سؤال · " + num(ans.length) + " إجابة";

    listBox.innerHTML = qs.length ? qs.map(function (q, i) {
      return '<div class="admin-item"><div class="lesson-num">' + num(i + 1) + "</div>" +
        '<div class="t"><h4>' + esc(q.prompt) + "</h4>" +
        '<div class="s">الإجابة المتوقعة: ' + (q.expected_answer ? esc(q.expected_answer) : '<span class="muted">مش محددة</span>') + "</div></div>" +
        '<div class="row-actions"><button class="mini-btn danger" data-del-q="' + q.id + '">حذف</button></div></div>';
    }).join("") : '<div class="empty">مفيش أسئلة واجب على المحاضرة دي لسه.</div>';

    $$("[data-del-q]", listBox).forEach(function (b) {
      b.onclick = async function () {
        if (!confirm("تحذف السؤال ده؟")) return;
        try { await DB.admin.deleteHomeworkQuestion(b.dataset.delQ); toast("اتحذف", "ok"); paintHomework(lessonId); }
        catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      };
    });

    /* التصحيح نفسه بقى في شاشة «تصحيح الواجب» — هنا بس عدّاد ولينك */
    var pending = ans.filter(function (a) { return a.status === "review"; }).length;
    ansBox.innerHTML = pending
      ? '<div class="hw-queue-note">فيه ' + num(pending) + ' إجابة محتاجة تصحيح' +
        '<button class="mini-btn" type="button" data-go-grading="1">افتح طابور التصحيح ←</button></div>'
      : '<div class="hw-queue-note is-clear">مفيش إجابات محتاجة تصحيح على المحاضرة دي.</div>';

    $$("[data-go-grading]", ansBox).forEach(function (b) {
      b.onclick = function () { openGrading(lessonId); };
    });
  }

  function paintLectureQuiz(lesson, course) {
    var box = $("#lect-quiz-list");
    if (!box) return;
    var g = course ? course.grade : S.grade;
    var list = S.exams.filter(function (e) {
      if (e.kind === "final") return false;
      if (g && e.grade && e.grade !== g) return false;
      return (e.scope_flags || []).indexOf("single") > -1 || !(e.scope_flags || []).length;
    });
    var c = $("#lect-quiz-count"); if (c) c.textContent = num(list.length) + " اختبار";
    box.innerHTML = list.length ? list.map(function (e) {
      return '<div class="admin-item"><div class="t"><h4>' + esc(e.title) + "</h4>" +
        '<div class="s">' + num(e.duration_minutes) + " دقيقة · " + num(e.total_mark) + " درجة · " + num(e.qcount || 0) + " سؤال</div></div>" +
        '<div class="row-actions"><span class="badge ' + (e.status === "published" ? "badge-active" : "badge-pending") + '">' +
        (e.status === "published" ? "منشور" : "مسودة") + '</span><button class="mini-btn" data-open-exam="' + e.id + '">الأسئلة</button></div></div>';
    }).join("") : '<div class="empty">مفيش اختبار على المحاضرة دي لسه.</div>';

    $$("[data-open-exam]", box).forEach(function (b) {
      b.onclick = function () { goPanel("exams"); waitFor('[data-ex-edit="' + b.dataset.openExam + '"]', function (el) { el.click(); }); };
    });
  }

  /* =========================================================
     تصحيح الواجب: طابور واحد لكل الإجابات المحتاجة تصحيح
     ========================================================= */
  var GR = { pkg: "", lesson: "", rows: [] };

  function openGrading(lessonId) {
    GR.pkg = "";
    GR.lesson = lessonId || "";
    if (goPanel("grading")) renderGrading();
  }

  async function renderGrading() {
    var box = $("#grading-body");
    if (!box) return;
    box.innerHTML = '<div class="empty">بيتحمّل…</div>';
    var rows = [];
    try { rows = await DB.admin.pendingHomework(); } catch (e) { rows = []; }
    GR.rows = rows || [];
    if (!S.bundles.length) { try { await loadAll(); } catch (e) {} }

    var pkgSel = $("#grading-pkg"), lesSel = $("#grading-lesson"), cnt = $("#grading-count");
    if (cnt) cnt.textContent = num(GR.rows.length) + " إجابة";

    if (pkgSel) {
      var cids = GR.rows.map(function (r) { return r.course_id; }).filter(Boolean);
      var pkgs = S.bundles.filter(function (b) {
        return (b.course_ids || []).some(function (id) { return cids.indexOf(id) > -1; });
      });
      pkgSel.innerHTML = '<option value="">كل الباقات</option>' + pkgs.map(function (b) {
        return '<option value="' + b.id + '"' + (GR.pkg === b.id ? " selected" : "") + ">" + esc(b.title) + "</option>";
      }).join("");
      pkgSel.onchange = function () { GR.pkg = pkgSel.value; paintGradingList(); };
    }

    if (lesSel) {
      var seen = {};
      var opts = GR.rows.filter(function (r) {
        if (!r.lesson_id || seen[r.lesson_id]) return false;
        seen[r.lesson_id] = 1; return true;
      }).map(function (r) {
        return '<option value="' + r.lesson_id + '"' + (GR.lesson === r.lesson_id ? " selected" : "") + ">" + esc(r.lesson_title || "محاضرة") + "</option>";
      }).join("");
      lesSel.innerHTML = '<option value="">كل المحاضرات</option>' + opts;
      lesSel.onchange = function () { GR.lesson = lesSel.value; paintGradingList(); };
    }

    paintGradingList();
  }

  function paintGradingList() {
    var box = $("#grading-body");
    if (!box) return;
    var rows = GR.rows.slice();
    if (GR.pkg) {
      var b = S.bundles.filter(function (x) { return x.id === GR.pkg; })[0];
      var ids = (b && b.course_ids) || [];
      rows = rows.filter(function (r) { return ids.indexOf(r.course_id) > -1; });
    }
    if (GR.lesson) rows = rows.filter(function (r) { return r.lesson_id === GR.lesson; });

    if (!rows.length) {
      box.innerHTML = '<div class="empty">' + (GR.rows.length ? "مفيش إجابات في الفلتر ده." : "مفيش إجابات محتاجة تصحيح — كل حاجة متصحّحة.") + "</div>";
      return;
    }

    box.innerHTML = rows.map(function (a) {
      return '<div class="admin-item">' +
        '<div class="t">' +
          '<h4>' + esc(a.student_name) +
            ' <span class="muted" style="font-weight:400; font-size:.78rem">· ' + esc(a.course_title || "") + " › " + esc(a.lesson_title || "") + "</span></h4>" +
          '<div class="hw-answer hw-q">السؤال: ' + esc(a.prompt || "") + "</div>" +
          '<div class="hw-answer"><b>إجابته:</b> ' + esc(a.answer || "") + "</div>" +
          '<div class="hw-answer"><b>الإجابة المتوقعة:</b> ' + (a.expected_answer ? esc(a.expected_answer) : "<span class='muted'>مش محددة</span>") + "</div>" +
        "</div>" +
        '<div class="row-actions">' +
          '<button class="mini-btn" data-rv="' + a.id + '" data-to="accepted">قبول</button>' +
          '<button class="mini-btn danger" data-rv="' + a.id + '" data-to="rejected">رفض</button>' +
        "</div></div>";
    }).join("");

    $$("[data-rv]", box).forEach(function (btn) {
      btn.onclick = async function () {
        btn.disabled = true;
        try {
          await DB.admin.reviewHomeworkAnswer(btn.dataset.rv, btn.dataset.to);
          toast(btn.dataset.to === "accepted" ? "اتقبلت" : "اترفضت", "ok");
          await renderGrading();
        } catch (e) { toast(e.message || "حصلت مشكلة", "err"); btn.disabled = false; }
      };
    });
  }

  /* =========================================================
     التشغيل
     ========================================================= */
  function boot() {
    var nav = $('.adm-groups [data-panel="courses"]');
    if (nav) {
      nav.addEventListener("click", function () {
        var leg = $("#courses-legacy"); if (leg) leg.classList.add("hide");
        var dr = $("#doors-wrap"); if (dr) dr.classList.remove("hide");
        renderDoors();
      });
    }
    var leg = $("#courses-legacy");
    var backLink = $("#doors-legacy-link");
    if (backLink) backLink.onclick = function (ev) {
      ev.preventDefault();
      if (leg) leg.classList.remove("hide");
      var dr = $("#doors-wrap"); if (dr) dr.classList.add("hide");
      try { document.getElementById("courses-list").scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
    };
    var gnav = $('.adm-groups [data-panel="grading"]');
    if (gnav) gnav.addEventListener("click", function () { GR.pkg = ""; GR.lesson = ""; renderGrading(); });
    renderDoors();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 300); });
  else setTimeout(boot, 300);
})();
/* ---- QR (qrcode-generator, MIT — Kazuhiko Arase) ---- */
(function(){
var qrcode=function(){var t=function(t,r){var e=t,n=g[r],o=null,i=0,a=null,u=[],f={},c=function(t,r){o=function(t){for(var r=new Array(t),e=0;e<t;e+=1){r[e]=new Array(t);for(var n=0;n<t;n+=1)r[e][n]=null}return r}(i=4*e+17),l(0,0),l(i-7,0),l(0,i-7),s(),h(),d(t,r),e>=7&&v(t),null==a&&(a=p(e,n,u)),w(a,r)},l=function(t,r){for(var e=-1;e<=7;e+=1)if(!(t+e<=-1||i<=t+e))for(var n=-1;n<=7;n+=1)r+n<=-1||i<=r+n||(o[t+e][r+n]=0<=e&&e<=6&&(0==n||6==n)||0<=n&&n<=6&&(0==e||6==e)||2<=e&&e<=4&&2<=n&&n<=4)},h=function(){for(var t=8;t<i-8;t+=1)null==o[t][6]&&(o[t][6]=t%2==0);for(var r=8;r<i-8;r+=1)null==o[6][r]&&(o[6][r]=r%2==0)},s=function(){for(var t=B.getPatternPosition(e),r=0;r<t.length;r+=1)for(var n=0;n<t.length;n+=1){var i=t[r],a=t[n];if(null==o[i][a])for(var u=-2;u<=2;u+=1)for(var f=-2;f<=2;f+=1)o[i+u][a+f]=-2==u||2==u||-2==f||2==f||0==u&&0==f}},v=function(t){for(var r=B.getBCHTypeNumber(e),n=0;n<18;n+=1){var a=!t&&1==(r>>n&1);o[Math.floor(n/3)][n%3+i-8-3]=a}for(n=0;n<18;n+=1){a=!t&&1==(r>>n&1);o[n%3+i-8-3][Math.floor(n/3)]=a}},d=function(t,r){for(var e=n<<3|r,a=B.getBCHTypeInfo(e),u=0;u<15;u+=1){var f=!t&&1==(a>>u&1);u<6?o[u][8]=f:u<8?o[u+1][8]=f:o[i-15+u][8]=f}for(u=0;u<15;u+=1){f=!t&&1==(a>>u&1);u<8?o[8][i-u-1]=f:u<9?o[8][15-u-1+1]=f:o[8][15-u-1]=f}o[i-8][8]=!t},w=function(t,r){for(var e=-1,n=i-1,a=7,u=0,f=B.getMaskFunction(r),c=i-1;c>0;c-=2)for(6==c&&(c-=1);;){for(var g=0;g<2;g+=1)if(null==o[n][c-g]){var l=!1;u<t.length&&(l=1==(t[u]>>>a&1)),f(n,c-g)&&(l=!l),o[n][c-g]=l,-1==(a-=1)&&(u+=1,a=7)}if((n+=e)<0||i<=n){n-=e,e=-e;break}}},p=function(t,r,e){for(var n=A.getRSBlocks(t,r),o=b(),i=0;i<e.length;i+=1){var a=e[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var u=0;for(i=0;i<n.length;i+=1)u+=n[i].dataCount;if(o.getLengthInBits()>8*u)throw"code length overflow. ("+o.getLengthInBits()+">"+8*u+")";for(o.getLengthInBits()+4<=8*u&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=8*u||(o.put(236,8),o.getLengthInBits()>=8*u));)o.put(17,8);return function(t,r){for(var e=0,n=0,o=0,i=new Array(r.length),a=new Array(r.length),u=0;u<r.length;u+=1){var f=r[u].dataCount,c=r[u].totalCount-f;n=Math.max(n,f),o=Math.max(o,c),i[u]=new Array(f);for(var g=0;g<i[u].length;g+=1)i[u][g]=255&t.getBuffer()[g+e];e+=f;var l=B.getErrorCorrectPolynomial(c),h=k(i[u],l.getLength()-1).mod(l);for(a[u]=new Array(l.getLength()-1),g=0;g<a[u].length;g+=1){var s=g+h.getLength()-a[u].length;a[u][g]=s>=0?h.getAt(s):0}}var v=0;for(g=0;g<r.length;g+=1)v+=r[g].totalCount;var d=new Array(v),w=0;for(g=0;g<n;g+=1)for(u=0;u<r.length;u+=1)g<i[u].length&&(d[w]=i[u][g],w+=1);for(g=0;g<o;g+=1)for(u=0;u<r.length;u+=1)g<a[u].length&&(d[w]=a[u][g],w+=1);return d}(o,n)};f.addData=function(t,r){var e=null;switch(r=r||"Byte"){case"Numeric":e=M(t);break;case"Alphanumeric":e=x(t);break;case"Byte":e=m(t);break;case"Kanji":e=L(t);break;default:throw"mode:"+r}u.push(e),a=null},f.isDark=function(t,r){if(t<0||i<=t||r<0||i<=r)throw t+","+r;return o[t][r]},f.getModuleCount=function(){return i},f.make=function(){if(e<1){for(var t=1;t<40;t++){for(var r=A.getRSBlocks(t,n),o=b(),i=0;i<u.length;i++){var a=u[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var g=0;for(i=0;i<r.length;i++)g+=r[i].dataCount;if(o.getLengthInBits()<=8*g)break}e=t}c(!1,function(){for(var t=0,r=0,e=0;e<8;e+=1){c(!0,e);var n=B.getLostPoint(f);(0==e||t>n)&&(t=n,r=e)}return r}())},f.createTableTag=function(t,r){t=t||2;var e="";e+='<table style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: "+(r=void 0===r?4*t:r)+"px;",e+='">',e+="<tbody>";for(var n=0;n<f.getModuleCount();n+=1){e+="<tr>";for(var o=0;o<f.getModuleCount();o+=1)e+='<td style="',e+=" border-width: 0px; border-style: none;",e+=" border-collapse: collapse;",e+=" padding: 0px; margin: 0px;",e+=" width: "+t+"px;",e+=" height: "+t+"px;",e+=" background-color: ",e+=f.isDark(n,o)?"#000000":"#ffffff",e+=";",e+='"/>';e+="</tr>"}return e+="</tbody>",e+="</table>"},f.createSvgTag=function(t,r,e,n){var o={};"object"==typeof arguments[0]&&(t=(o=arguments[0]).cellSize,r=o.margin,e=o.alt,n=o.title),t=t||2,r=void 0===r?4*t:r,(e="string"==typeof e?{text:e}:e||{}).text=e.text||null,e.id=e.text?e.id||"qrcode-description":null,(n="string"==typeof n?{text:n}:n||{}).text=n.text||null,n.id=n.text?n.id||"qrcode-title":null;var i,a,u,c,g=f.getModuleCount()*t+2*r,l="";for(c="l"+t+",0 0,"+t+" -"+t+",0 0,-"+t+"z ",l+='<svg version="1.1" xmlns="http://www.w3.org/2000/svg"',l+=o.scalable?"":' width="'+g+'px" height="'+g+'px"',l+=' viewBox="0 0 '+g+" "+g+'" ',l+=' preserveAspectRatio="xMinYMin meet"',l+=n.text||e.text?' role="img" aria-labelledby="'+y([n.id,e.id].join(" ").trim())+'"':"",l+=">",l+=n.text?'<title id="'+y(n.id)+'">'+y(n.text)+"</title>":"",l+=e.text?'<description id="'+y(e.id)+'">'+y(e.text)+"</description>":"",l+='<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>',l+='<path d="',a=0;a<f.getModuleCount();a+=1)for(u=a*t+r,i=0;i<f.getModuleCount();i+=1)f.isDark(a,i)&&(l+="M"+(i*t+r)+","+u+c);return l+='" stroke="transparent" fill="black"/>',l+="</svg>"},f.createDataURL=function(t,r){t=t||2,r=void 0===r?4*t:r;var e=f.getModuleCount()*t+2*r,n=r,o=e-r;return I(e,e,function(r,e){if(n<=r&&r<o&&n<=e&&e<o){var i=Math.floor((r-n)/t),a=Math.floor((e-n)/t);return f.isDark(a,i)?0:1}return 1})},f.createImgTag=function(t,r,e){t=t||2,r=void 0===r?4*t:r;var n=f.getModuleCount()*t+2*r,o="";return o+="<img",o+=' src="',o+=f.createDataURL(t,r),o+='"',o+=' width="',o+=n,o+='"',o+=' height="',o+=n,o+='"',e&&(o+=' alt="',o+=y(e),o+='"'),o+="/>"};var y=function(t){for(var r="",e=0;e<t.length;e+=1){var n=t.charAt(e);switch(n){case"<":r+="&lt;";break;case">":r+="&gt;";break;case"&":r+="&amp;";break;case'"':r+="&quot;";break;default:r+=n}}return r};return f.createASCII=function(t,r){if((t=t||1)<2)return function(t){t=void 0===t?2:t;var r,e,n,o,i,a=1*f.getModuleCount()+2*t,u=t,c=a-t,g={"██":"█","█ ":"▀"," █":"▄","  ":" "},l={"██":"▀","█ ":"▀"," █":" ","  ":" "},h="";for(r=0;r<a;r+=2){for(n=Math.floor((r-u)/1),o=Math.floor((r+1-u)/1),e=0;e<a;e+=1)i="█",u<=e&&e<c&&u<=r&&r<c&&f.isDark(n,Math.floor((e-u)/1))&&(i=" "),u<=e&&e<c&&u<=r+1&&r+1<c&&f.isDark(o,Math.floor((e-u)/1))?i+=" ":i+="█",h+=t<1&&r+1>=c?l[i]:g[i];h+="\n"}return a%2&&t>0?h.substring(0,h.length-a-1)+Array(a+1).join("▀"):h.substring(0,h.length-1)}(r);t-=1,r=void 0===r?2*t:r;var e,n,o,i,a=f.getModuleCount()*t+2*r,u=r,c=a-r,g=Array(t+1).join("██"),l=Array(t+1).join("  "),h="",s="";for(e=0;e<a;e+=1){for(o=Math.floor((e-u)/t),s="",n=0;n<a;n+=1)i=1,u<=n&&n<c&&u<=e&&e<c&&f.isDark(o,Math.floor((n-u)/t))&&(i=0),s+=i?g:l;for(o=0;o<t;o+=1)h+=s+"\n"}return h.substring(0,h.length-1)},f.renderTo2dContext=function(t,r){r=r||2;for(var e=f.getModuleCount(),n=0;n<e;n++)for(var o=0;o<e;o++)t.fillStyle=f.isDark(n,o)?"black":"white",t.fillRect(n*r,o*r,r,r)},f};t.stringToBytes=(t.stringToBytesFuncs={default:function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);r.push(255&n)}return r}}).default,t.createStringToBytes=function(t,r){var e=function(){for(var e=S(t),n=function(){var t=e.read();if(-1==t)throw"eof";return t},o=0,i={};;){var a=e.read();if(-1==a)break;var u=n(),f=n()<<8|n();i[String.fromCharCode(a<<8|u)]=f,o+=1}if(o!=r)throw o+" != "+r;return i}(),n="?".charCodeAt(0);return function(t){for(var r=[],o=0;o<t.length;o+=1){var i=t.charCodeAt(o);if(i<128)r.push(i);else{var a=e[t.charAt(o)];"number"==typeof a?(255&a)==a?r.push(a):(r.push(a>>>8),r.push(255&a)):r.push(n)}}return r}};var r,e,n,o,i,a=1,u=2,f=4,c=8,g={L:1,M:0,Q:3,H:2},l=0,h=1,s=2,v=3,d=4,w=5,p=6,y=7,B=(r=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,n=7973,i=function(t){for(var r=0;0!=t;)r+=1,t>>>=1;return r},(o={}).getBCHTypeInfo=function(t){for(var r=t<<10;i(r)-i(e)>=0;)r^=e<<i(r)-i(e);return 21522^(t<<10|r)},o.getBCHTypeNumber=function(t){for(var r=t<<12;i(r)-i(n)>=0;)r^=n<<i(r)-i(n);return t<<12|r},o.getPatternPosition=function(t){return r[t-1]},o.getMaskFunction=function(t){switch(t){case l:return function(t,r){return(t+r)%2==0};case h:return function(t,r){return t%2==0};case s:return function(t,r){return r%3==0};case v:return function(t,r){return(t+r)%3==0};case d:return function(t,r){return(Math.floor(t/2)+Math.floor(r/3))%2==0};case w:return function(t,r){return t*r%2+t*r%3==0};case p:return function(t,r){return(t*r%2+t*r%3)%2==0};case y:return function(t,r){return(t*r%3+(t+r)%2)%2==0};default:throw"bad maskPattern:"+t}},o.getErrorCorrectPolynomial=function(t){for(var r=k([1],0),e=0;e<t;e+=1)r=r.multiply(k([1,C.gexp(e)],0));return r},o.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case a:return 10;case u:return 9;case f:case c:return 8;default:throw"mode:"+t}else if(r<27)switch(t){case a:return 12;case u:return 11;case f:return 16;case c:return 10;default:throw"mode:"+t}else{if(!(r<41))throw"type:"+r;switch(t){case a:return 14;case u:return 13;case f:return 16;case c:return 12;default:throw"mode:"+t}}},o.getLostPoint=function(t){for(var r=t.getModuleCount(),e=0,n=0;n<r;n+=1)for(var o=0;o<r;o+=1){for(var i=0,a=t.isDark(n,o),u=-1;u<=1;u+=1)if(!(n+u<0||r<=n+u))for(var f=-1;f<=1;f+=1)o+f<0||r<=o+f||0==u&&0==f||a==t.isDark(n+u,o+f)&&(i+=1);i>5&&(e+=3+i-5)}for(n=0;n<r-1;n+=1)for(o=0;o<r-1;o+=1){var c=0;t.isDark(n,o)&&(c+=1),t.isDark(n+1,o)&&(c+=1),t.isDark(n,o+1)&&(c+=1),t.isDark(n+1,o+1)&&(c+=1),0!=c&&4!=c||(e+=3)}for(n=0;n<r;n+=1)for(o=0;o<r-6;o+=1)t.isDark(n,o)&&!t.isDark(n,o+1)&&t.isDark(n,o+2)&&t.isDark(n,o+3)&&t.isDark(n,o+4)&&!t.isDark(n,o+5)&&t.isDark(n,o+6)&&(e+=40);for(o=0;o<r;o+=1)for(n=0;n<r-6;n+=1)t.isDark(n,o)&&!t.isDark(n+1,o)&&t.isDark(n+2,o)&&t.isDark(n+3,o)&&t.isDark(n+4,o)&&!t.isDark(n+5,o)&&t.isDark(n+6,o)&&(e+=40);var g=0;for(o=0;o<r;o+=1)for(n=0;n<r;n+=1)t.isDark(n,o)&&(g+=1);return e+=Math.abs(100*g/r/r-50)/5*10},o),C=function(){for(var t=new Array(256),r=new Array(256),e=0;e<8;e+=1)t[e]=1<<e;for(e=8;e<256;e+=1)t[e]=t[e-4]^t[e-5]^t[e-6]^t[e-8];for(e=0;e<255;e+=1)r[t[e]]=e;var n={glog:function(t){if(t<1)throw"glog("+t+")";return r[t]},gexp:function(r){for(;r<0;)r+=255;for(;r>=256;)r-=255;return t[r]}};return n}();function k(t,r){if(void 0===t.length)throw t.length+"/"+r;var e=function(){for(var e=0;e<t.length&&0==t[e];)e+=1;for(var n=new Array(t.length-e+r),o=0;o<t.length-e;o+=1)n[o]=t[o+e];return n}(),n={getAt:function(t){return e[t]},getLength:function(){return e.length},multiply:function(t){for(var r=new Array(n.getLength()+t.getLength()-1),e=0;e<n.getLength();e+=1)for(var o=0;o<t.getLength();o+=1)r[e+o]^=C.gexp(C.glog(n.getAt(e))+C.glog(t.getAt(o)));return k(r,0)},mod:function(t){if(n.getLength()-t.getLength()<0)return n;for(var r=C.glog(n.getAt(0))-C.glog(t.getAt(0)),e=new Array(n.getLength()),o=0;o<n.getLength();o+=1)e[o]=n.getAt(o);for(o=0;o<t.getLength();o+=1)e[o]^=C.gexp(C.glog(t.getAt(o))+r);return k(e,0).mod(t)}};return n}var A=function(){var t=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],r=function(t,r){var e={};return e.totalCount=t,e.dataCount=r,e},e={};return e.getRSBlocks=function(e,n){var o=function(r,e){switch(e){case g.L:return t[4*(r-1)+0];case g.M:return t[4*(r-1)+1];case g.Q:return t[4*(r-1)+2];case g.H:return t[4*(r-1)+3];default:return}}(e,n);if(void 0===o)throw"bad rs block @ typeNumber:"+e+"/errorCorrectionLevel:"+n;for(var i=o.length/3,a=[],u=0;u<i;u+=1)for(var f=o[3*u+0],c=o[3*u+1],l=o[3*u+2],h=0;h<f;h+=1)a.push(r(c,l));return a},e}(),b=function(){var t=[],r=0,e={getBuffer:function(){return t},getAt:function(r){var e=Math.floor(r/8);return 1==(t[e]>>>7-r%8&1)},put:function(t,r){for(var n=0;n<r;n+=1)e.putBit(1==(t>>>r-n-1&1))},getLengthInBits:function(){return r},putBit:function(e){var n=Math.floor(r/8);t.length<=n&&t.push(0),e&&(t[n]|=128>>>r%8),r+=1}};return e},M=function(t){var r=a,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+2<r.length;)t.put(o(r.substring(n,n+3)),10),n+=3;n<r.length&&(r.length-n==1?t.put(o(r.substring(n,n+1)),4):r.length-n==2&&t.put(o(r.substring(n,n+2)),7))}},o=function(t){for(var r=0,e=0;e<t.length;e+=1)r=10*r+i(t.charAt(e));return r},i=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);throw"illegal char :"+t};return n},x=function(t){var r=u,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+1<r.length;)t.put(45*o(r.charAt(n))+o(r.charAt(n+1)),11),n+=2;n<r.length&&t.put(o(r.charAt(n)),6)}},o=function(t){if("0"<=t&&t<="9")return t.charCodeAt(0)-"0".charCodeAt(0);if("A"<=t&&t<="Z")return t.charCodeAt(0)-"A".charCodeAt(0)+10;switch(t){case" ":return 36;case"$":return 37;case"%":return 38;case"*":return 39;case"+":return 40;case"-":return 41;case".":return 42;case"/":return 43;case":":return 44;default:throw"illegal char :"+t}};return n},m=function(r){var e=f,n=t.stringToBytes(r),o={getMode:function(){return e},getLength:function(t){return n.length},write:function(t){for(var r=0;r<n.length;r+=1)t.put(n[r],8)}};return o},L=function(r){var e=c,n=t.stringToBytesFuncs.SJIS;if(!n)throw"sjis not supported.";!function(){var t=n("友");if(2!=t.length||38726!=(t[0]<<8|t[1]))throw"sjis not supported."}();var o=n(r),i={getMode:function(){return e},getLength:function(t){return~~(o.length/2)},write:function(t){for(var r=o,e=0;e+1<r.length;){var n=(255&r[e])<<8|255&r[e+1];if(33088<=n&&n<=40956)n-=33088;else{if(!(57408<=n&&n<=60351))throw"illegal char at "+(e+1)+"/"+n;n-=49472}n=192*(n>>>8&255)+(255&n),t.put(n,13),e+=2}if(e<r.length)throw"illegal char at "+(e+1)}};return i},D=function(){var t=[],r={writeByte:function(r){t.push(255&r)},writeShort:function(t){r.writeByte(t),r.writeByte(t>>>8)},writeBytes:function(t,e,n){e=e||0,n=n||t.length;for(var o=0;o<n;o+=1)r.writeByte(t[o+e])},writeString:function(t){for(var e=0;e<t.length;e+=1)r.writeByte(t.charCodeAt(e))},toByteArray:function(){return t},toString:function(){var r="";r+="[";for(var e=0;e<t.length;e+=1)e>0&&(r+=","),r+=t[e];return r+="]"}};return r},S=function(t){var r=t,e=0,n=0,o=0,i={read:function(){for(;o<8;){if(e>=r.length){if(0==o)return-1;throw"unexpected end of file./"+o}var t=r.charAt(e);if(e+=1,"="==t)return o=0,-1;t.match(/^\s$/)||(n=n<<6|a(t.charCodeAt(0)),o+=6)}var i=n>>>o-8&255;return o-=8,i}},a=function(t){if(65<=t&&t<=90)return t-65;if(97<=t&&t<=122)return t-97+26;if(48<=t&&t<=57)return t-48+52;if(43==t)return 62;if(47==t)return 63;throw"c:"+t};return i},I=function(t,r,e){for(var n=function(t,r){var e=t,n=r,o=new Array(t*r),i={setPixel:function(t,r,n){o[r*e+t]=n},write:function(t){t.writeString("GIF87a"),t.writeShort(e),t.writeShort(n),t.writeByte(128),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(255),t.writeByte(255),t.writeByte(255),t.writeString(","),t.writeShort(0),t.writeShort(0),t.writeShort(e),t.writeShort(n),t.writeByte(0);var r=a(2);t.writeByte(2);for(var o=0;r.length-o>255;)t.writeByte(255),t.writeBytes(r,o,255),o+=255;t.writeByte(r.length-o),t.writeBytes(r,o,r.length-o),t.writeByte(0),t.writeString(";")}},a=function(t){for(var r=1<<t,e=1+(1<<t),n=t+1,i=u(),a=0;a<r;a+=1)i.add(String.fromCharCode(a));i.add(String.fromCharCode(r)),i.add(String.fromCharCode(e));var f,c,g,l=D(),h=(f=l,c=0,g=0,{write:function(t,r){if(t>>>r!=0)throw"length over";for(;c+r>=8;)f.writeByte(255&(t<<c|g)),r-=8-c,t>>>=8-c,g=0,c=0;g|=t<<c,c+=r},flush:function(){c>0&&f.writeByte(g)}});h.write(r,n);var s=0,v=String.fromCharCode(o[s]);for(s+=1;s<o.length;){var d=String.fromCharCode(o[s]);s+=1,i.contains(v+d)?v+=d:(h.write(i.indexOf(v),n),i.size()<4095&&(i.size()==1<<n&&(n+=1),i.add(v+d)),v=d)}return h.write(i.indexOf(v),n),h.write(e,n),h.flush(),l.toByteArray()},u=function(){var t={},r=0,e={add:function(n){if(e.contains(n))throw"dup key:"+n;t[n]=r,r+=1},size:function(){return r},indexOf:function(r){return t[r]},contains:function(r){return void 0!==t[r]}};return e};return i}(t,r),o=0;o<r;o+=1)for(var i=0;i<t;i+=1)n.setPixel(i,o,e(i,o));var a=D();n.write(a);for(var u=function(){var t=0,r=0,e=0,n="",o={},i=function(t){n+=String.fromCharCode(a(63&t))},a=function(t){if(t<0);else{if(t<26)return 65+t;if(t<52)return t-26+97;if(t<62)return t-52+48;if(62==t)return 43;if(63==t)return 47}throw"n:"+t};return o.writeByte=function(n){for(t=t<<8|255&n,r+=8,e+=1;r>=6;)i(t>>>r-6),r-=6},o.flush=function(){if(r>0&&(i(t<<6-r),t=0,r=0),e%3!=0)for(var o=3-e%3,a=0;a<o;a+=1)n+="="},o.toString=function(){return n},o}(),f=a.toByteArray(),c=0;c<f.length;c+=1)u.writeByte(f[c]);return u.flush(),"data:image/gif;base64,"+u};return t}();qrcode.stringToBytesFuncs["UTF-8"]=function(t){return function(t){for(var r=[],e=0;e<t.length;e++){var n=t.charCodeAt(e);n<128?r.push(n):n<2048?r.push(192|n>>6,128|63&n):n<55296||n>=57344?r.push(224|n>>12,128|n>>6&63,128|63&n):(e++,n=65536+((1023&n)<<10|1023&t.charCodeAt(e)),r.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|63&n))}return r}(t)},function(t){"function"==typeof define&&define.amd?define([],t):"object"==typeof exports&&(module.exports=t())}(function(){return qrcode});
window.__QR = qrcode;
})();


/* =========================================================
   أدوات المنصة (إضافات) — لوحة واحدة فيها كل الجديد
   استعادة كلمة السر · تأكيد الأرقام · أكواد الخصم ·
   إشعارات الطلاب · التقرير الأسبوعي · QR · شروح الامتحانات
   ========================================================= */
(function () {
  "use strict";
  var DB = window.DB, X = window.X, UI = window.UI;
  if (!DB || !X) return;
  var esc = X.esc, num = X.num, icon = X.icon;
  var toast = UI.toast || function () { };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LIVE = X.live;

  var SEED = {
    password_reset_requests: [
      { id: "pr1", phone: "01122334455", student_id: "u-sara", status: "pending", created_at: new Date(Date.now() - 36e5).toISOString() },
      { id: "pr2", phone: "01099998888", student_id: null, status: "pending", created_at: new Date(Date.now() - 9e6).toISOString() }
    ],
    discount_codes: [
      { id: "d1", code: "WELCOME10", kind: "percent", value: 10, max_uses: 0, uses: 4, is_active: true, note: "خصم الترحيب", course_id: null },
      { id: "d2", code: "TERM50", kind: "amount", value: 50, max_uses: 20, uses: 3, is_active: true, note: "خصم الترم", course_id: null }
    ],
    student_notices: [
      { id: "n1", student_id: null, title: "مراجعة ليلة الامتحان", body: "المراجعة النهائية نزلت على المنصة.", kind: "info", created_at: new Date().toISOString() }
    ]
  };

  function tab(name) {
    if (!LIVE) { var r = X.dtab(name, SEED[name] || []); return r.slice(); }
    return null;
  }
  async function rows(table, q) {
    if (LIVE) return (await X.rest(table + (q ? "?" + q : ""))) || [];
    return tab(table);
  }
  async function insert(table, obj) {
    if (LIVE) {
      var r = await X.rest(table, { method: "POST", body: obj, prefer: "return=representation" });
      return (r && r[0]) || obj;
    }
    var list = X.dtab(table, SEED[table] || []);
    obj.id = obj.id || ("x" + Date.now() + Math.random().toString(36).slice(2, 5));
    obj.created_at = obj.created_at || new Date().toISOString();
    list.push(obj); X.dsave(table, list); return obj;
  }
  async function patch(table, q, obj) {
    if (LIVE) return await X.rest(table + "?" + q, { method: "PATCH", body: obj, prefer: "return=representation" });
    return [obj];
  }
  async function drop(table, q) {
    if (LIVE) return await X.rest(table + "?" + q, { method: "DELETE" });
    return true;
  }
  function ago(iso) {
    var t = new Date(iso || 0).getTime();
    if (!t) return "";
    var m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return "منذ " + num(m) + " دقيقة";
    var h = Math.round(m / 60);
    if (h < 24) return "منذ " + num(h) + " ساعة";
    return "منذ " + num(Math.round(h / 24)) + " يوم";
  }
  function waFor(phone, txt) {
    try { return UI.waLinkTo(phone, txt) || ""; } catch (e) { return ""; }
  }

  /* ---------------- الهيكل ---------------- */
  var TABS = [
    { k: "pw", t: "استعادة كلمة السر", ic: "lock" },
    { k: "phone", t: "تأكيد الأرقام", ic: "phone" },
    { k: "disc", t: "أكواد الخصم", ic: "card" },
    { k: "notices", t: "إشعارات الطلاب", ic: "bell" },
    { k: "report", t: "التقرير الأسبوعي", ic: "timeline" },
    { k: "qr", t: "QR للطباعة", ic: "scroll" },
    { k: "explain", t: "شروح الامتحانات", ic: "quiz" }
  ];
  var CUR = "pw";

  function mount() {
    var body = $("#x-body");
    if (!body) return;
    if (!body.dataset.on) {
      body.dataset.on = "1";
      $$("#x-tabs [data-xt]").forEach(function (b) {
        b.onclick = function () {
          $$("#x-tabs [data-xt]").forEach(function (x) { x.classList.toggle("is-on", x === b); });
          CUR = b.dataset.xt;
          render();
        };
      });
    }
    render();
  }
  function render() {
    var body = $("#x-body");
    if (!body) return;
    body.innerHTML = '<div class="empty">بيتحمّل…</div>';
    var fn = { pw: tabPw, phone: tabPhone, disc: tabDisc, notices: tabNotices, report: tabReport, qr: tabQr, explain: tabExplain }[CUR];
    if (fn) fn(body);
  }

  /* ---------------- ١) استعادة كلمة السر ---------------- */
  async function tabPw(body) {
    var list = [];
    try { list = await rows("password_reset_requests", "select=*&status=eq.pending&order=created_at.desc&limit=50"); }
    catch (e) { body.innerHTML = errBox(e); return; }
    if (!LIVE) list = list.filter(function (r) { return r.status === "pending"; });

    body.innerHTML =
      '<div class="x-note">' + icon("lock") + '<div>الطالب بيدوس «نسيت كلمة السر» في صفحة الدخول ويكتب رقمه. ' +
      "الطلب بيوصلك هنا — دوس «موافقة» فيتعمل له كلمة سر مؤقتة، وانت اللي تبعتها له على واتساب.</div></div>" +
      (list.length ? list.map(function (r) {
        var wa = waFor(r.phone, "أهلاً، دي كلمة السر المؤقتة بتاعتك على منصة الوالي: ");
        return '<div class="admin-item" data-pw="' + esc(r.id) + '"><div class="t">' +
          "<h4>" + esc(r.phone) + (r.student_id ? ' <span class="badge badge-free">الرقم مسجّل</span>' : ' <span class="badge">الرقم مش مسجّل</span>') + "</h4>" +
          '<div class="s">' + esc(ago(r.created_at)) + "</div></div>" +
          '<div class="row-actions"><button class="btn btn-primary btn-sm" data-ok="' + esc(r.id) + '">موافقة</button>' +
          '<button class="mini-btn danger" data-no="' + esc(r.id) + '">رفض</button></div></div>';
      }).join("") : '<div class="empty">مفيش طلبات مستنية دلوقتي.</div>') +
      '<div id="x-pw-out" style="margin-top:14px"></div>';

    $$("[data-ok]", body).forEach(function (b) {
      b.onclick = async function () {
        b.disabled = true; b.textContent = "بيبعت…";
        try {
          var r = LIVE ? await X.rpc("admin_approve_password_reset", { p_id: b.dataset.ok })
            : { ok: true, password: "AW12345678" };
          if (!r || !r.ok) {
            toast(r && r.error === "nouser" ? "الرقم مش مسجّل على المنصة" : "مش قادر أعمل كلمة سر", "err");
            b.disabled = false; b.textContent = "موافقة";
            return;
          }
          var row = list.filter(function (x) { return x.id === b.dataset.ok; })[0] || {};
          var wa = waFor(row.phone, "أهلاً، دي كلمة السر المؤقتة بتاعتك على منصة الوالي: " + r.password + " — غيّرها بعد ما تدخل.");
          $("#x-pw-out").innerHTML =
            '<div class="x-note ok">' + icon("check") + "<div><b>كلمة السر المؤقتة: <span style='font-family:monospace;font-size:1.05rem'>" + esc(r.password) + "</span></b>" +
            "<p style='margin:6px 0 0;font-size:.82rem'>ابعتها للطالب على واتساب. الطالب يقدر يغيّرها بعد الدخول.</p></div></div>" +
            '<div class="btn-row" style="margin-top:10px">' +
            '<button class="btn btn-primary btn-sm" type="button" id="x-pw-copy">انسخ كلمة السر</button>' +
            (wa ? '<a class="btn btn-ghost btn-sm" href="' + esc(wa) + '" target="_blank" rel="noopener">ابعت على واتساب</a>' : "") +
            '<button class="btn btn-ghost btn-sm" type="button" id="x-pw-refresh">تحديث</button></div>';
          var cp = $("#x-pw-copy"); if (cp) cp.onclick = function () { X.copyText(r.password, "اتنسخت ✓"); };
          var rf = $("#x-pw-refresh"); if (rf) rf.onclick = function () { render(); };
          render();
        } catch (e) { toast(e.message || "حصلت مشكلة", "err"); b.disabled = false; b.textContent = "موافقة"; }
      };
    });
    $$("[data-no]", body).forEach(function (b) {
      b.onclick = async function () {
        try {
          if (LIVE) await X.rpc("admin_reject_password_reset", { p_id: b.dataset.no });
          else { var l = X.dtab("password_reset_requests", SEED.password_reset_requests); l.forEach(function (r) { if (r.id === b.dataset.no) r.status = "rejected"; }); X.dsave("password_reset_requests", l); }
          toast("اترفض", "ok"); render();
        } catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      };
    });
  }

  /* ---------------- ٢) تأكيد الأرقام ---------------- */
  async function tabPhone(body) {
    var users = [];
    if (LIVE) {
      try { users = (await rows("profiles", "select=id,full_name,phone,phone_verified,role&order=created_at.desc&limit=500")) || []; }
      catch (e) { users = []; }
    }
    if (!users.length) { try { users = (await DB.admin.users()) || []; } catch (e) { users = []; } }
    var wait = users.filter(function (u) { return u.role !== "admin" && u.phone && !u.phone_verified; });
    var ok = users.filter(function (u) { return u.phone_verified; });
    body.innerHTML =
      '<div class="x-note">' + icon("phone") + "<div>دوس «تأكيد» بعد ما تتأكد إن الرقم بتاع الطالب صح. العلامة بتظهر جنب رقمه في صفحته.</div></div>" +
      (wait.length ? wait.map(function (u) {
        return '<div class="admin-item"><div class="t"><h4>' + esc(u.full_name || "طالب") + " — " + esc(u.phone) + "</h4>" +
          '<div class="s">مستني تأكيد</div></div><div class="row-actions">' +
          '<button class="btn btn-primary btn-sm" data-vf="' + esc(u.id) + '" data-ph="' + esc(u.phone || "") + '">تأكيد</button>' +
          "</div></div>";
      }).join("") : '<div class="empty">كل الأرقام متأكدة ✓</div>') +
      (ok.length ? '<p class="muted" style="font-size:.8rem;margin-top:14px">متأكد: ' + num(ok.length) + " طالب</p>" : "");

    $$("[data-vf]", body).forEach(function (b) {
      b.onclick = async function () {
        b.disabled = true;
        try {
          if (LIVE) await patch("profiles", "id=eq." + b.dataset.vf, { phone_verified: true, phone_verified_at: new Date().toISOString() });
          toast("الرقم اتأكد ✓", "ok");
          await DB.loadProfile();
          tabPhone(body);
        } catch (e) { toast(e.message || "حصلت مشكلة", "err"); b.disabled = false; }
      };
    });
  }

  /* ---------------- ٣) أكواد الخصم ---------------- */
  async function tabDisc(body) {
    var codes = [], courses = [];
    try { codes = await rows("discount_codes", "select=*&order=created_at.desc&limit=100"); } catch (e) { }
    try { courses = (await DB.listCourses({})) || []; } catch (e) { }
    var sug = "SAVE" + Math.random().toString(36).slice(2, 6).toUpperCase();

    body.innerHTML =
      '<div class="x-note">' + icon("card") + "<div>الطالب بيكتب الكود في صفحة الاشتراك، والمبلغ المطلوب بيقل على طول. بيشتغل مع فودافون كاش.</div></div>" +
      '<div class="x-form">' +
      '<div class="form-row">' +
      '<div class="field"><label>الكود</label><input class="input" id="xd-code" dir="ltr" value="' + sug + '"></div>' +
      '<div class="field"><label>نوع الخصم</label><select class="select" id="xd-kind"><option value="percent">نسبة %</option><option value="amount">مبلغ ثابت</option></select></div>' +
      '<div class="field"><label>القيمة</label><input class="input" id="xd-value" type="text" inputmode="decimal" value="10"></div>' +
      "</div>" +
      '<div class="form-row">' +
      '<div class="field"><label>على أنهي كورس؟</label><select class="select" id="xd-course"><option value="">كل الكورسات</option>' +
      courses.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.title) + "</option>"; }).join("") + "</select></div>" +
      '<div class="field"><label>أقصى عدد استخدامات (٠ = مفتوح)</label><input class="input" id="xd-max" type="text" inputmode="numeric" value="0"></div>' +
      '<div class="field"><label>ينتهي في (اختياري)</label><input class="input" id="xd-exp" type="date"></div>' +
      "</div>" +
      '<button class="btn btn-primary btn-sm" type="button" id="xd-add">اعمل الكود</button></div>' +
      '<div style="margin-top:16px">' + (codes.length ? codes.map(function (c) {
        var val = c.kind === "percent" ? num(c.value) + "٪" : num(c.value) + " جنيه";
        return '<div class="admin-item"><div class="t"><h4 style="font-family:monospace;font-size:1rem">' + esc(c.code) + " — " + val + "</h4>" +
          '<div class="s">' + (c.course_id ? "كورس محدد" : "كل الكورسات") + " · اتستخدم " + num(c.uses || 0) +
          (c.max_uses ? " من " + num(c.max_uses) : "") + (c.expires_at ? " · ينتهي " + esc(String(c.expires_at).slice(0, 10)) : "") +
          (c.is_active === false ? " · موقوف" : "") + "</div></div>" +
          '<div class="row-actions"><button class="mini-btn" data-dt="' + esc(c.id) + '" data-v="' + (c.is_active === false ? "1" : "0") + '">' + (c.is_active === false ? "تشغيل" : "إيقاف") + "</button>" +
          '<button class="mini-btn danger" data-dd="' + esc(c.id) + '">مسح</button></div></div>';
      }).join("") : '<div class="empty">مفيش أكواد لسه.</div>') + "</div>";

    $("#xd-add", body).onclick = async function () {
      var code = ($("#xd-code").value || "").trim().toUpperCase();
      var val = Number(String($("#xd-value").value || "0").replace(/[^\d.]/g, "")) || 0;
      if (!code || !val) return toast("اكتب الكود والقيمة", "err");
      this.disabled = true;
      try {
        await insert("discount_codes", {
          code: code, kind: $("#xd-kind").value, value: val,
          course_id: $("#xd-course").value || null,
          max_uses: Number(String($("#xd-max").value || "0").replace(/[^\d]/g, "")) || 0,
          expires_at: $("#xd-exp").value ? new Date($("#xd-exp").value + "T23:59:59").toISOString() : null,
          is_active: true
        });
        toast("الكود اتعمل ✓", "ok");
        tabDisc(body);
      } catch (e) { toast(e.message || "حصلت مشكلة", "err"); this.disabled = false; }
    };
    $$("[data-dt]", body).forEach(function (b) {
      b.onclick = async function () {
        try { await patch("discount_codes", "id=eq." + b.dataset.dt, { is_active: b.dataset.v === "1" }); tabDisc(body); }
        catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      };
    });
    $$("[data-dd]", body).forEach(function (b) {
      b.onclick = async function () {
        if (!confirm("مسح الكود؟")) return;
        try { await drop("discount_codes", "id=eq." + b.dataset.dd); toast("اتمسح", "ok"); tabDisc(body); }
        catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      };
    });
  }

  /* ---------------- ٤) إشعارات الطلاب ---------------- */
  async function tabNotices(body) {
    var list = [];
    try { list = await rows("student_notices", "select=*&order=created_at.desc&limit=30"); } catch (e) { }
    body.innerHTML =
      '<div class="x-note">' + icon("bell") + "<div>الرسالة بتظهر في صفحة الطالب أول ما يفتحها. اختار «الغائبين» عشان تبعت لكل اللي بقالهم أسبوع ما فتحوش المنصة.</div></div>" +
      '<div class="x-form">' +
      '<div class="field"><label>العنوان</label><input class="input" id="xn-title" placeholder="مثال: مراجعة ليلة الامتحان"></div>' +
      '<div class="field"><label>الرسالة</label><textarea class="textarea" id="xn-body" rows="3" placeholder="اكتب الرسالة اللي هتوصل للطالب"></textarea></div>' +
      '<div class="form-row"><div class="field"><label>لمين؟</label><select class="select" id="xn-target">' +
      '<option value="all">كل الطلاب</option><option value="absent">الغائبين أكتر من أسبوع</option><option value="one">طالب واحد</option></select></div>' +
      '<div class="field"><label>الطالب (لو اخترت طالب واحد)</label><select class="select" id="xn-student"><option value="">—</option></select></div></div>' +
      '<button class="btn btn-primary btn-sm" type="button" id="xn-send">ابعت الإشعار</button>' +
      '<span class="muted" style="font-size:.8rem;margin-inline-start:10px" id="xn-count"></span></div>' +
      '<div style="margin-top:16px">' + (list.length ? list.map(function (n) {
        return '<div class="admin-item"><div class="t"><h4>' + esc(n.title) + "</h4><div class=\"s\">" +
          (n.student_id ? "طالب واحد" : "كل الطلاب") + " · " + esc(ago(n.created_at)) + (n.body ? " · " + esc(String(n.body).slice(0, 70)) : "") + "</div></div>" +
          '<div class="row-actions"><button class="mini-btn danger" data-nd="' + esc(n.id) + '">مسح</button></div></div>';
      }).join("") : '<div class="empty">مفيش إشعارات لسه.</div>') + "</div>";

    var students = [];
    try { students = (await DB.admin.users()) || []; } catch (e) { }
    var sel = $("#xn-student", body);
    sel.innerHTML = '<option value="">—</option>' + students.filter(function (u) { return u.role !== "admin"; })
      .map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.full_name || u.phone || "") + "</option>"; }).join("");

    $("#xn-send", body).onclick = async function () {
      var title = ($("#xn-title").value || "").trim();
      var txt = ($("#xn-body").value || "").trim();
      var target = $("#xn-target").value;
      if (!title) return toast("اكتب عنوان", "err");
      this.disabled = true; this.textContent = "بيبعت…";
      try {
        var ids = [];
        if (target === "all") ids = [null];
        else if (target === "one") {
          var s = $("#xn-student").value;
          if (!s) { toast("اختار الطالب", "err"); this.disabled = false; this.textContent = "ابعت الإشعار"; return; }
          ids = [s];
        } else {
          var absent = await absentStudents();
          ids = absent.map(function (u) { return u.id; });
          if (!ids.length) { toast("مفيش غائبين — كل الطلاب فتحوا المنصة الأسبوع ده", "ok"); this.disabled = false; this.textContent = "ابعت الإشعار"; return; }
        }
        for (var i = 0; i < ids.length; i++) {
          await insert("student_notices", { student_id: ids[i], title: title, body: txt, kind: "info" });
        }
        toast("اتبعت لـ " + num(ids.length === 1 && ids[0] === null ? 0 : ids.length) + " طالب ✓", "ok");
        tabNotices(body);
      } catch (e) { toast(e.message || "حصلت مشكلة", "err"); this.disabled = false; this.textContent = "ابعت الإشعار"; }
    };
    $$("[data-nd]", body).forEach(function (b) {
      b.onclick = async function () {
        try { await drop("student_notices", "id=eq." + b.dataset.nd); tabNotices(body); }
        catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      };
    });
    absentStudents().then(function (a) { var c = $("#xn-count"); if (c) c.textContent = "الغائبين دلوقتي: " + num(a.length); });
  }

  /* الغائبين: مفيش نشاط في آخر ٧ أيام */
  async function absentStudents() {
    var users = [];
    try { users = (await DB.admin.users()) || []; } catch (e) { return []; }
    var studs = users.filter(function (u) { return u.role !== "admin"; });
    var prog = [];
    try {
      var since = new Date(Date.now() - 7 * 864e5).toISOString();
      prog = await rows("student_progress", "select=student_id,updated_at&updated_at=gte." + since + "&limit=5000");
    } catch (e) { }
    var active = {};
    (prog || []).forEach(function (p) { if (p.student_id) active[p.student_id] = 1; });
    return studs.filter(function (u) { return !active[u.id]; });
  }

  /* ---------------- ٥) التقرير الأسبوعي ---------------- */
  async function tabReport(body) {
    body.innerHTML = '<div class="empty">بنجهّز التقرير…</div>';
    var users = [], prog = [];
    try { users = (await DB.admin.users()) || []; } catch (e) { }
    var studs = users.filter(function (u) { return u.role !== "admin"; });
    var since = new Date(Date.now() - 7 * 864e5).toISOString();
    try { prog = await rows("student_progress", "select=student_id,ref_id,kind,status,course_id,updated_at&order=updated_at.desc&limit=5000"); } catch (e) { }

    var week = {}, all = {};
    (prog || []).forEach(function (p) {
      if (!p.student_id) return;
      all[p.student_id] = 1;
      if ((p.updated_at || "") >= since) week[p.student_id] = 1;
    });
    var activeN = Object.keys(week).length;
    var stallN = studs.filter(function (u) { return all[u.id] && !week[u.id]; }).length;
    var neverN = studs.filter(function (u) { return !all[u.id]; }).length;

    /* الدرس اللي الناس بتقف عنده: أكتر درس اتفتح وما اتقفلش */
    var byLesson = {};
    (prog || []).forEach(function (p) {
      if (p.kind !== "lesson" || !p.ref_id) return;
      var k = p.ref_id;
      byLesson[k] = byLesson[k] || { done: 0, open: 0 };
      if (p.status === "done" || p.status === "watched" || p.status === "completed") byLesson[k].done++;
      else byLesson[k].open++;
    });
    var hardest = Object.keys(byLesson).map(function (k) { return { id: k, open: byLesson[k].open, done: byLesson[k].done }; })
      .filter(function (x) { return x.open > 0; }).sort(function (a, b) { return b.open - a.open; }).slice(0, 5);

    var names = {};
    studs.forEach(function (u) { names[u.id] = u.full_name || u.phone || u.id; });
    var stalled = studs.filter(function (u) { return !week[u.id]; });

    body.innerHTML =
      '<div class="stat-grid" style="margin-bottom:16px">' +
      '<div class="stat is-brand"><span>نشطين الأسبوع ده</span><b>' + num(activeN) + "</b></div>" +
      '<div class="stat"><span>واقفين</span><b>' + num(stallN) + "</b></div>" +
      '<div class="stat"><span>ما فتحوش المنصة خالص</span><b>' + num(neverN) + "</b></div></div>" +

      "<h3 style=\"font-size:1rem;margin:0 0 8px\">دروس الناس بتقف عندها</h3>" +
      (hardest.length ? hardest.map(function (h) {
        return '<div class="admin-item"><div class="t"><h4>درس ' + esc(String(h.id).slice(0, 8)) + "…</h4>" +
          '<div class="s">' + num(h.open) + " طالب فتحه وما كمّلش · " + num(h.done) + " خلّصوه</div></div></div>";
      }).join("") : '<div class="empty">مفيش بيانات كفاية لسه.</div>') +

      "<h3 style=\"font-size:1rem;margin:18px 0 8px\">طلاب واقفين (أسبوع بدون نشاط)</h3>" +
      (stalled.length ? stalled.slice(0, 30).map(function (u) {
        var wa = waFor(u.phone, "أهلاً " + (u.full_name || "") + "، وحشتنا على منصة الوالي. كمّل من حيث وقفت 👋");
        return '<div class="admin-item"><div class="t"><h4>' + esc(names[u.id]) + "</h4><div class=\"s\">" + esc(u.phone || "") + "</div></div>" +
          '<div class="row-actions">' + (wa ? '<a class="mini-btn" href="' + esc(wa) + '" target="_blank" rel="noopener">واتساب</a>' : "") +
          '<button class="mini-btn" data-n1="' + esc(u.id) + '">إشعار</button></div></div>';
      }).join("") : '<div class="empty">كل الطلاب نشطين 👌</div>') +
      '<p class="muted" style="font-size:.78rem;margin-top:14px">التقرير بيتحسب من نشاط آخر ٧ أيام.</p>';

    $$("[data-n1]", body).forEach(function (b) {
      b.onclick = async function () {
        try {
          await insert("student_notices", {
            student_id: b.dataset.n1, title: "وحشتنا!",
            body: "بقالك أسبوع ما فتحتش المنصة. كمّل من حيث وقفت — الدرس الجاي مستنيك.", kind: "info"
          });
          toast("اتبعت ✓", "ok");
        } catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      };
    });
  }

  /* ---------------- ٦) QR ---------------- */
  async function tabQr(body) {
    var courses = [];
    try { courses = (await DB.listCourses({})) || []; } catch (e) { }
    var site = X.absUrl("index.html").replace(/index\.html$/, "");
    body.innerHTML =
      '<div class="x-note">' + icon("scroll") + "<div>اختار لينك، واضغط «ولّد الكود»، وبعدين نزّل الصورة أو اطبعها في الملزمة.</div></div>" +
      '<div class="form-row"><div class="field"><label>اللينك</label><select class="select" id="xq-pick">' +
      '<option value="' + esc(site) + '">المنصة كلها</option>' +
      courses.map(function (c) { return '<option value="' + esc(X.absUrl("course.html?id=" + c.id)) + '">كورس: ' + esc(c.title) + "</option>"; }).join("") +
      "</select></div></div>" +
      '<div class="field"><label>أو اكتب لينك بنفسك</label><input class="input" id="xq-url" dir="ltr" value="' + esc(site) + '"></div>' +
      '<div class="btn-row" style="margin:10px 0 16px"><button class="btn btn-primary btn-sm" type="button" id="xq-go">ولّد الكود</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="xq-dl">نزّل الصورة</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="xq-pr">اطبع</button></div>' +
      '<div id="xq-out" style="display:flex;justify-content:center;padding:14px;background:#fff;border-radius:14px"></div>';

    $("#xq-pick", body).onchange = function () { $("#xq-url").value = this.value; };
    $("#xq-go", body).onclick = function () {
      var url = ($("#xq-url").value || "").trim();
      if (!url) return toast("اكتب لينك", "err");
      try { drawQr(url); } catch (e) { toast("مش قادر أولّد الكود", "err"); }
    };
    $("#xq-dl", body).onclick = function () {
      var cv = $("#xq-out canvas");
      if (!cv) return toast("ولّد الكود الأول", "err");
      var a = document.createElement("a");
      a.download = "alawi-qr.png"; a.href = cv.toDataURL("image/png"); a.click();
    };
    $("#xq-pr", body).onclick = function () {
      var cv = $("#xq-out canvas");
      if (!cv) return toast("ولّد الكود الأول", "err");
      var w = window.open("", "_blank");
      if (!w) return toast("المتصفح منع النافذة", "err");
      w.document.write('<img src="' + cv.toDataURL("image/png") + '" style="width:60%;display:block;margin:40px auto">');
      w.document.close(); setTimeout(function () { w.print(); }, 400);
    };
    drawQr(site);
  }
  function drawQr(text) {
    var out = $("#xq-out");
    if (!out || !window.__QR) return;
    var qr = window.__QR(0, "M");
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount(), S = 8, pad = 16, size = n * S + pad * 2;
    var cv = document.createElement("canvas");
    cv.width = cv.height = size;
    var g = cv.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, size, size);
    g.fillStyle = "#000";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (qr.isDark(r, c)) g.fillRect(pad + c * S, pad + r * S, S, S);
    out.innerHTML = "";
    cv.style.maxWidth = "260px"; cv.style.width = "100%"; cv.style.height = "auto";
    out.appendChild(cv);
  }

  /* ---------------- ٧) شروح الامتحانات ---------------- */
  async function tabExplain(body) {
    var exams = [];
    try { exams = (await DB.admin.exams()) || []; } catch (e) { }
    body.innerHTML =
      '<div class="x-note">' + icon("quiz") + "<div>الشرح بيظهر للطالب بعد ما يسلّم الامتحان، تحت كل سؤال.</div></div>" +
      '<div class="field"><label>الامتحان</label><select class="select" id="xe-exam"><option value="">— اختار —</option>' +
      exams.map(function (e) { return '<option value="' + esc(e.id) + '">' + esc(e.title) + "</option>"; }).join("") + "</select></div>" +
      '<div id="xe-list" style="margin-top:14px"></div>';
    $("#xe-exam", body).onchange = async function () {
      var id = this.value;
      var box = $("#xe-list");
      if (!id) { box.innerHTML = ""; return; }
      box.innerHTML = '<div class="empty">بيتحمّل…</div>';
      var qs = [];
      try { qs = (await DB.admin.examQuestions(id)) || []; } catch (e) { }
      if (!qs.length) { box.innerHTML = '<div class="empty">مفيش أسئلة في الامتحان ده.</div>'; return; }
      box.innerHTML = qs.map(function (q, i) {
        return '<div class="x-form" style="margin-bottom:12px" data-q="' + esc(q.id) + '">' +
          '<b style="font-size:.9rem;display:block;margin-bottom:6px">' + num(i + 1) + ". " + esc(String(q.body || "").slice(0, 140)) + "</b>" +
          '<textarea class="textarea" rows="2" data-ex placeholder="ليه الإجابة دي صح؟ اكتب الشرح هنا">' + esc(q.explain || "") + "</textarea>" +
          '<div class="btn-row" style="margin-top:8px"><button class="btn btn-primary btn-sm" type="button" data-save>حفظ الشرح</button></div></div>';
      }).join("");
      $$("[data-save]", box).forEach(function (b) {
        b.onclick = async function () {
          var wrap = b.closest("[data-q]");
          var id = wrap.dataset.q, val = wrap.querySelector("[data-ex]").value.trim();
          b.disabled = true;
          try {
            if (LIVE) await patch("exam_questions", "id=eq." + id, { explain: val });
            else { var d = X.dget(); d.explain = d.explain || {}; d.explain[id] = val; X.dset(d); }
            toast("اتحفظ ✓", "ok");
          } catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
          b.disabled = false;
        };
      });
    };
  }

  function errBox(e) {
    return '<div class="empty">حصلت مشكلة في التحميل: ' + esc(e && e.message ? e.message : "") +
      "<br>لو الرسالة فيها «relation» يبقى ملف SQL لسه ما اتشغّلش.</div>";
  }

  /* ---------------- نقاط الدرس في صفحة المحاضرة ---------------- */
  async function lectureExtras(lesson) {
    var host = $("#lect-body");
    if (!host || !lesson) return;
    var old = $("#x-lect-notes");
    if (old) old.remove();
    var notes = "";
    try {
      if (LIVE) {
        var r = await X.rest("lessons?id=eq." + lesson.id + "&select=notes");
        notes = (r && r[0] && r[0].notes) || "";
      } else {
        var d = X.dget(); notes = (d.notes && d.notes[lesson.id]) || "";
      }
    } catch (e) { }

    var box = document.createElement("div");
    box.className = "card-panel";
    box.id = "x-lect-notes";
    box.innerHTML =
      '<div class="step-head"><span class="step-num">٥</span><h3>نقاط الدرس</h3></div>' +
      '<p class="step-sub">كل سطر بيظهر كنقطة تحت الفيديو في صفحة الدرس. سيبها فاضية لو مش عايز حاجة تظهر.</p>' +
      '<textarea class="textarea" id="x-lect-notes-txt" rows="5" placeholder="نقطة في كل سطر">' + esc(notes) + "</textarea>" +
      '<div class="btn-row" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" id="x-lect-notes-save">حفظ النقاط</button></div>';
    host.appendChild(box);
    $("#x-lect-notes-save", box).onclick = async function () {
      this.disabled = true;
      var val = $("#x-lect-notes-txt").value;
      try {
        if (LIVE) await X.rest("lessons?id=eq." + lesson.id, { method: "PATCH", body: { notes: val } });
        else { var d = X.dget(); d.notes = d.notes || {}; d.notes[lesson.id] = val; X.dset(d); }
        toast("اتحفظت النقاط ✓", "ok");
      } catch (e) { toast(e.message || "حصلت مشكلة", "err"); }
      this.disabled = false;
    };
  }

  /* ---------------- إشعار المستر: اشتراك أو دفع جديد ---------------- */
  var SEEN_KEY = "alawi_admin_seen";
  async function watchNew() {
    if (!LIVE || !DB.isAdmin()) return;
    var seen = {};
    try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}"); } catch (e) { }
    try {
      var subs = await X.rest("subscriptions?select=id,student_id,started_at,profiles(full_name),courses(title)&status=eq.pending&order=started_at.desc&limit=20");
      var fresh = (subs || []).filter(function (s) { return !seen[s.id]; });
      if (fresh.length && Object.keys(seen).length) {
        var s = fresh[0];
        var name = (s.profiles && s.profiles.full_name) || "طالب";
        var crs = (s.courses && s.courses.title) || "كورس";
        toast("طلب اشتراك جديد: " + name + " — " + crs, "ok");
        try {
          if (window.Notification && Notification.permission === "granted") {
            new Notification("طلب اشتراك جديد", { body: name + " — " + crs });
          }
        } catch (e) { }
      }
      (subs || []).forEach(function (s) { seen[s.id] = 1; });
      var keep = {};
      Object.keys(seen).slice(-200).forEach(function (k) { keep[k] = 1; });
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(keep)); } catch (e) { }
      var btn = $('[data-panel="extra"]');
      if (btn) {
        var dot = btn.querySelector(".x-dot");
        if (!dot && fresh.length) {
          dot = document.createElement("span");
          dot.className = "x-dot";
          dot.style.cssText = "display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff5252;margin-inline-start:6px";
          btn.appendChild(dot);
        }
      }
    } catch (e) { }
  }

  /* ---------------- التشغيل ---------------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-panel="extra"]');
    if (b) setTimeout(mount, 60);
  }, true);

  function boot() {
    if (!$('[data-view="extra"]')) return;
    if (location.hash === "#extra" || (new URLSearchParams(location.search)).get("tab") === "extra") {
      var btn = $('[data-panel="extra"]');
      if (btn) setTimeout(function () { btn.click(); }, 500);
    }
    setTimeout(watchNew, 2500);
    setInterval(watchNew, 60000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 400); });
  else setTimeout(boot, 400);

  window.XA = { lectureExtras: lectureExtras, mount: mount };
})();

/* =========================================================
   «نظرة سريعة» — أول شاشة في لوحة التحكم
   أرقام الشهر + آخر الاشتراكات بزرار تفعيل
   ========================================================= */
(function () {
  "use strict";
  var DB = window.DB, X = window.X, UI = window.UI;
  if (!DB || !X) return;
  var esc = X.esc, icon = X.icon;
  /* أرقام لاتينية واضحة في الكروت — الصفر العربي (٠) بيبان زي نقطة */
  var num = function (n) {
    var v = Number(n == null ? 0 : n);
    if (!isFinite(v)) v = 0;
    return v.toLocaleString("en-US");
  };
  var toast = UI.toast || function () { };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LIVE = X.live;

  var CSS = [
    ".ov-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:0 0 18px}",
    "@media(max-width:900px){.ov-stats{grid-template-columns:1fr 1fr}}",
    ".ov-st{background:var(--surface-2,#132A4A);border:1px solid var(--line,#1E3A5F);border-radius:14px;padding:14px}",
    ".ov-st small{display:block;font-size:.72rem;opacity:.65;margin-bottom:8px}",
    ".ov-st b{font-size:1.45rem;font-weight:800}",
    ".ov-st b span{font-size:.72rem;font-weight:600;opacity:.6;margin-inline-start:4px}",
    ".ov-st.g b{color:#22C55E}.ov-st.o b{color:#F5C451}.ov-st.b b{color:#3b9bff}",
    ".ov-panel{background:var(--surface,#0F2340);border:1px solid var(--line,#1E3A5F);border-radius:16px;overflow:hidden}",
    ".ov-panel>header{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line,#1E3A5F)}",
    ".ov-panel>header h3{margin:0;font-size:.95rem}.ov-panel>header .sp{flex:1}",
    ".ov-tb{width:100%;border-collapse:collapse;font-size:.84rem}",
    ".ov-tb th{text-align:start;font-weight:600;font-size:.72rem;opacity:.65;padding:10px 16px;background:rgba(0,0,0,.18)}",
    ".ov-tb td{padding:11px 16px;border-top:1px solid var(--line,#1E3A5F)}",
    ".ov-tag{display:inline-block;padding:3px 9px;border-radius:8px;font-size:.7rem;font-weight:800}",
    ".ov-tag.wait{background:rgba(245,196,81,.15);color:#F5C451}",
    ".ov-tag.ok{background:rgba(34,197,94,.15);color:#22C55E}",
    ".ov-tag.off{background:rgba(255,82,82,.15);color:#ff6b6b}",
    ".ov-mini{background:rgba(127,127,127,.12);border:1px solid var(--line,#1E3A5F);border-radius:8px;padding:5px 11px;font:inherit;font-size:.74rem;font-weight:700;cursor:pointer;color:inherit}",
    ".ov-mini.pri{background:#0080FF;color:#fff;border-color:#0080FF}",
    ".ov-welcome{display:flex;gap:12px;align-items:center;background:linear-gradient(135deg,rgba(0,128,255,.14),rgba(0,128,255,.04));",
    "border:1px solid rgba(0,128,255,.28);border-radius:16px;padding:14px 16px;margin:0 0 18px}",
    ".ov-welcome .av{width:44px;height:44px;border-radius:14px;background:#0080FF;color:#fff;display:grid;place-items:center;font-weight:800;flex:0 0 auto}",
    ".ov-welcome b{display:block;font-size:.95rem}.ov-welcome small{font-size:.78rem;opacity:.7}",
    ".ov-empty{padding:22px;text-align:center;font-size:.85rem;opacity:.65}"
  ].join("");

  function css() {
    if ($("#ov-style")) return;
    var s = document.createElement("style");
    s.id = "ov-style"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  async function data() {
    var out = { newStudents: 0, pending: 0, revenue: 0, today: 0, subs: [], full: false };
    try { out.full = DB.isAdmin() && DB.can("full"); } catch (e) { out.full = true; }
    var monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    var dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);

    if (!LIVE) {
      var users = [];
      try { users = (await DB.admin.users()) || []; } catch (e) { }
      out.newStudents = users.filter(function (u) {
        return u.role !== "admin" && u.created_at && new Date(u.created_at) >= monthStart;
      }).length;
      try {
        var pays = (await DB.admin.payments()) || [];
        out.revenue = pays.filter(function (p) { return p.paid_at && new Date(p.paid_at) >= monthStart; })
          .reduce(function (n, p) { return n + Number(p.amount || 0); }, 0);
        out.today = pays.filter(function (p) { return p.paid_at && new Date(p.paid_at) >= dayStart; }).length;
      } catch (e) { }
      var d = X.dget();
      out.subs = (d.subs || []).slice(0, 8);
      out.pending = out.subs.filter(function (s) { return s.status === "pending"; }).length;
      return out;
    }

    try {
      var ms = await X.rest("profiles?select=id&role=neq.admin&created_at=gte." + monthStart.toISOString());
      out.newStudents = (ms || []).length;
    } catch (e) { }
    try {
      var pd = await X.rest("subscriptions?select=id&status=eq.pending");
      out.pending = (pd || []).length;
    } catch (e) { }
    if (out.full) {
      try {
        var py = await X.rest("payments?select=amount&paid_at=gte." + monthStart.toISOString());
        out.revenue = (py || []).reduce(function (n, p) { return n + Number(p.amount || 0); }, 0);
      } catch (e) { }
    }
    try {
      var td = await X.rest("subscriptions?select=id&started_at=gte." + dayStart.toISOString());
      out.today = (td || []).length;
    } catch (e) { }
    try {
      out.subs = (await X.rest("subscriptions?select=id,status,amount,amount_due,discount_code,started_at,student_id,course_id,profiles(full_name,phone),courses(title)&order=started_at.desc&limit=8")) || [];
    } catch (e) {
      try { out.subs = (await X.rest("subscriptions?select=id,status,amount,started_at,student_id,course_id&order=started_at.desc&limit=8")) || []; } catch (e2) { }
    }
    return out;
  }

  function stat(cls, label, val, unit) {
    return '<div class="ov-st ' + cls + '"><small>' + label + "</small><b>" + val +
      (unit ? " <span>" + unit + "</span>" : "") + "</b></div>";
  }

  async function render() {
    var host = $("#ov-body");
    if (!host) return;
    css();
    host.innerHTML = '<div class="ov-empty">بيتحمّل…</div>';
    var me = DB.me() || {};
    var d = await data();

    var html = '<div class="ov-welcome"><div class="av">' + esc(String(me.full_name || "أ").charAt(0)) + "</div>" +
      "<div><b>أهلاً " + esc((me.full_name || "").split(" ")[0] || "بيك") + "</b>" +
      "<small>دي نظرة سريعة على المنصة النهاردة.</small></div></div>";

    html += '<div class="ov-stats">' +
      stat("b", "طلاب جدد الشهر ده", num(d.newStudents)) +
      stat("o", "اشتراكات مستنية التفعيل", num(d.pending)) +
      (d.full ? stat("g", "إيراد الشهر", num(d.revenue), "جنيه") : "") +
      stat("", "طلبات النهاردة", num(d.today)) +
      "</div>";

    html += '<div class="ov-panel"><header><h3>آخر الاشتراكات</h3><span class="sp"></span>' +
      '<button class="ov-mini" type="button" data-ov-refresh>تحديث</button></header>';
    if (!d.subs.length) {
      html += '<div class="ov-empty">مفيش اشتراكات لسه.</div>';
    } else {
      html += '<table class="ov-tb"><thead><tr><th>الطالب</th><th>الكورس</th><th>المبلغ</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        d.subs.map(function (s) {
          var nm = (s.profiles && s.profiles.full_name) || s.student_name || "طالب";
          var cr = (s.courses && s.courses.title) || s.course_title || "كورس";
          var amount = s.amount_due != null ? s.amount_due : s.amount;
          var st = s.status === "active" ? '<span class="ov-tag ok">مفعّل</span>'
            : s.status === "pending" ? '<span class="ov-tag wait">مستني التفعيل</span>'
              : '<span class="ov-tag off">موقوف</span>';
          return "<tr><td>" + esc(nm) + "</td><td>" + esc(cr) + "</td><td>" +
            (amount ? num(amount) + " جنيه" : "—") + "</td><td>" + st + "</td><td>" +
            (s.status === "pending"
              ? '<button class="ov-mini pri" type="button" data-ov-ok="' + esc(s.student_id) + '" data-ov-c="' + esc(s.course_id) + '">فعّل</button>'
              : '<button class="ov-mini" type="button" data-ov-go>تفاصيل</button>') +
            "</td></tr>";
        }).join("") + "</tbody></table>";
    }
    html += "</div>";
    host.innerHTML = html;

    var rf = $("[data-ov-refresh]", host);
    if (rf) rf.onclick = render;
    $$("[data-ov-go]", host).forEach(function (b) {
      b.onclick = function () {
        var t = $('[data-panel="students"]');
        if (t) t.click();
      };
    });
    $$("[data-ov-ok]", host).forEach(function (b) {
      b.onclick = async function () {
        b.disabled = true; b.textContent = "بيفعّل…";
        try {
          await DB.admin.setSub({ student_id: b.dataset.ovOk, course_id: b.dataset.ovC, status: "active" });
          toast("الاشتراك اتفعّل ✓", "ok");
          render();
        } catch (e) {
          toast(e.message || "حصلت مشكلة", "err");
          b.disabled = false; b.textContent = "فعّل";
        }
      };
    });
  }

  function boot() {
    if (!$('[data-view="overview"]')) return;
    if (!$("#ov-body")) return;
    render();
    setInterval(function () {
      var v = $('[data-view="overview"]');
      if (v && !v.classList.contains("hide")) render();
    }, 60000);
  }
  document.addEventListener("adm:scoped", function () { setTimeout(boot, 60); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 500); });
  else setTimeout(boot, 500);

  window.XO = { render: render };
})();
