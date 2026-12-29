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
