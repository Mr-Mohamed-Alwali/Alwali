/* =========================================================
   طبقة البيانات — Supabase الحقيقي أو وضع المعاينة
   نفس الواجهة في الحالتين، فالواجهة مش بتفرق.
   ========================================================= */
(function () {
  const C = window.SITE_CONFIG || {};
  const LIVE = Boolean(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  const STAGES = { primary: "ابتدائي", prep: "إعدادي", secondary: "ثانوي" };

  let sb = null;
  if (LIVE && window.supabase) {
    sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  }

  const stageName = s => STAGES[s] || "عام";
  /* بنقبل اسم المرحلة بالعربي أو بالإنجليزي في الروابط (?stage=إعدادي أو prep) */
  const STAGE_ALIASES = {
    "primary": "primary", "ابتدائي": "primary", "الابتدائي": "primary", "إبتدائي": "primary",
    "prep": "prep", "إعدادي": "prep", "اعدادي": "prep", "الإعدادي": "prep", "الاعدادي": "prep", "إعدادى": "prep", "اعدادى": "prep",
    "secondary": "secondary", "ثانوي": "secondary", "الثانوي": "secondary", "ثانوى": "secondary", "الثانوى": "secondary"
  };
  const stageKey = v => {
    const s = String(v == null ? "" : v).trim();
    return STAGE_ALIASES[s] || (STAGES[s] ? s : "");
  };
  const money = n => (n == null ? "" : Number(n).toLocaleString("ar-EG"));

  /* ================= وضع المعاينة ================= */
  const DEMO_KEY = "sobhy_demo_v1";
  const SESSION_KEY = "sobhy_demo_session";
  const CONTENT_KEY = "sobhy_content_v1";

  /* تصغير الصور قبل الرفع (أسرع وأخف) */
  function shrinkImage(file, maxW, quality) {
    maxW = maxW || 1600; quality = quality || 0.86;
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(file.type)) return reject(new Error("الملف ده مش صورة"));
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const cv = document.createElement("canvas");
        cv.width = Math.round(img.width * scale) || 1;
        cv.height = Math.round(img.height * scale) || 1;
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        URL.revokeObjectURL(url);
        /* الشفافية: أي صورة PNG/WebP/GIF/SVG لازم تفضل PNG.
           لو حوّلناها JPG الشفافية بتتحوّل أسود (ده اللي كان بيحصل مع اللوجو). */
        const keepAlpha = /png|svg|gif|webp/.test(file.type);
        resolve(cv.toDataURL(keepAlpha ? "image/png" : "image/jpeg", quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("مش قادر أقرا الصورة دي")); };
      img.src = url;
    });
  }
  const fileToDataUrl = file => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(new Error("مش قادر أقرا الملف"));
    r.readAsDataURL(file);
  });
  const dataUrlToBlob = async d => (await fetch(d)).blob();
  /* نوع الملف من الـ data URL نفسه (image/png, image/jpeg, ...) */
  const dataUrlMime = d => {
    const m = /^data:([^;,]+)/.exec(String(d || ""));
    return (m && m[1]) || "image/png";
  };
  const EXT_BY_MIME = {
    "image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg",
    "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg",
    "application/pdf": "pdf"
  };
  const extForMime = m => EXT_BY_MIME[String(m || "").toLowerCase()] || "png";

  /* ---------- أكواد الطلاب: الجهاز والصف ---------- */
  const DEVICE_KEY = "sobhy_device_id";
  let accessCache = null;

  function deviceId() {
    try {
      let v = localStorage.getItem(DEVICE_KEY);
      if (!v) {
        v = "d-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem(DEVICE_KEY, v);
      }
      return v;
    } catch (e) { return "d-unknown"; }
  }
  function deviceLabel() {
    try {
      const ua = navigator.userAgent || "";
      const m = ua.match(/(iPhone|iPad|Android|Windows|Macintosh|Linux)/i);
      const os = m ? (m[1] === "Macintosh" ? "Mac" : m[1]) : "جهاز";
      return os;
    } catch (e) { return "جهاز"; }
  }
  /* كود الصف ← مرحلته (p4 → primary) */
  function stageOfGrade(k) {
    if (!k) return null;
    const g = (C.GRADES || []).find(x => x.k === k);
    return g ? g.stage : null;
  }

  function gradeStage(scope) {
    if (!scope) return null;
    if (["primary", "prep", "secondary"].indexOf(scope) > -1) return scope;
    const g = (C.GRADES || []).find(x => x.k === scope);
    return g ? g.stage : null;
  }
  /* هل الكورس ده داخل نطاق الكود؟ الكورس اللي ملوش صف بيمشي على المرحلة */
  function inScope(course, scope) {
    if (!scope) return true;
    if (["primary", "prep", "secondary"].indexOf(scope) > -1) return course.stage === scope;
    if (course.grade) return course.grade === scope;
    return course.stage === gradeStage(scope);
  }

  function demoSeed() {
    const lessons = (course, rows) =>
      rows.map((r, i) => ({
        id: `${course}-l${i + 1}`, course_id: course, title: r[0], description: r[4] || "",
        duration_minutes: r[1], is_free: !!r[2], sort: i + 1,
        pages: (i + 1) * 14 + 15 + "/186",
        sell_alone: !!r[5], price: r[6] || 0,
        lesson_media: [{ youtube_url: "https://www.youtube.com/watch?v=DEMO_" + (i + 1), pdf_url: r[3] || "" }]
      }));
  /* ---------- إشعار المتصفح: بينادي دالة Supabase (send-push) ---------- */
  async function sendPush(user_id, title, body, url) {
    if (!LIVE || !sb) return false;
    try {
      const s = await sb.auth.getSession();
      const token = s && s.data && s.data.session && s.data.session.access_token;
      if (!token) return false;
      const res = await fetch(String(C.SUPABASE_URL).replace(/\/+$/, "") + "/functions/v1/send-push", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token,
          "apikey": C.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({ user_id: user_id, title: title, body: body, url: url })
      });
      return res.ok;
    } catch (e) { return false; }
  }

    return {
      courses: [
        { id: "c-prep-3", notes: "اتفرّج على فيديو تسليم الواجب قبل ما تسلّم — كده تتأكد إنك مسلم صح.\nتسليم الواجب مرة واحدة بس، فخلّي بالك قبل ما تدوس.\nالامتحان بيفتح بعد الواجب، وعندك 3 محاولات.", stage: "prep", grade: "i3", title: "الدراسات الاجتماعية — الصف الثالث الإعدادي", description: "منهج الترم كامل: جغرافيا الوطن العربي وتاريخ مصر الحديث، شرح مبسط وملازم وامتحانات على كل درس.", cover_url: "assets/img/covers/c-prep-3.jpg", price: 200, old_price: 250, is_featured: true, is_published: true, sort: 1 },
        { id: "c-sec-1", stage: "secondary", grade: "s1", title: "التاريخ — الصف الأول الثانوي", description: "تاريخ مصر والعالم من الحضارة القديمة لحد العصر الحديث، بأسلوب حكاية مش حفظ.", cover_url: "", price: 250, old_price: 300, is_featured: true, is_published: true, sort: 2 },
        { id: "c-sec-2", stage: "secondary", grade: "s2", title: "الجغرافيا — الصف الثاني الثانوي", description: "جغرافيا التنمية: السكان والموارد والأنشطة الاقتصادية، مع خرائط ورسومات توضيحية.", cover_url: "", price: 250, old_price: 0, is_featured: true, is_published: true, sort: 3 },
        { id: "c-prep-2", stage: "prep", grade: "i2", title: "الدراسات — الصف الثاني الإعدادي", description: "شرح كامل لمنهج الصف الثاني الإعدادي مع مراجعات وامتحانات دورية.", cover_url: "", price: 180, old_price: 0, is_featured: false, is_published: true, sort: 4 },
        { id: "c-pri-4", stage: "primary", grade: "p4", title: "الدراسات الاجتماعية — الصف الرابع الابتدائي", description: "أساسيات الدراسات بأسلوب سهل وممتع للأطفال، مع مذكرات ملونة.", cover_url: "", price: 150, old_price: 0, is_featured: false, is_published: true, sort: 5 },
        { id: "c-i3-t", stage: "prep", grade: "i3", title: "التاريخ — الصف الثالث الإعدادي", description: "تاريخ مصر الحديث من الحملة الفرنسية لثورة ١٩١٩، حكايات وخرايط وامتحانات.", cover_url: "assets/img/covers/c-i3-t.jpg", price: 180, old_price: 220, is_featured: false, is_published: true, sort: 7 },
        { id: "c-i3-g", stage: "prep", grade: "i3", title: "الجغرافيا — الصف الثالث الإعدادي", description: "جغرافيا الوطن العربي: الموقع والتضاريس والمناخ والموارد، مع تدريبات على الخرايط.", cover_url: "assets/img/covers/c-i3-g.jpg", price: 180, old_price: 220, is_featured: false, is_published: true, sort: 8 },
        { id: "c-pri-6", stage: "primary", grade: "p6", title: "الدراسات الاجتماعية — الصف السادس الابتدائي", description: "منهج الصف السادس كامل مع تدريبات على نمط الامتحان.", cover_url: "", price: 150, old_price: 200, is_featured: false, is_published: true, sort: 6 }
      ],
      lessons: [
        ...lessons("c-prep-3", [
          ["مقدمة المنهج وطريقة المذاكرة", 12, true, "", "إزاي تذاكر دراسات صح من أول يوم"],
          ["الموقع الفلكي والجغرافي للوطن العربي", 34, true, "", ""],
          ["التضاريس والمناخ في الوطن العربي", 41, false, "", "", true, 60],
          ["الموارد الطبيعية والأنشطة الاقتصادية", 38, false, "", ""],
          ["ثورة ١٩١٩ وأثرها في مصر", 45, false, "", "", true, 60],
          ["مراجعة الوحدة الأولى + امتحان", 29, false, "", ""]
        ]),
        ...lessons("c-sec-1", [
          ["مقدمة في علم التاريخ ومصادره", 15, true, "", "المصادر الأولية والثانوية"],
          ["حضارة مصر القديمة", 39, true, "", ""],
          ["الدولة الحديثة وبناء الإمبراطورية", 44, false, "", ""],
          ["مصر في العصر اليوناني والروماني", 36, false, "", ""],
          ["مراجعة الفصل الأول", 27, false, "", ""]
        ]),
        ...lessons("c-sec-2", [
          ["مفهوم التنمية ومقاييسها", 18, true, "", ""],
          ["سكان مصر: النمو والتوزيع", 33, false, "", ""],
          ["الموارد المائية والزراعة", 40, false, "", ""],
          ["الصناعة والتعدين", 35, false, "", ""]
        ]),
        ...lessons("c-prep-2", [
          ["مدخل للدراسات الاجتماعية", 11, true, "", ""],
          ["قارات العالم القديم", 30, false, "", ""],
          ["الحضارة الإسلامية", 37, false, "", ""]
        ]),
        ...lessons("c-pri-4", [
          ["مدرستي وأسرتي", 9, true, "", ""],
          ["محافظات مصر", 22, false, "", ""],
          ["خرائط ومهارات", 19, false, "", ""]
        ]),
        ...lessons("c-i3-t", [
          ["الحملة الفرنسية على مصر", 32, false, "", ""],
          ["محمد علي وبناء الدولة الحديثة", 40, false, "", ""],
          ["ثورة ١٩١٩", 36, false, "", ""]
        ]),
        ...lessons("c-i3-g", [
          ["موقع الوطن العربي وأهميته", 28, false, "", ""],
          ["التضاريس والمناخ", 35, false, "", ""]
        ]),
        ...lessons("c-pri-6", [
          ["الموقع والحدود", 10, true, "", ""],
          ["المناخ والنبات الطبيعي", 24, false, "", ""],
          ["الاقتصاد المصري", 26, false, "", ""]
        ])
      ],
      lesson_items: [
        {
          id: "li-practice", lesson_id: "c-prep-3-l1", section: "practice",
          title: "تطبيق تفاعلي: اختبر فهمك", kind: "quiz", url: "", sort_order: 1,
          questions: [
            { q: "علم التاريخ بيدرس إيه؟", opts: ["الأحداث اللي حصلت في الماضي", "الخرايط بس", "المناخ والتضاريس"], a: 0 },
            { q: "المصادر الأولية هي اللي…", opts: ["اتكتبت بعد الحدث بسنين", "اتكتبت في وقت الحدث أو قريبة منه", "مش مهمة"], a: 1 }
          ]
        },
        {
          id: "li-hw", lesson_id: "c-prep-3-l1", section: "homework",
          title: "واجب الدرس الأول: ملخص صفحة", kind: "link", url: "", sort_order: 1, questions: []
        },
        {
          id: "li-hw2", lesson_id: "c-prep-3-l2", section: "homework",
          title: "واجب الدرس الثاني: خريطة الوطن العربي", kind: "file", url: "", sort_order: 1, questions: []
        },
        { id: "li-hw-t", lesson_id: "c-i3-t-l1", section: "homework",
          title: "واجب: ملخص الحملة الفرنسية", kind: "link", url: "", sort_order: 1, questions: [] },
        { id: "li-exam-t", lesson_id: "c-i3-t-l1", section: "exam",
          title: "امتحان الحملة الفرنسية", kind: "quiz", url: "", sort_order: 1,
          questions: [
            { q: "الحملة الفرنسية على مصر كانت سنة…", opts: ["١٧٩٨", "١٨٨٢", "١٩١٩"], a: 0 },
            { q: "قائد الحملة الفرنسية كان…", opts: ["نابليون بونابرت", "محمد علي", "أحمد عرابي"], a: 0 }
          ] },
        { id: "li-hw-g", lesson_id: "c-i3-g-l1", section: "homework",
          title: "واجب: ارسم خريطة الوطن العربي", kind: "file", url: "", sort_order: 1, questions: [] },
        { id: "li-exam-g", lesson_id: "c-i3-g-l1", section: "exam",
          title: "امتحان الموقع الجغرافي", kind: "quiz", url: "", sort_order: 1,
          questions: [
            { q: "الوطن العربي بيقع في قارة…", opts: ["آسيا وأفريقيا", "أوروبا", "أمريكا"], a: 0 }
          ] },
        {
          id: "li-exam", lesson_id: "c-prep-3-l1", section: "exam",
          title: "امتحان الدرس الأول", kind: "quiz", url: "", sort_order: 1,
          questions: [
            { q: "حضارة مصر القديمة قامت على ضفاف…", opts: ["النيل", "الفرات", "الأردن"], a: 0 },
            { q: "أول دولة موحدة في التاريخ قامت في…", opts: ["الصين", "مصر", "العراق"], a: 1 },
            { q: "البرديات بتعتبر مصدر…", opts: ["ثانوي", "أولي", "غير مفيد"], a: 1 }
          ]
        }
      ],
      student_progress: [
        { id: "pr1", student_id: "u-sara", kind: "lesson", ref_id: "c-prep-3-l1", course_id: "c-prep-3", status: "done", updated_at: "2026-12-12T18:20:00Z" },
        { id: "pr2", student_id: "u-sara", kind: "lesson", ref_id: "c-prep-3-l2", course_id: "c-prep-3", status: "opened", updated_at: "2026-12-14T17:05:00Z" },
        { id: "pr3", student_id: "u-sara", kind: "exam", ref_id: "li-exam", course_id: "c-prep-3", status: "passed", score: 3, total: 3, updated_at: "2026-12-12T18:10:00Z" },
        { id: "pr4", student_id: "u-sara", kind: "homework", ref_id: "li-hw", course_id: "c-prep-3", status: "submitted", updated_at: "2026-12-12T18:05:00Z" },
        { id: "pr5", student_id: "u-kareem", kind: "homework", ref_id: "li-hw", course_id: "c-prep-3", status: "submitted", updated_at: "2026-12-26T21:00:00Z" },
        { id: "pr6", student_id: "u-kareem", kind: "lesson", ref_id: "c-prep-3-l1", course_id: "c-prep-3", status: "done", updated_at: "2026-12-26T20:40:00Z" }
      ],
      profiles: [
        { id: "u-admin", email: "admin@demo.com", full_name: "عبدالرحمن وليد", phone: "01000000000", role: "admin", admin_scopes: ["full"], created_at: "2026-11-02T10:00:00Z" },
        { id: "u-sara", email: "sara@demo.com", full_name: "سارة محمود", phone: "01122334455", stage: "prep", grade: "i3", role: "student", parent_token: "p-sara2026", created_at: "2026-12-10T09:30:00Z" },
        { id: "u-omar", email: "omar@demo.com", full_name: "عمر خالد", phone: "01233445566", role: "student", created_at: "2026-12-14T16:20:00Z" },
        { id: "u-nour", email: "nour@demo.com", full_name: "نور الدين حسن", phone: "01099887766", role: "student", created_at: "2026-12-18T11:05:00Z" },
        { id: "u-hana", email: "hana@demo.com", full_name: "هنا أحمد", phone: "01055667788", stage: "prep", role: "student", created_at: "2026-12-27T20:10:00Z" },
        { id: "u-youssef", email: "youssef@demo.com", full_name: "يوسف عادل", phone: "01277889900", stage: "prep", role: "student", created_at: "2026-12-26T14:00:00Z" },
        { id: "u-kareem", email: "kareem@demo.com", full_name: "كريم طارق", phone: "01555667799", role: "student", created_at: "2026-12-24T19:30:00Z" }
      ],
      subscriptions: [
        { id: "s1", student_id: "u-sara", course_id: "c-prep-3", status: "active", amount: 200, source: "cash", started_at: "2026-12-11T10:00:00Z", activated_at: "2026-12-11T10:05:00Z", expires_at: "2027-06-01T00:00:00Z", note: "فودافون كاش ٢٠٠" },
        { id: "s2", student_id: "u-sara", course_id: "c-sec-1", status: "pending", amount: 250, started_at: "2026-12-20T18:00:00Z", activated_at: null, expires_at: null, sender_phone: "01122334455", receipt_path: "" },
        { id: "s3", student_id: "u-omar", course_id: "c-sec-2", status: "active", amount: 250, started_at: "2026-12-15T12:00:00Z", activated_at: "2026-12-15T12:10:00Z", expires_at: "2027-06-01T00:00:00Z", note: "" },
        { id: "s4", student_id: "u-nour", course_id: "c-prep-2", status: "suspended", amount: 180, started_at: "2026-12-19T08:00:00Z", activated_at: null, expires_at: null, note: "التحويل لسه موصلش" }
      ],
      access_codes: [
        { id: "k1", code: "SNTR-NOUR-2026", course_id: null, note: "نور الدين حسن — سنتر النور", max_uses: 1, uses: 0, expires_at: null, is_active: true, created_at: "2026-12-20T09:00:00Z" },
        { id: "k2", code: "SNTR-CENTER-2026", course_id: null, note: "سنتر النور — كود جماعي", max_uses: 25, uses: 1, expires_at: null, is_active: true, created_at: "2026-12-01T09:00:00Z" },
        { id: "k3", code: "SNTR-GEO-7X4K", course_id: "c-sec-2", note: "سنتر الأندلس — جغرافيا تانية ثانوي بس", max_uses: 10, uses: 0, expires_at: null, is_active: true, created_at: "2026-12-18T10:00:00Z" },
        { id: "k4", code: "SNTR-OLD-2025", course_id: null, note: "كود قديم — متوقف", max_uses: 30, uses: 30, expires_at: null, is_active: false, created_at: "2025-09-01T09:00:00Z" }
      ],
      code_redemptions: [
        { id: "r1", code_id: "k2", student_id: "u-omar", redeemed_at: "2026-12-16T09:10:00Z" }
      ],
      student_codes: [
        { id: "sc1", code: "SB-7K4M-Q9TD", scope: "i3", note: "سنتر النور", status: "active", student_id: "u-sara", max_devices: 1, created_at: "2026-12-08T09:00:00Z", used_at: "2026-12-08T20:12:00Z", approved_at: "2026-12-09T08:30:00Z" },
        { id: "sc2", code: "SB-2XPR-8HKL", scope: "s1", note: "", status: "pending", student_id: "u-omar", max_devices: 1, created_at: "2026-12-20T10:00:00Z", used_at: "2026-12-22T18:40:00Z", approved_at: null },
        { id: "sc3", code: "SB-9WQD-3ZRT", scope: "p6", note: "دفعة سادسة ابتدائي", status: "unused", student_id: null, max_devices: 1, created_at: "2026-12-21T11:00:00Z", used_at: null, approved_at: null },
        { id: "sc4", code: "SB-5MNH-6KPT", scope: "s2", note: "", status: "active", student_id: "u-nour", max_devices: 1, created_at: "2026-12-05T09:00:00Z", used_at: "2026-12-05T19:00:00Z", approved_at: "2026-12-06T09:00:00Z" },
        { id: "sc5", code: "SB-8RTY-4WQC", scope: "i1", note: "", status: "unused", student_id: null, max_devices: 1, created_at: "2026-12-21T11:00:00Z", used_at: null, approved_at: null }
      ],
      code_devices: [
        { id: "cd1", code_id: "sc1", student_id: "u-sara", device_id: "d-sara-android", label: "Android · تليفون", first_seen: "2026-12-08T20:12:00Z", last_seen: "2026-12-27T21:00:00Z" },
        { id: "cd2", code_id: "sc2", student_id: "u-omar", device_id: "d-omar-iphone", label: "iPhone · موبايل", first_seen: "2026-12-22T18:40:00Z", last_seen: "2026-12-27T19:00:00Z" },
        { id: "cd3", code_id: "sc4", student_id: "u-nour", device_id: "d-nour-1", label: "Android · موبايل", first_seen: "2026-12-05T19:00:00Z", last_seen: "2026-12-26T18:00:00Z" },
        { id: "cd4", code_id: "sc4", student_id: "u-nour", device_id: "d-nour-2", label: "Windows · لاب توب", first_seen: "2026-12-27T16:20:00Z", last_seen: "2026-12-27T22:10:00Z" }
      ],
      payments: [
        { id: "p1", student_id: "u-sara", course_id: "c-prep-3", amount: 200, method: "vodafone_cash", reference: "VF-8842130", paid_at: "2026-12-11T09:58:00Z", recorded_at: "2026-12-11T10:05:00Z" },
        { id: "p2", student_id: "u-omar", course_id: "c-sec-2", amount: 250, method: "vodafone_cash", reference: "VF-8890721", paid_at: "2026-12-15T11:52:00Z", recorded_at: "2026-12-15T12:10:00Z" }
      ],
      bundles: [
        { id: "b-t1-i3", kind: "term", title: "باقة الترم الأول — الصف الثالث الإعدادي", stage: "prep", grade: "i3", term: "term1", cover_url: "assets/img/covers/b-t1-i3.jpg", starts_at: "2026-09-20", ends_at: "2026-12-27",
          description: "الترم الأول كامل: الدراسات الاجتماعية والتاريخ والجغرافيا، بالترتيب. تفتح كورس ورا كورس: تسلّم واجب الكورس وتعمل امتحانه، واللي بعده يفتح لوحده.",
          price: 450, old_price: 560, course_ids: ["c-prep-3", "c-i3-t", "c-i3-g"], active: true, sort: 1, created_at: "2026-12-20T10:00:00Z" },
        { id: "b-t1-s1", kind: "term", title: "باقة الترم الأول — الصف الأول الثانوي", stage: "secondary", grade: "s1", term: "term1", cover_url: "assets/img/covers/b-t1-s1.jpg", starts_at: "2026-09-20", ends_at: "2026-12-27",
          description: "الترم الأول للصف الأول الثانوي كامل بالترتيب.",
          price: 300, old_price: 380, course_ids: ["c-sec-1"], active: true, sort: 2, created_at: "2026-12-20T10:00:00Z" },
        { id: "b-m11-i3", kind: "month", title: "باقة شهر نوفمبر — الصف الثالث الإعدادي", stage: "prep", grade: "i3", term: "term1", month: "11", cover_url: "assets/img/covers/b-m11-i3.jpg", starts_at: "2026-11-01", ends_at: "2026-11-30",
          description: "كورسات شهر نوفمبر بالترتيب: التاريخ والجغرافيا. نفس نظام الباقة: كورس ورا كورس.",
          price: 260, old_price: 320, course_ids: ["c-i3-t", "c-i3-g"], active: true, sort: 3, created_at: "2026-12-21T10:00:00Z" }
      ],
      lesson_access: [
        { id: "la1", student_id: "u-hana", lesson_id: "c-prep-3-l3", status: "active", amount: 60, source: "cash", sender_phone: "01055667788", started_at: "2026-12-27T20:20:00Z", activated_at: "2026-12-27T20:40:00Z", expires_at: null, note: "" }
      ],
      bundle_access: [
        { id: "ba1", student_id: "u-youssef", bundle_id: "b-t1-i3", status: "active", amount: 450, source: "cash", sender_phone: "01277889900", started_at: "2026-12-26T14:10:00Z", activated_at: "2026-12-26T15:00:00Z", expires_at: "2027-06-01T00:00:00Z", note: "" },
        { id: "ba2", student_id: "u-kareem", bundle_id: "b-t1-i3", status: "active", amount: 450, source: "cash", sender_phone: "01555667799", started_at: "2026-12-24T19:40:00Z", activated_at: "2026-12-24T20:10:00Z", expires_at: "2027-06-01T00:00:00Z", note: "" },
        { id: "ba3", student_id: "u-hana", bundle_id: "b-t1-i3", status: "pending", amount: 450, source: "cash", sender_phone: "01055667788", started_at: "2026-12-27T21:30:00Z", activated_at: null, expires_at: null, note: "مستني تأكيد التحويل" }
      ],
      bundle_exams: [
        { bundle_id: "b-t1-i3", title: "الامتحان الشامل — الترم الأول", active: true, price: 75, sell_alone: true, updated_at: "2026-12-27T18:00:00Z",
          questions: [
            { q: "الموقع الفلكي للوطن العربي بين خطي طول", opts: ["10° و 60° شرقاً", "20° و 40° شرقاً", "30° و 50° شرقاً"], a: 0 },
            { q: "أهم ما يميز مناخ الوطن العربي", opts: ["الجفاف وندرة الأمطار", "البرودة الشديدة", "الأمطار طول السنة"], a: 0 },
            { q: "ثورة ١٩١٩ في مصر قامت ضد", opts: ["الاحتلال البريطاني", "الدولة العثمانية", "الحملة الفرنسية"], a: 0 },
            { q: "أطول نهر في الوطن العربي", opts: ["النيل", "الفرات", "دجلة"], a: 0 }
          ] }
      ],
      exam_access: [
        { id: "ea1", student_id: "u-sara", bundle_id: "b-t1-i3", status: "pending", amount: 75, source: "cash", sender_phone: "01011223344", started_at: "2026-12-27T22:10:00Z", activated_at: null, expires_at: null, note: "" }
      ],
      exams: [
        { id: "x1", title: "الامتحان الشامل — الدراسات الاجتماعية", description: "امتحان على الترم الأول كله: جغرافيا الوطن العربي وتاريخ مصر الحديث.",
          stage: "prep", grade: "i3", bundle_id: "b-t1-i3", kind: "final", duration_minutes: 20, total_mark: 10, pass_mark: 5,
          scope_flags: ["term"], status: "published", price: 0, sell_alone: false, sort: 1, created_at: "2026-12-27T18:00:00Z", cover_url: "assets/img/covers/x1.jpg" },
        { id: "x2", title: "امتحان تجريبي — التاريخ", description: "امتحان قصير على أول وحدتين.",
          stage: "prep", grade: "i3", bundle_id: null, kind: "lesson", duration_minutes: 10, total_mark: 0, pass_mark: 0,
          scope_flags: [], status: "draft", price: 0, sell_alone: false, sort: 2, created_at: "2026-12-27T19:00:00Z" },
        { id: "x3", title: "امتحان سريع — جغرافيا", description: "امتحان موضوعي قصير: ٣ أسئلة اختيار من متعدد.",
          stage: "prep", grade: "i3", bundle_id: null, kind: "lesson", duration_minutes: 10, total_mark: 6, pass_mark: 3,
          scope_flags: ["single"], status: "published", price: 50, sell_alone: true, sort: 3, created_at: "2026-12-27T19:30:00Z",
          cover_url: "assets/img/covers/x3.jpg" }
      ],
      exam_questions: [
        { id: "x1q1", exam_id: "x1", kind: "mcq", body: "الموقع الفلكي للوطن العربي بين خطي طول", options: ["10° و 60° شرقاً", "20° و 40° شرقاً", "30° و 50° شرقاً"], mark: 2, sort: 1 },
        { id: "x1q2", exam_id: "x1", kind: "mcq", body: "أطول نهر في الوطن العربي", options: ["النيل", "الفرات", "دجلة"], mark: 2, sort: 2 },
        { id: "x1q3", exam_id: "x1", kind: "tf", body: "مناخ الوطن العربي بيتميز بالجفاف وندرة الأمطار", options: ["صح", "غلط"], mark: 2, sort: 3 },
        { id: "x1q4", exam_id: "x1", kind: "essay", body: "اكتب فقرة قصيرة عن أسباب ثورة ١٩١٩ في مصر", options: [], mark: 4, sort: 4 },
        { id: "x3q1", exam_id: "x3", kind: "mcq", body: "أكبر دولة عربية من حيث المساحة", options: ["الجزائر", "السودان", "السعودية"], mark: 2, sort: 1 },
        { id: "x3q2", exam_id: "x3", kind: "mcq", body: "أطول نهر في العالم", options: ["النيل", "الأمازون", "المسيسيبي"], mark: 2, sort: 2 },
        { id: "x3q3", exam_id: "x3", kind: "mcq", body: "البحر اللي بيفصل مصر عن السعودية", options: ["البحر الأحمر", "البحر المتوسط", "بحيرة قارون"], mark: 2, sort: 3 }
      ],
      exam_keys: [
        { question_id: "x1q1", exam_id: "x1", answer: 0 },
        { question_id: "x1q2", exam_id: "x1", answer: 0 },
        { question_id: "x1q3", exam_id: "x1", answer: 0 },
        { question_id: "x1q4", exam_id: "x1", answer: null },
        { question_id: "x3q1", exam_id: "x3", answer: 0 },
        { question_id: "x3q2", exam_id: "x3", answer: 0 },
        { question_id: "x3q3", exam_id: "x3", answer: 0 }
      ],
      exam_entitlements: [
        { student_id: "u-hana", exam_id: "x3", status: "active", started_at: "2026-12-27T21:00:00Z",
          activated_at: "2026-12-27T21:05:00Z", expires_at: null },
        { student_id: "u-sara", exam_id: "x3", status: "pending", started_at: "2026-12-27T22:30:00Z",
          activated_at: null, expires_at: null, sender_phone: "01011223344" }
      ],
      exam_attempts: [
        { id: "xa-sara", exam_id: "x1", student_id: "u-sara", started_at: "2026-12-27T21:00:00Z",
          submitted_at: "2026-12-27T21:14:00Z",
          answers: { "x1q1": 0, "x1q2": 1, "x1q3": 0, "x1q4": "ثورة ١٩١٩ قامت بسبب الاحتلال البريطاني وسوء الأحوال الاقتصادية، والاعتقالات اللي طالت الزعماء، ومطالبة المصريين بالاستقلال." },
          auto_mark: 4, essay_marks: {}, essay_mark: 0, final_mark: null, status: "submitted", graded_at: null },
        { id: "xa-youssef", exam_id: "x1", student_id: "u-youssef", started_at: "2026-12-27T20:00:00Z",
          submitted_at: "2026-12-27T20:18:00Z",
          answers: { "x1q1": 0, "x1q2": 1, "x1q3": 0, "x1q4": "الاحتلال البريطاني والظروف الاقتصادية الصعبة بعد الحرب العالمية الأولى." },
          auto_mark: 4, essay_marks: { "x1q4": 3 }, essay_mark: 3, final_mark: 7, status: "graded", graded_at: "2026-12-27T20:40:00Z" }
      ]
    };
  }

  function demoLoad() {
    let raw = localStorage.getItem(DEMO_KEY);
    if (!raw) { raw = JSON.stringify(demoSeed()); localStorage.setItem(DEMO_KEY, raw); }
    return JSON.parse(raw);
  }
  const demoSave = d => localStorage.setItem(DEMO_KEY, JSON.stringify(d));

  function demoUser() {
    const email = localStorage.getItem(SESSION_KEY);
    if (!email) return null;
    return demoLoad().profiles.find(p => p.email === email) || null;
  }

  /* ---------- باقات الترم: المسار الإلزامي ----------
     القواعد:
       • أول كورس في الباقة مفتوح على طول.
       • كورس جوه الباقة بيفتح لما اللي قبله يتقفل: واجبه اتسلّم وامتحانه اتعمل.
       • الامتحان نفسه في نفس الكورس بيفتح بعد ما واجب الكورس ده يتسلّم.
     الحالة: done (خلص) | hw (مستني الواجب) | exam (مستني الامتحان) | locked */
  function pathRows(bundle, uid, progress) {
    const courses = (bundle.course_ids || [])
      .map(id => (demoLoad().courses || []).find(c => c.id === id))
      .filter(Boolean);
    let prevDone = true;
    return courses.map((c, i) => {
      const mine = (progress || []).filter(p => p.course_id === c.id);
      const hw = mine.some(p => p.kind === "homework" && p.status === "submitted");
      const exam = mine.some(p => p.kind === "exam" && (p.status === "passed" || p.status === "failed"));
      const done = hw && exam;
      const state = done ? "done" : (!prevDone ? "locked" : (hw ? "exam" : "hw"));
      prevDone = prevDone && done;
      return { course_id: c.id, title: c.title, grade: c.grade, stage: c.stage,
               pos: i + 1, total: courses.length, hw, exam, done, state };
    });
  }

  function demoGate(courseId, uid) {
    const d = demoLoad();
    const acc = (d.bundle_access || []).filter(a => a.student_id === uid && a.status === "active" &&
      (!a.expires_at || new Date(a.expires_at) > new Date()));
    for (const a of acc) {
      const b = (d.bundles || []).find(x => x.id === a.bundle_id);
      if (!b || (b.course_ids || []).indexOf(courseId) < 0) continue;
      const pr = (d.student_progress || []).filter(x => x.student_id === uid);
      const rows = pathRows(b, uid, pr);
      const row = rows.find(r => r.course_id === courseId);
      return { bundle: b, access: a, row, rows };
    }
    return null;
  }

  const mediaVisible = (lesson, uid) => {
    if (!uid) return false;   /* مفيش مشاهدة قبل تسجيل الدخول */
    if (lesson.is_free) return true;
    const d = demoLoad();
    const p = d.profiles.find(x => x.id === uid);
    if (p && p.role === "admin") return true;
    const direct = d.subscriptions.some(s => s.student_id === uid && s.course_id === lesson.course_id &&
      s.status === "active" && (!s.expires_at || new Date(s.expires_at) > new Date()));
    if (direct) return true;
    const g = demoGate(lesson.course_id, uid);
    return !!(g && g.row && g.row.state !== "locked");
  };

  /* فيديو الدرس بيتقرا في طلب منفصل، والـRLS هو اللي بيقرر مين يشوفه.
     مهم: مينفعش نعمله embed جوه استعلام الدروس، لأن الزائر ملوش صلاحية
     على جدول lesson_media فكان الاستعلام كله بيرجع permission denied. */
  async function mediaFor(lessonIds) {
    const out = {};
    if (!LIVE || !sb || !lessonIds || !lessonIds.length) return out;
    try {
      const { data, error } = await sb.from("lesson_media")
        .select("lesson_id,youtube_url,pdf_url").in("lesson_id", lessonIds);
      if (!error) (data || []).forEach(r => { out[r.lesson_id] = r; });
    } catch (e) { /* الزائر مش هياخد صفوف — عادي */ }
    return out;
  }

  /* عناصر الدرس (٤ أقسام) — نفس فكرة mediaFor: استعلام منفصل،
     والـRLS هو اللي بيقرر مين يشوف العناصر. */
  async function itemsFor(lessonIds) {
    const out = {};
    if (!lessonIds || !lessonIds.length) return out;
    if (!LIVE) {
      const d = demoLoad();
      (d.lesson_items || []).forEach(it => {
        if (lessonIds.indexOf(it.lesson_id) === -1) return;
        (out[it.lesson_id] = out[it.lesson_id] || []).push(it);
      });
      Object.keys(out).forEach(k => out[k].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)));
      return out;
    }
    if (!sb) return out;
    try {
      const { data, error } = await sb.from("lesson_items")
        .select("*")
        .in("lesson_id", lessonIds).order("sort_order", { ascending: true });
      if (!error) (data || []).forEach(r => { (out[r.lesson_id] = out[r.lesson_id] || []).push(r); });
    } catch (e) { /* الزائر مش هياخد صفوف — عادي */ }
    return out;
  }

  const withMedia = (lesson, uid) => Object.assign({}, lesson, {
    lesson_media: mediaVisible(lesson, uid) ? lesson.lesson_media : []
  });

  /* ================= الواجهة العامة ================= */
  let profile = null;          // بروفايل المستخدم الحالي
  let subsCache = [];
  const listeners = [];

  function emit() { listeners.forEach(fn => { try { fn(profile); } catch (e) { console.error(e); } }); }

  /* ---------- الموبايل هو الأساسي، والإيميل الشكلي مجرد اسم حساب ---------- */
  const SYNTH_DOMAIN = "@students.alawli.local";
  function normPhone(v) {
    let d = String(v || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("20") === 0) d = "0" + d.slice(2);
    return d;
  }
  function emailForPhone(v) { return normPhone(v) + SYNTH_DOMAIN; }
  function isSynthEmail(e) { return String(e || "").toLowerCase().indexOf(SYNTH_DOMAIN) > -1; }

  /* ================= تعليمات مودال «قبل ما تبدأ» ================= */
  const INSTR_KEY = "sobhy_instr_v1";
  /* الأيقونات الجاهزة اللي الأدمن بيختار منها — مش كود */
  const PRESTART_ICONS = {
    monitor: '<rect x="3" y="4" width="18" height="14" rx="2.5"/><path d="M3 8.5h18"/><path d="M6.4 6.3h.01M8.8 6.3h.01"/>',
    idcard: '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><circle cx="8" cy="11" r="2.2"/><path d="M5.2 15.6c.6-1.3 1.6-2 2.8-2s2.2.7 2.8 2"/><path d="M14.5 10h4.2M14.5 13.2h3"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10" rx="2.4"/><path d="M8 10V7.6a4 4 0 0 1 8 0V10"/><path d="M12 14v2.2"/>',
    layers: '<path d="M12 3.5 3.5 8 12 12.5 20.5 8 12 3.5Z"/><path d="M3.5 12 12 16.5 20.5 12"/><path d="M3.5 16 12 20.5 20.5 16"/>',
    card: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/><path d="M6 14.5h3.5"/>',
    wifi: '<path d="M2.5 8.8a14 14 0 0 1 19 0"/><path d="M5.6 12.2a9.5 9.5 0 0 1 12.8 0"/><path d="M8.7 15.5a5 5 0 0 1 6.6 0"/><path d="M12 19h.01"/>',
    bell: '<path d="M18 8.5a6 6 0 1 0-12 0c0 6.6-2.6 8-2.6 8h17.2s-2.6-1.4-2.6-8"/><path d="M13.8 20.3a2.1 2.1 0 0 1-3.6 0"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19v3H6.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    phone: '<path d="M7 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 5 5a2 2 0 0 1 2-2Z"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 3 2.5 15 0 18M12 3c-2.5 3-2.5 15 0 18"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
    shield: '<path d="M12 3 5 6v6c0 4.4 3 7.6 7 9 4-1.4 7-4.6 7-9V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>'
  };
  /* السبعة الافتراضيين — بيظهروا لو الجدول فاضي أو حصل خطأ */
  const DEFAULT_INSTRUCTIONS = [
    { sort_order: 1, title: "سجّل من المتصفح", description: "استخدم Chrome من موبايلك أو اللابتوب.", icon: "monitor", is_active: true },
    { sort_order: 2, title: "اسمك بالعربي", description: "اكتب اسمك زي البطاقة، والحساب بيتفتح على رقم موبايلك فاكتبه صح.", icon: "idcard", is_active: true },
    { sort_order: 3, title: "حسابك ليك لوحدك", description: "حساب واحد لكل طالب، ومتشاركش كلمة السر مع حد.", icon: "lock", is_active: true },
    { sort_order: 4, title: "اختار صفك صح", description: "الكورسات بتظهر على حسب الصف.", icon: "layers", is_active: true },
    { sort_order: 5, title: "الاشتراك", description: "فودافون كاش أو كود السنتر، والكورس بيفتح بعد ما الإدارة تتأكد من الدفع.", icon: "card", is_active: true },
    { sort_order: 6, title: "النت قبل الفيديو", description: "اتأكد إن النت كويس، ولو حصلت مشكلة كلّم الدعم.", icon: "wifi", is_active: true },
    { sort_order: 7, title: "اسمح بالإشعارات", description: "أول ما تدخل حسابك دوس «سماح» عشان يوصلك إشعار على موبايلك لما اشتراكك يتفعّل.", icon: "bell", is_active: true }
  ];
  /* مفاتيح نصوص المودال في site_content */
  const PRESTART_KEYS = {
    enabled: "prestart.enabled",
    title: "prestart.title",
    welcome: "prestart.welcome",
    welcomeSub: "prestart.welcome_sub",
    foot: "prestart.foot"
  };

  const DB = {
    live: LIVE,
    stages: STAGES,
    stageName, stageKey, stageOfGrade, money,
    config: C,

    /* ---------- الحساب ---------- */
    async loadProfile() {
      accessCache = null;
      if (!LIVE) { profile = demoUser(); emit(); return profile; }
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { profile = null; emit(); return null; }
      /* parent_phone / admin_scopes ممكن ما يكونوش موجودين لو الـSQL الجديد لسه ما اتشغّلش —
         لو الاستعلام رجع خطأ بنرجع للأعمدة القديمة بدل ما الحساب يقع. */
      let data = null, error = null;
      ({ data, error } = await sb.from("profiles")
        .select("id,full_name,phone,role,email,parent_phone,admin_scopes").eq("id", user.id).maybeSingle());
      if (error) {
        ({ data, error } = await sb.from("profiles")
          .select("id,full_name,phone,role,email").eq("id", user.id).maybeSingle());
      }
      profile = error ? null : Object.assign({ email: user.email }, data);
      emit();
      return profile;
    },

    isAdmin() { return !!profile && profile.role === "admin"; },
    /* هل الأدمن الحالي معاه تخصص معيّن؟ (لو العمود لسه مش موجود = أدمن كامل) */
    can(scope) {
      if (!profile || profile.role !== "admin") return false;
      const sc = profile.admin_scopes;
      if (!sc || !sc.length) return true;
      return sc.indexOf("full") > -1 || sc.indexOf(scope) > -1;
    },

    /* ---------- كود الطالب: الحالة والتفعيل والأجهزة ---------- */
    async myAccess(force) {
      if (!profile) return { ok: true, has_code: false };
      if (accessCache && !force) return accessCache;
      if (!LIVE) {
        const d = demoLoad();
        const row = (d.student_codes || [])
          .filter(c => c.student_id === profile.id && c.status !== "revoked")
          .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))[0];
        if (!row) return (accessCache = { ok: true, has_code: false });
        const devs = (d.code_devices || []).filter(x => x.code_id === row.id);
        return (accessCache = {
          ok: true, has_code: true, status: row.status, scope: row.scope, code: row.code,
          device_count: devs.length, max_devices: row.max_devices || 1,
          over: devs.length > (row.max_devices || 1)
        });
      }
      const { data, error } = await sb.rpc("my_student_access");
      if (error) return { ok: false, has_code: false, error: error.message };
      return (accessCache = data || { ok: true, has_code: false });
    },

    access() { return accessCache; },

    async redeemStudentCode(raw) {
      if (!profile) throw new Error("سجل دخول الأول.");
      const code = String(raw || "").trim();
      if (!code) throw new Error("اكتب الكود الأول.");
      if (!LIVE) {
        const d = demoLoad();
        d.student_codes = d.student_codes || []; d.code_devices = d.code_devices || [];
        const k = d.student_codes.find(x => x.code.toUpperCase() === code.toUpperCase());
        if (!k) throw new Error("الكود غلط — راجع الحروف وحاول تاني.");
        if (k.status === "revoked") throw new Error("الكود ده متوقف، كلم المستر.");
        if (k.student_id && k.student_id !== profile.id)
          throw new Error("الكود ده مستخدم على حساب تاني — كل كود لطالب واحد.");
        if (k.status === "unused") {
          k.student_id = profile.id; k.status = "pending"; k.used_at = new Date().toISOString();
        }
        if (!d.code_devices.some(x => x.code_id === k.id && x.device_id === deviceId())) {
          d.code_devices.push({ id: "cd" + Date.now(), code_id: k.id, student_id: profile.id,
            device_id: deviceId(), label: deviceLabel(),
            first_seen: new Date().toISOString(), last_seen: new Date().toISOString() });
        }
        demoSave(d); accessCache = null;
        const n = d.code_devices.filter(x => x.code_id === k.id).length;
        return { ok: true, status: k.status, scope: k.scope, device_count: n,
                 max_devices: k.max_devices || 1, over: n > (k.max_devices || 1) };
      }
      const { data, error } = await sb.rpc("redeem_student_code",
        { p_code: code, p_device: deviceId(), p_label: deviceLabel() });
      if (error) throw new Error(error.message);
      const MAP = {
        not_found: "الكود غلط — راجع الحروف وحاول تاني.",
        used: "الكود ده مستخدم على حساب تاني — كل كود لطالب واحد.",
        revoked: "الكود ده متوقف، كلم المستر.",
        empty: "اكتب الكود الأول.",
        login: "سجل دخول الأول."
      };
      if (!data || data.ok !== true) throw new Error(MAP[(data && data.error) || ""] || "الكود مش شغال، جرب تاني.");
      accessCache = null;
      return data;
    },

    async touchDevice() {
      if (!profile) return null;
      if (!LIVE) return DB.myAccess();
      try {
        const { data } = await sb.rpc("touch_student_device",
          { p_device: deviceId(), p_label: deviceLabel() });
        if (data && data.ok) accessCache = data;
        return data;
      } catch (e) { return null; }
    },

    /* ---------- متابعة الطالب وولي الأمر ---------- */
    async saveProgress(kind, refId, status, extra) {
      if (!profile || DB.isAdmin()) return null;
      extra = extra || {};
      if (!LIVE) {
        const d = demoLoad();
        d.student_progress = d.student_progress || [];
        let row = d.student_progress.find(x => x.student_id === profile.id && x.kind === kind && x.ref_id === String(refId));
        if (!row) {
          row = { id: "pr" + Date.now() + Math.random().toString(36).slice(2, 6), student_id: profile.id, kind, ref_id: String(refId) };
          d.student_progress.push(row);
        }
        Object.assign(row, { status, updated_at: new Date().toISOString() });
        if (extra.score != null) row.score = extra.score;
        if (extra.total != null) row.total = extra.total;
        if (extra.course_id) row.course_id = extra.course_id;
        demoSave(d);
        return row;
      }
      try {
        const payload = {
          student_id: profile.id, kind, ref_id: String(refId), status,
          score: extra.score != null ? extra.score : null,
          total: extra.total != null ? extra.total : null,
          course_id: extra.course_id || null,
          updated_at: new Date().toISOString()
        };
        const { error } = await sb.from("student_progress")
          .upsert(payload, { onConflict: "student_id,kind,ref_id" });
        if (error) throw error;
        return payload;
      } catch (e) { console.warn("progress:", e.message); return null; }
    },

    async parentToken() {
      if (!profile) return "";
      if (!LIVE) {
        const d = demoLoad();
        const p = d.profiles.find(x => x.id === profile.id);
        if (p && !p.parent_token) { p.parent_token = "p-" + Math.random().toString(36).slice(2, 10); demoSave(d); }
        return (p && p.parent_token) || "";
      }
      try { const { data, error } = await sb.rpc("ensure_parent_token"); if (error) throw error; return data || ""; }
      catch (e) { return ""; }
    },

    /* تعديل رقم ولي الأمر من صفحتي */
    async updateParentPhone(phone) {
      const ph = String(phone || "").replace(/[^0-9]/g, "");
      if (!LIVE) {
        const d = demoLoad();
        const p = (d.profiles || []).find(x => x.email === localStorage.getItem(SESSION_KEY));
        if (p) { p.parent_phone = ph || null; demoSave(d); }
        if (profile) profile.parent_phone = ph || null;
        emit();
        return true;
      }
      if (!profile) throw new Error("سجّل دخول الأول");
      const { error } = await sb.from("profiles").update({ parent_phone: ph || null }).eq("id", profile.id);
      if (error) throw error;
      profile.parent_phone = ph || null;
      emit();
      return true;
    },

    /* ملخص ولي الأمر برقمه — بيستخدم RPC parent_summary_by_phone */
    async parentSummaryByPhone(phone) {
      const ph = String(phone || "").replace(/[^0-9]/g, "");
      if (!ph) throw new Error("اكتب رقم ولي الأمر");
      if (!LIVE) {
        const d = demoLoad();
        const p = (d.profiles || []).find(x => String(x.parent_phone || "").replace(/[^0-9]/g, "") === ph);
        if (!p) return { ok: false, reason: "no_student" };
        const full = await DB.parentSummary(p.parent_token || "");
        return full && full.ok ? full : { ok: false, reason: "no_student" };
      }
      const { data, error } = await sb.rpc("parent_summary_by_phone", { p_phone: ph });
      if (error) throw error;
      return data || { ok: false, reason: "no_student" };
    },

    async parentSummary(token) {
      if (!LIVE) {
        const d = demoLoad();
        const p = (d.profiles || []).find(x => x.parent_token === String(token || "").trim());
        if (!p) return { ok: false, error: "not_found" };
        const subs = (d.subscriptions || []).filter(x => x.student_id === p.id && x.status === "active");
        const ids = subs.map(x => x.course_id);
        const scope = ((d.student_codes || []).filter(x => x.student_id === p.id && x.status === "active")[0] || {}).scope || null;
        const pr = (d.student_progress || []).filter(x => x.student_id === p.id);
        const find = (kind, ref) => pr.find(x => x.kind === kind && x.ref_id === String(ref));
        const lessons = [];
        (d.lessons || []).filter(l => ids.indexOf(l.course_id) > -1).forEach(l => {
          const r = find("lesson", l.id);
          lessons.push({ title: l.title, course: (d.courses.find(c => c.id === l.course_id) || {}).title,
            state: r ? (r.status === "done" ? "done" : "opened") : "none", date: r ? r.updated_at : null });
        });
        const exams = [], homework = [];
        (d.lesson_items || []).forEach(it => {
          const l = (d.lessons || []).find(x => x.id === it.lesson_id);
          if (!l || ids.indexOf(l.course_id) < 0) return;
          const c = d.courses.find(x => x.id === l.course_id) || {};
          if (it.section === "exam" && it.kind === "quiz") {
            const r = find("exam", it.id);
            exams.push({ title: it.title, course: c.title, score: r ? r.score : null, total: r ? r.total : null,
              pass: !!(r && r.status === "passed"), done: !!r, date: r ? r.updated_at : null });
          }
          if (it.section === "homework") {
            const r = find("homework", it.id);
            homework.push({ title: it.title, course: c.title, done: !!r, date: r ? r.updated_at : null });
          }
        });
        return { ok: true, student: { name: p.full_name || "الطالب", scope }, exams, homework, lessons };
      }
      const { data, error } = await sb.rpc("parent_summary", { p_token: String(token || "").trim() });
      if (error) throw error;
      return data || { ok: false, error: "not_found" };
    },

    /* فلتر الكورسات على نطاق كود الطالب */
    filterByScope(list) {
      const a = accessCache;
      if (!a || !a.has_code || DB.isAdmin()) return list;
      return list.filter(c => inScope(c, a.scope));
    },

    /* هل المستخدم الحالي يقدر يشوف درس في الكورس ده؟
       الأدمن دايمًا، أو اشتراك active على نفس الكورس. */
    async hasCourseAccess(courseId) {
      if (DB.isAdmin()) return true;
      if (!profile) return false;
      try {
        const subs = await DB.mySubs();
        if ((subs || []).some(s => s.course_id === courseId && s.status === "active" &&
          (!s.expires_at || new Date(s.expires_at) > new Date()))) return true;
        const g = await DB.bundleGate(courseId);
        return !!(g && g.row && g.row.state !== "locked");
      } catch (e) { return false; }
    },
    me() { return profile; },

    /* معاينة الأدمن كطالب: بنبدّل البروفايل مؤقتًا لبروفايل الطالب
       (الصفحات بقت بتقرأ بياناته هو، والكتابة مقفولة في وضع المعاينة) */
    async setViewAs(id) {
      if (!id) return null;
      if (!LIVE) {
        const p = (demoLoad().profiles || []).find(x => x.id === id);
        if (!p) return null;
        profile = Object.assign({}, p); emit(); return profile;
      }
      const { data, error } = await sb.from("profiles").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) return null;
      profile = Object.assign({}, data); emit(); return profile;
    },

    onChange(fn) {
      listeners.push(fn);
      if (LIVE) sb.auth.onAuthStateChange(() => { DB.loadProfile().then(() => fn(profile)); });
      return fn;
    },

    async signUp({ email, password, full_name, phone, parent_phone, stage, grade, school,
                   governorate, study_system, father_phone, mother_phone, team_request }) {
      /* الموبايل إجباري. الإيميل لو اكتب بيتستخدم كحساب، ولو لأ بنصنع واحد من الرقم. */
      const realEmail = String(email || "").trim().toLowerCase();
      if (!normPhone(phone)) throw new Error("اكتب رقم موبايلك.");
      const authEmail = realEmail || emailForPhone(phone);
      if (!LIVE) {
        const d = demoLoad();
        if (d.profiles.some(p => p.email === authEmail || normPhone(p.phone) === normPhone(phone)))
          throw new Error("الرقم أو الإيميل ده مسجل قبل كده");
        d.profiles.push({ id: "u-" + Date.now(), email: authEmail, full_name, phone, parent_phone: parent_phone || null,
                          stage: stage || null, grade: grade || null, school: school || null,
                          governorate: governorate || null, study_system: study_system || null,
                          father_phone: father_phone || parent_phone || null, mother_phone: mother_phone || null,
                          role: "student", created_at: new Date().toISOString(),
                          team_request: !!team_request, team_requested_at: team_request ? new Date().toISOString() : null });
        demoSave(d); localStorage.setItem(SESSION_KEY, email);
        await DB.loadProfile(); return profile;
      }
      const { data, error } = await sb.auth.signUp({
        email: authEmail, password,
        options: { data: { full_name, phone, parent_phone: parent_phone || null, stage: stage || null,
                            grade: grade || null, school: school || null, governorate: governorate || null,
                            study_system: study_system || null, father_phone: father_phone || null,
                            mother_phone: mother_phone || null, team_request: !!team_request } }
      });
      if (error) throw error;
      if (!data.session) {
        const e = new Error("اتعمل الحساب. افتح إيميلك وأكد الحساب، وبعدها سجل دخول.");
        e.needsConfirm = true; throw e;
      }
      await DB.loadProfile(); return profile;
    },

    async signIn(identifier, password) {
      /* يقبل رقم موبايل أو إيميل — الاتنين بيوصلوا لنفس الحساب */
      const ident = String(identifier || "").trim();
      const email = ident.indexOf("@") > -1 ? ident.toLowerCase() : emailForPhone(ident);
      if (!LIVE) {
        const d = demoLoad();
        const p = d.profiles.find(x => x.email === email || normPhone(x.phone) === normPhone(ident));
        if (!p || password !== "123456") throw new Error("الإيميل أو الباسورد غلط");
        localStorage.setItem(SESSION_KEY, email);
        await DB.loadProfile(); return profile;
      }
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await DB.loadProfile(); return profile;
    },

    async signOut() {
      accessCache = null;
      if (!LIVE) { localStorage.removeItem(SESSION_KEY); profile = null; emit(); return; }
      await sb.auth.signOut(); profile = null; emit();
    },

    /* ---------- الكورسات ---------- */
    async listCourses(opts = {}) {
      if (!LIVE) {
        let list = demoLoad().courses.filter(c => c.is_published || DB.isAdmin());
        if (opts.stage) list = list.filter(c => c.stage === opts.stage);
        if (opts.grade) list = list.filter(c => (c.grade || "") === opts.grade);
        if (opts.featured) list = list.filter(c => c.is_featured);
        const d = demoLoad();
        list = DB.filterByScope(list);
        return list.sort((a, b) => a.sort - b.sort).map(c => Object.assign({}, c, {
          lesson_count: d.lessons.filter(l => l.course_id === c.id).length,
          created_at: c.created_at || "2026-12-24T09:00:00Z"
        }));
      }
      let q = sb.from("courses").select("*, lessons(count)");
      if (!DB.isAdmin()) q = q.eq("is_published", true);
      if (opts.stage) q = q.eq("stage", opts.stage);
      if (opts.grade) q = q.eq("grade", opts.grade);
      if (opts.featured) q = q.eq("is_featured", true);
      const { data, error } = await q.order("sort", { ascending: true });
      if (error) throw error;
      const rows = (data || []).map(c => Object.assign({}, c, {
        lesson_count: c.lessons && c.lessons[0] ? Number(c.lessons[0].count) : 0
      }));
      return DB.filterByScope(rows);
    },

    async getCourse(id) {
      if (!LIVE) {
        const d = demoLoad();
        const c = d.courses.find(x => x.id === id);
        if (!c) return null;
        return Object.assign({}, c, { lesson_count: d.lessons.filter(l => l.course_id === id).length });
      }
      const { data, error } = await sb.from("courses").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },

    /* ---------- الدروس ---------- */
    async lessonsOf(courseId) {
      if (!LIVE) {
        const d = demoLoad(), uid = profile && profile.id;
        return d.lessons.filter(l => l.course_id === courseId)
          .sort((a, b) => a.sort - b.sort).map(l => withMedia(l, uid));
      }
      const { data, error } = await sb.from("lessons")
        .select("id,course_id,title,description,duration_minutes,is_free,sort,pages")
        .eq("course_id", courseId).order("sort", { ascending: true });
      if (error) throw error;
      const rows = data || [];
      const mediaMap = await mediaFor(rows.map(r => r.id));
      return rows.map(r => Object.assign({}, r, { lesson_media: mediaMap[r.id] ? [mediaMap[r.id]] : [] }));
    },

    async getLesson(id) {
      if (!LIVE) {
        const d = demoLoad(), uid = profile && profile.id;
        const l = d.lessons.find(x => x.id === id);
        if (!l) return null;
        const course = d.courses.find(c => c.id === l.course_id);
        const items = (d.lesson_items || []).filter(i => i.lesson_id === l.id)
          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        return Object.assign(withMedia(l, uid), { courses: course, lesson_items: items });
      }
      const { data, error } = await sb.from("lessons")
        .select("id,course_id,title,description,duration_minutes,is_free,sort,pages,price,sell_alone,courses(id,title,stage,price,notes)")
        .eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) return data;
      const mediaMap = await mediaFor([data.id]);
      const itemsMap = await itemsFor([data.id]);
      return Object.assign({}, data, {
        lesson_media: mediaMap[data.id] ? [mediaMap[data.id]] : [],
        lesson_items: itemsMap[data.id] || []
      });
    },

    /* ---------- الاشتراكات ---------- */
    async mySubs() {
      if (!profile) return [];
      if (!LIVE) {
        const d = demoLoad();
        return d.subscriptions.filter(s => s.student_id === profile.id)
          .map(s => Object.assign({}, s, { courses: d.courses.find(c => c.id === s.course_id) }));
      }
      const { data, error } = await sb.from("subscriptions")
        .select("id,course_id,status,amount,source,started_at,expires_at,activated_at,note,payment_ref,sender_phone,receipt_path,courses(id,title,stage,price)")
        .eq("student_id", profile.id);
      if (error) throw error;
      subsCache = data || [];
      return subsCache;
    },

    /* الطالب يبعت طلب اشتراك من الفورم */
    async requestSub({ course_id, sender_phone, receipt_path, note }) {
      if (!profile) throw new Error("سجّل دخول الأول");
      if (!LIVE) {
        const d = demoLoad();
        let s = d.subscriptions.find(x => x.student_id === profile.id && x.course_id === course_id);
        if (s && s.status === "active") throw new Error("الاشتراك مفعّل بالفعل");
        if (!s) {
          s = { id: "s" + Date.now(), student_id: profile.id, course_id, amount: 0, status: "pending", started_at: new Date().toISOString() };
          d.subscriptions.push(s);
        }
        s.status = "pending";
        s.sender_phone = sender_phone || "";
        if (receipt_path) s.receipt_path = receipt_path;
        s.note = note || "";
        demoSave(d);
        return s;
      }
      const payload = {
        student_id: profile.id, course_id, status: "pending",
        sender_phone: sender_phone || null, note: note || null
      };
      if (receipt_path) payload.receipt_path = receipt_path;
      const { data, error } = await sb.from("subscriptions").upsert(payload, { onConflict: "student_id,course_id" }).select().maybeSingle();
      if (error) throw error;
      return data;
    },

    /* الطالب يدخل كود السنتر → الكورس يفتح على حسابه */
    async redeemCode(raw) {
      if (!profile) throw new Error("سجّل دخول الأول عشان الكود يفتح على حسابك");
      const code = String(raw || "").trim().replace(/\s+/g, "");
      if (!code) throw new Error("اكتب الكود الأول");

      if (!LIVE) {
        const d = demoLoad();
        d.access_codes = d.access_codes || [];
        d.code_redemptions = d.code_redemptions || [];
        const k = d.access_codes.find(x => x.code.toUpperCase() === code.toUpperCase());
        const fail = m => { throw new Error(m); };
        if (!k) fail("الكود مش موجود. راجع الحروف والأرقام وجرب تاني.");
        if (!k.is_active) fail("الكود ده متوقف. كلّم المستر.");
        if (k.expires_at && new Date(k.expires_at) <= new Date()) fail("الكود ده انتهت صلاحيته.");

        const usedBefore = d.code_redemptions.some(r => r.code_id === k.id && r.student_id === profile.id);
        if (usedBefore) return { ok: true, already: true, all_courses: !k.course_id, course_id: k.course_id };

        if (k.uses >= k.max_uses) fail("الكود ده خلص عدد الطلبة بتاعه. كلّم المستر.");

        d.code_redemptions.push({ id: "r" + Date.now(), code_id: k.id, student_id: profile.id, redeemed_at: new Date().toISOString() });
        k.uses += 1;

        const targets = k.course_id ? [k.course_id] : d.courses.filter(c => c.is_published).map(c => c.id);
        targets.forEach(cid => {
          let s = d.subscriptions.find(x => x.student_id === profile.id && x.course_id === cid);
          if (!s) { s = { id: "s" + Date.now() + cid, student_id: profile.id, course_id: cid, started_at: new Date().toISOString() }; d.subscriptions.push(s); }
          Object.assign(s, {
            status: "active", amount: 0, source: "code", note: "كود سنتر: " + k.code,
            activated_at: new Date().toISOString(), expires_at: null
          });
        });
        demoSave(d);
        const c = k.course_id ? (d.courses.find(x => x.id === k.course_id) || {}) : {};
        return { ok: true, already: false, all_courses: !k.course_id, course_id: k.course_id,
                 course_title: c.title, courses_count: targets.length };
      }

      const { data, error } = await sb.rpc("redeem_access_code", { p_code: code });
      if (error) throw error;
      if (!data || data.ok !== true) {
        const MSG = {
          login: "سجّل دخول الأول عشان الكود يفتح على حسابك",
          empty: "اكتب الكود الأول",
          not_found: "الكود مش موجود. راجع الحروف والأرقام وجرب تاني.",
          disabled: "الكود ده متوقف. كلّم المستر.",
          expired: "الكود ده انتهت صلاحيته. كلّم المستر.",
          used_up: "الكود ده خلص عدد الطلبة بتاعه. كلّم المستر."
        };
        throw new Error(MSG[(data && data.error) || ""] || "الكود مش شغال. كلّم المستر.");
      }
      return data;
    },

    activeSubs(subs) {
      const now = new Date();
      return (subs || []).filter(s => s.status === "active" && (!s.expires_at || new Date(s.expires_at) > now));
    },

    /* الطالب يرفع صورة تحويله — باكِت خاص، فولدر باسم معرّفه */
    async uploadReceipt(file) {
      if (!file) return null;
      if (!/^image\//.test(file.type)) throw new Error("الملف ده مش صورة");
      if (file.size > 8 * 1024 * 1024) throw new Error("الصورة أكبر من ٨ ميجا — جرب صورة أصغر");
      const dataUrl = await shrinkImage(file, 1400, 0.8);
      if (!LIVE) {
        if (dataUrl.length > 1.7e6) throw new Error("الصورة كبيرة — جرب صورة أصغر");
        return dataUrl;
      }
      const uid = (profile && profile.id) || "anon";
      const mime = dataUrlMime(dataUrl);
      const path = uid + "/" + Date.now() + "." + extForMime(mime);
      const { error } = await sb.storage.from("receipts").upload(path, await dataUrlToBlob(dataUrl), {
        cacheControl: "3600", upsert: false, contentType: mime
      });
      if (error) throw error;
      return path;
    },

    /* ---------- محتوى الموقع ---------- */
    async content() {
      if (!LIVE) {
        try { return JSON.parse(localStorage.getItem(CONTENT_KEY) || "{}"); } catch (e) { return {}; }
      }
      const { data, error } = await sb.from("site_content").select("key,value");
      if (error) throw error;
      const m = {};
      (data || []).forEach(r => { m[r.key] = r.value; });
      return m;
    },

    /* ---------- تعليمات مودال التسجيل ---------- */
    async signupInstructions() {
      if (!LIVE) {
        try {
          const raw = localStorage.getItem(INSTR_KEY);
          if (raw) return JSON.parse(raw);
        } catch (e) { }
        return DEFAULT_INSTRUCTIONS.map((r, i) => Object.assign({ id: "d" + i }, r));
      }
      const { data, error } = await sb.from("signup_instructions")
        .select("id,sort_order,title,description,icon,is_active")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data || [];
    },

    /* ---------- إشعارات المتصفح (Web Push) ---------- */
    push: {
      async save(sub) {
        if (!sub || !sub.endpoint) throw new Error("الاشتراك مش مظبوط");
        if (!LIVE) {
          try { localStorage.setItem("sobhy_push_demo", JSON.stringify(sub)); } catch (e) { }
          return true;
        }
        const k = sub.keys || {};
        const { error } = await sb.from("push_subscriptions").upsert({
          endpoint: sub.endpoint, user_id: profile.id,
          p256dh: k.p256dh || "", auth: k.auth || "",
          ua: String(navigator.userAgent || "").slice(0, 120)
        }, { onConflict: "endpoint" });
        if (error) throw error;
        return true;
      },
      async remove(endpoint) {
        if (!LIVE) { try { localStorage.removeItem("sobhy_push_demo"); } catch (e) { } return true; }
        const { error } = await sb.from("push_subscriptions").delete().eq("endpoint", endpoint);
        if (error) throw error;
        return true;
      }
    },

    /* ---------- لوحة التحكم (أدمن) ---------- */
    admin: {
      async students() {
        if (!LIVE) {
          const d = demoLoad();
          return d.profiles.map(p => Object.assign({}, p, {
            subscriptions: d.subscriptions.filter(s => s.student_id === p.id)
              .map(s => Object.assign({}, s, { courses: d.courses.find(c => c.id === s.course_id) }))
          }));
        }
        const { data, error } = await sb.from("profiles")
          .select("*, subscriptions(id,course_id,status,amount,source,activated_at,note,payment_ref,sender_phone,receipt_path,started_at,expires_at,courses(id,title))")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return (data || []).map(u => Object.assign({}, u, { email: isSynthEmail(u.email) ? "" : u.email }));
      },

      async setSub({ student_id, course_id, status, amount, note }) {
        if (!LIVE) {
          const d = demoLoad();
          let s = d.subscriptions.find(x => x.student_id === student_id && x.course_id === course_id);
          if (!s) { s = { id: "s" + Date.now(), student_id, course_id, amount: amount || 0, started_at: new Date().toISOString() }; d.subscriptions.push(s); }
          s.status = status;
          if (status === "active") { s.activated_at = new Date().toISOString(); s.expires_at = new Date(Date.now() + 180 * 864e5).toISOString(); }
          if (note !== undefined) s.note = note;
          demoSave(d); return s;
        }
        const { data, error } = await sb.from("subscriptions").upsert({
          student_id, course_id, status,
          amount: amount || 0,
          note: note || null,
          activated_at: status === "active" ? new Date().toISOString() : null
        }, { onConflict: "student_id,course_id" }).select().maybeSingle();
        if (error) throw error;
        /* إشعار المتصفح للطالب — لو فشل مش بيوقف التفعيل */
        if (status === "active") {
          try {
            const { data: c } = await sb.from("courses").select("title").eq("id", course_id).maybeSingle();
            await sendPush(student_id, "اشتراكك اتفعّل ✅",
              "كورس " + ((c && c.title) || "") + " مفتوح على حسابك — ادخل وابدأ.",
              "course.html?id=" + course_id);
          } catch (e) { }
        }
        return data;
      },

      /* حذف حساب طالب نهائي — الأدمن الكامل بس (الدالة في الداتابيز بترفض غيره) */
      async deleteStudent(id) {
        if (!LIVE) {
          const d = demoLoad();
          const keys = ["student_id", "user_id", "referrer_id", "referred_id", "student"];
          Object.keys(d).forEach(k => {
            if (Array.isArray(d[k])) {
              d[k] = d[k].filter(row => {
                if (!row || typeof row !== "object") return true;
                return !keys.some(kk => row[kk] === id);
              });
            }
          });
          d.profiles = (d.profiles || []).filter(p => p.id !== id);
          demoSave(d);
          return { ok: true };
        }
        const { data, error } = await sb.rpc("admin_delete_student", { p_id: id });
        if (error) throw error;
        if (!data || data.ok !== true) {
          const code = (data && data.error) || "";
          throw new Error(code === "admin" ? "الحذف للأدمن الكامل بس"
            : code === "self" ? "مش ممكن تحذف حسابك انت"
            : code === "linked" ? "فيه بيانات مربوطة بالطالب ومنعت الحذف — كلم الدعم"
            : "الحساب مش موجود");
        }
        return data;
      },

      async payments() {
        if (!LIVE) {
          const d = demoLoad();
          return d.payments.map(p => Object.assign({}, p, {
            profiles: d.profiles.find(x => x.id === p.student_id),
            courses: d.courses.find(c => c.id === p.course_id)
          })).sort((a, b) => (b.paid_at || "").localeCompare(a.paid_at || ""));
        }
        const { data, error } = await sb.from("payments")
          .select("id,amount,method,reference,paid_at,recorded_at,profiles(full_name,phone),courses(title)")
          .order("paid_at", { ascending: false });
        if (error) throw error;
        return data || [];
      },

      async addPayment({ student_id, course_id, amount, reference, paid_at }) {
        if (!LIVE) {
          const d = demoLoad();
          d.payments.push({ id: "p" + Date.now(), student_id, course_id, amount, method: "vodafone_cash", reference, paid_at: paid_at || new Date().toISOString(), recorded_at: new Date().toISOString() });
          demoSave(d); return;
        }
        const { error } = await sb.from("payments").insert({
          student_id, course_id, amount, reference,
          method: "vodafone_cash", paid_at: paid_at || new Date().toISOString()
        });
        if (error) throw error;
      },

      /* ---------- أكواد الطلاب ---------- */
      async studentCodes() {
        if (!LIVE) {
          const d = demoLoad();
          return (d.student_codes || []).map(k => {
            const devs = (d.code_devices || []).filter(x => x.code_id === k.id);
            return Object.assign({}, k, {
              profiles: d.profiles.find(p => p.id === k.student_id) || null,
              devices: devs, device_count: devs.length
            });
          }).sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
        }
        const { data, error } = await sb.from("student_codes")
          .select("id,code,scope,note,status,student_id,max_devices,created_at,used_at,approved_at,revoked_at,profiles(full_name,phone,email),code_devices(device_id,label,first_seen,last_seen)")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return (data || []).map(k => Object.assign({}, k, { devices: k.code_devices || [], device_count: (k.code_devices || []).length }));
      },

      async genStudentCodes(scope, count, note, maxDevices) {
        if (!LIVE) {
          const d = demoLoad();
          d.student_codes = d.student_codes || [];
          const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
          const part = n => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
          const out = [];
          const n = Math.max(1, Math.min(200, Number(count) || 1));
          for (let i = 0; i < n; i++) {
            let code;
            do { code = "SB-" + part(4) + "-" + part(4); } while (d.student_codes.some(x => x.code === code));
            d.student_codes.push({ id: "sc" + Date.now() + i, code, scope, note: note || "",
              status: "unused", student_id: null, max_devices: Number(maxDevices) || 1,
              created_at: new Date().toISOString(), used_at: null, approved_at: null });
            out.push(code);
          }
          demoSave(d);
          return out;
        }
        const { data, error } = await sb.rpc("admin_generate_student_codes",
          { p_scope: scope, p_count: Number(count) || 1, p_note: note || null, p_max_devices: Number(maxDevices) || 1 });
        if (error) throw error;
        return (data && data.codes) || [];
      },

      async setStudentCodeStatus(id, status) {
        if (!LIVE) {
          const d = demoLoad();
          const k = (d.student_codes || []).find(x => x.id === id);
          if (!k) throw new Error("الكود مش موجود");
          if (status === "active" && !k.student_id) throw new Error("الكود لسه محدش دخّله");
          k.status = status;
          if (status === "active") {
            k.approved_at = new Date().toISOString(); k.revoked_at = null;
            const scope = k.scope;
            d.courses.filter(c => c.is_published && inScope(c, scope)).forEach(c => {
              const ex = d.subscriptions.find(s => s.student_id === k.student_id && s.course_id === c.id);
              if (ex) { if (ex.status !== "active") { ex.status = "active"; ex.activated_at = new Date().toISOString(); } }
              else d.subscriptions.push({ id: "s" + Date.now() + c.id, student_id: k.student_id, course_id: c.id,
                status: "active", amount: 0, source: "code", note: "كود طالب: " + k.code,
                started_at: new Date().toISOString(), activated_at: new Date().toISOString(), expires_at: null });
            });
          }
          if (status === "revoked") {
            k.revoked_at = new Date().toISOString();
            d.subscriptions = d.subscriptions.filter(s => !(s.student_id === k.student_id && s.source === "code"));
          }
          demoSave(d);
          return { ok: true, status };
        }
        const { data, error } = await sb.rpc("admin_set_student_code_status", { p_id: id, p_status: status });
        if (error) throw error;
        return data;
      },

      async saveCourse(c) {
        if (!LIVE) {
          const d = demoLoad();
          c = Object.assign({}, c, { stage: stageOfGrade(c.grade) || c.stage });
          if (c.id) { Object.assign(d.courses.find(x => x.id === c.id), c); }
          else { c.id = "c" + Date.now(); c.sort = d.courses.length + 1; d.courses.push(c); }
          demoSave(d); return c;
        }
        const payload = {
          stage: stageOfGrade(c.grade) || c.stage, grade: c.grade || null, title: c.title, description: c.description, cover_url: c.cover_url || null,
          price: Number(c.price) || 0, old_price: Number(c.old_price) || 0,
          is_featured: !!c.is_featured, is_published: !!c.is_published
        };
        if (c.id) {
          const { data, error } = await sb.from("courses").update(payload).eq("id", c.id).select().maybeSingle();
          if (error) throw error; return data;
        }
        const { data, error } = await sb.from("courses").insert(payload).select().maybeSingle();
        if (error) throw error; return data;
      },

      /* إظهار/إخفاء كورس للطلاب — الإخفاء مش مسح */
      async setCoursePublished(id, on) {
        if (!LIVE) {
          const d = demoLoad();
          const c = (d.courses || []).find(x => x.id === id);
          if (c) c.is_published = !!on;
          demoSave(d); return true;
        }
        const { error } = await sb.from("courses").update({ is_published: !!on }).eq("id", id);
        if (error) throw error; return true;
      },

      /* إظهار/إخفاء باقة (ترم/شهر) للطلاب */
      async setBundleActive(id, on) {
        if (!LIVE) {
          const d = demoLoad();
          const b = (d.bundles || []).find(x => x.id === id);
          if (b) b.active = !!on;
          demoSave(d); return true;
        }
        const { error } = await sb.from("bundles").update({ active: !!on }).eq("id", id);
        if (error) throw error; return true;
      },

      async deleteCourse(id) {
        if (!LIVE) { const d = demoLoad(); d.courses = d.courses.filter(c => c.id !== id); d.lessons = d.lessons.filter(l => l.course_id !== id); demoSave(d); return; }
        const { error } = await sb.from("courses").delete().eq("id", id);
        if (error) throw error;
      },

      async saveLesson(l) {
        if (!LIVE) {
          const d = demoLoad();
          if (l.id) {
            const old = d.lessons.find(x => x.id === l.id);
            Object.assign(old, { title: l.title, description: l.description, duration_minutes: l.duration_minutes, is_free: l.is_free, sort: l.sort,
              pages: l.pages || null, price: Number(l.price) || 0, sell_alone: !!l.sell_alone });
            old.lesson_media = [{ youtube_url: l.youtube_url, pdf_url: l.pdf_url }];
          } else {
            d.lessons.push({
              id: "l" + Date.now(), course_id: l.course_id, title: l.title, description: l.description,
              duration_minutes: l.duration_minutes, is_free: l.is_free, pages: l.pages || null,
              price: Number(l.price) || 0, sell_alone: !!l.sell_alone,
              sort: d.lessons.filter(x => x.course_id === l.course_id).length + 1,
              lesson_media: [{ youtube_url: l.youtube_url, pdf_url: l.pdf_url }]
            });
          }
          demoSave(d); return;
        }
        const payload = {
          course_id: l.course_id, title: l.title, description: l.description || null,
          duration_minutes: Number(l.duration_minutes) || 0, is_free: !!l.is_free,
          pages: (l.pages || "").trim() || null,
          price: Number(l.price) || 0, sell_alone: !!l.sell_alone,
          sort: Number(l.sort) || 1
        };
        let lessonId = l.id;
        if (lessonId) {
          const { error } = await sb.from("lessons").update(payload).eq("id", lessonId);
          if (error) throw error;
        } else {
          const { data, error } = await sb.from("lessons").insert(payload).select("id").maybeSingle();
          if (error) throw error; lessonId = data.id;
        }
        const { error: mErr } = await sb.from("lesson_media").upsert({
          lesson_id: lessonId, youtube_url: l.youtube_url || null, pdf_url: l.pdf_url || null
        }, { onConflict: "lesson_id" });
        if (mErr) throw mErr;
      },

      async deleteLesson(id) {
        if (!LIVE) { const d = demoLoad(); d.lessons = d.lessons.filter(l => l.id !== id); demoSave(d); return; }
        const { error } = await sb.from("lessons").delete().eq("id", id);
        if (error) throw error;
      },

      /* ---------- محتوى الموقع ---------- */
      async saveContent(map) {
        const rows = Object.keys(map).map(k => ({ key: k, value: map[k] == null ? "" : String(map[k]) }));
        if (!rows.length) return;
        if (!LIVE) {
          let cur = {};
          try { cur = JSON.parse(localStorage.getItem(CONTENT_KEY) || "{}"); } catch (e) {}
          rows.forEach(r => { cur[r.key] = r.value; });
          localStorage.setItem(CONTENT_KEY, JSON.stringify(cur));
          return;
        }
        const { error } = await sb.from("site_content").upsert(rows, { onConflict: "key" });
        if (error) throw error;
      },

      async resetContent(keys) {
        if (!keys || !keys.length) return;
        if (!LIVE) {
          let cur = {};
          try { cur = JSON.parse(localStorage.getItem(CONTENT_KEY) || "{}"); } catch (e) {}
          keys.forEach(k => { delete cur[k]; });
          localStorage.setItem(CONTENT_KEY, JSON.stringify(cur));
          return;
        }
        const { error } = await sb.from("site_content").delete().in("key", keys);
        if (error) throw error;
      },

      /* رفع صورة: Supabase Storage (باكِت media) أو dataURL في وضع المعاينة */
      async uploadImage(file) {
        if (!file) throw new Error("اختار صورة الأول");
        if (!/^image\//.test(file.type)) throw new Error("الملف ده مش صورة");
        if (file.size > 8 * 1024 * 1024) throw new Error("الصورة أكبر من ٨ ميجا — جرب صورة أصغر");

        const isSvg = /svg/.test(file.type);
        const dataUrl = isSvg ? await fileToDataUrl(file) : await shrinkImage(file, 1600, 0.86);

        if (!LIVE) {
          if (dataUrl.length > 1.7e6) throw new Error("الصورة كبيرة على وضع المعاينة — جرب صورة أصغر");
          return dataUrl;
        }

        /* النوع والامتداد من الصورة نفسها — مش jpg ثابت،
           عشان اللوجو الشفاف مايتخزّنش JPG بخلفية سودا. */
        const mime = isSvg ? "image/svg+xml" : dataUrlMime(dataUrl);
        const ext = extForMime(mime);
        const path = `site/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const body = isSvg ? file : await dataUrlToBlob(dataUrl);
        const { error } = await sb.storage.from("media").upload(path, body, {
          cacheControl: "31536000", upsert: false,
          contentType: mime
        });
        if (error) throw error;
        const { data } = sb.storage.from("media").getPublicUrl(path);
        return data.publicUrl;
      },

      /* رفع أي ملف (PDF/صورة/غيره) لباكِت media — للأدمن بس */
      async uploadFile(file, folder) {
        if (!file) throw new Error("اختار ملف الأول");
        if (file.size > 20 * 1024 * 1024) throw new Error("الملف أكبر من ٢٠ ميجا");
        if (!LIVE) {
          const dataUrl = await fileToDataUrl(file);
          if (dataUrl.length > 1.7e6) throw new Error("الملف كبير على وضع المعاينة — جرب ملف أصغر");
          return dataUrl;
        }
        const ext = (String(file.name || "").split(".").pop() || "bin").toLowerCase().slice(0, 5);
        const path = (folder || "files") + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;
        const { error } = await sb.storage.from("media").upload(path, file, {
          cacheControl: "31536000", upsert: false,
          contentType: file.type || "application/octet-stream"
        });
        if (error) throw error;
        const { data } = sb.storage.from("media").getPublicUrl(path);
        return data.publicUrl;
      },

      /* ---------- عناصر الدرس (٤ أقسام) ---------- */
      async itemsOfLesson(lessonId) {
        if (!lessonId) return [];
        if (!LIVE) {
          const d = demoLoad();
          return (d.lesson_items || []).filter(i => i.lesson_id === lessonId)
            .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        }
        const { data, error } = await sb.from("lesson_items")
          .select("*")
          .eq("lesson_id", lessonId).order("sort_order", { ascending: true });
        if (error) throw error;
        return data || [];
      },

      async saveItem(item) {
        const payload = {
          lesson_id: item.lesson_id, section: item.section, title: item.title,
          kind: item.kind, url: item.url, sort_order: Number(item.sort_order) || 1
        };
        if (item.questions !== undefined) payload.questions = item.questions;
        if (!LIVE) {
          const d = demoLoad();
          d.lesson_items = d.lesson_items || [];
          if (item.id) {
            const old = d.lesson_items.find(x => x.id === item.id);
            if (old) Object.assign(old, payload); else d.lesson_items.push(Object.assign({ id: item.id }, payload));
          } else {
            d.lesson_items.push(Object.assign({ id: "li" + Date.now() }, payload));
          }
          demoSave(d);
          return;
        }
        const send = async () => (item.id
          ? await sb.from("lesson_items").update(payload).eq("id", item.id)
          : await sb.from("lesson_items").insert(payload));
        let { error } = await send();
        /* لو العمود questions لسه مش موجود: نحفظ باقي العنصر وننبّه */
        if (error && /questions/i.test(error.message || "")) {
          const retry = Object.assign({}, payload);
          delete retry.questions;
          ({ error } = await (item.id
            ? sb.from("lesson_items").update(retry).eq("id", item.id)
            : sb.from("lesson_items").insert(retry)));
          if (!error) throw new Error("اتحفظ العنصر، بس الأسئلة محتاجة تشغيل sql/schema.sql مرة عشان عمود questions يتضاف.");
        }
        if (error) throw error;
      },

      async deleteItem(id) {
        if (!LIVE) {
          const d = demoLoad();
          d.lesson_items = (d.lesson_items || []).filter(x => x.id !== id);
          demoSave(d); return;
        }
        const { error } = await sb.from("lesson_items").delete().eq("id", id);
        if (error) throw error;
      },

      /* ---------- صورة التحويل ---------- */
      async receiptUrl(path) {
        if (!path) return null;
        if (!LIVE) return path;
        const { data, error } = await sb.storage.from("receipts").createSignedUrl(path, 3600);
        if (error) throw error;
        return data && data.signedUrl;
      },

      /* ---------- أكواد السنتر ---------- */
      async codes() {
        if (!LIVE) {
          const d = demoLoad();
          return (d.access_codes || []).map(k => Object.assign({}, k, {
            courses: d.courses.find(c => c.id === k.course_id),
            code_redemptions: (d.code_redemptions || [])
              .filter(r => r.code_id === k.id)
              .map(r => Object.assign({}, r, { profiles: d.profiles.find(p => p.id === r.student_id) }))
          })).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
        }
        const { data, error } = await sb.from("access_codes")
          .select("id,code,course_id,note,max_uses,uses,expires_at,is_active,created_at,courses(title),code_redemptions(student_id,redeemed_at,profiles(full_name))")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data || [];
      },

      async createCode({ course_id, code, max_uses, note, expires_at }) {
        const clean = String(code || "").trim().toUpperCase().replace(/\s+/g, "");
        if (!clean) throw new Error("اكتب الكود أو دوس «ولّد»");
        if (!LIVE) {
          const d = demoLoad();
          d.access_codes = d.access_codes || [];
          if (d.access_codes.some(k => k.code.toUpperCase() === clean)) throw new Error("الكود ده موجود بالفعل");
          const k = {
            id: "k" + Date.now(), code: clean, course_id: course_id || null,
            note: note || "", max_uses: Number(max_uses) || 1, uses: 0,
            expires_at: expires_at || null, is_active: true, created_at: new Date().toISOString()
          };
          d.access_codes.push(k); demoSave(d); return k;
        }
        const { data, error } = await sb.from("access_codes").insert({
          code: clean, course_id: course_id || null, note: note || null,
          max_uses: Number(max_uses) || 1,
          expires_at: expires_at || null
        }).select().maybeSingle();
        if (error) {
          if (/duplicate|unique/i.test(error.message)) throw new Error("الكود ده موجود بالفعل");
          throw error;
        }
        return data;
      },

      async toggleCode(id, is_active) {
        if (!LIVE) {
          const d = demoLoad();
          const k = d.access_codes.find(x => x.id === id);
          if (k) { k.is_active = is_active; demoSave(d); }
          return k;
        }
        const { error } = await sb.from("access_codes").update({ is_active }).eq("id", id);
        if (error) throw error;
      },

      async deleteCode(id) {
        if (!LIVE) {
          const d = demoLoad();
          d.access_codes = (d.access_codes || []).filter(k => k.id !== id);
          demoSave(d); return;
        }
        const { error } = await sb.from("access_codes").delete().eq("id", id);
        if (error) throw error;
      },

      async resetDemo() {
        localStorage.removeItem(DEMO_KEY); localStorage.removeItem(SESSION_KEY);
        location.href = "index.html";
      }
    }
  };

  /* =====================================================================
     باقات الترم — منتج منفصل: باقة فيها كورسات الترم كلها بالترتيب
     ===================================================================== */
  DB.listBundles = async function (opts) {
    opts = opts || {};
    if (!LIVE) {
      let list = (demoLoad().bundles || []).filter(b => b.active || DB.isAdmin());
      if (opts.grade) list = list.filter(b => b.grade === opts.grade);
      if (opts.stage) list = list.filter(b => b.stage === opts.stage);
      if (opts.kind) list = list.filter(b => (b.kind || "term") === opts.kind);
      const d = demoLoad();
      return list.sort((a, b) => (a.sort || 100) - (b.sort || 100)).map(b => Object.assign({}, b, {
        course_count: (b.course_ids || []).filter(id => d.courses.some(c => c.id === id)).length
      }));
    }
    let q = sb.from("bundles").select("*");
    if (!DB.isAdmin()) q = q.eq("active", true);
    if (opts.grade) q = q.eq("grade", opts.grade);
    if (opts.stage) q = q.eq("stage", opts.stage);
    if (opts.kind) q = q.eq("kind", opts.kind);
    const { data, error } = await q.order("sort", { ascending: true });
    if (error) throw error;
    return (data || []).map(b => Object.assign({}, b, { course_count: (b.course_ids || []).length }));
  };

  DB.getBundle = async function (id) {
    if (!LIVE) {
      const d = demoLoad();
      const b = (d.bundles || []).find(x => x.id === id);
      if (!b) return null;
      return Object.assign({}, b, {
        courses: (b.course_ids || []).map(cid => d.courses.find(c => c.id === cid)).filter(Boolean)
      });
    }
    const { data, error } = await sb.from("bundles").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    let courses = [];
    if ((data.course_ids || []).length) {
      const { data: cs } = await sb.from("courses").select("id,title,stage,grade,price,old_price,description,cover_url")
        .in("id", data.course_ids);
      const map = {};
      (cs || []).forEach(c => { map[c.id] = c; });
      courses = data.course_ids.map(cid => map[cid]).filter(Boolean);
    }
    return Object.assign({}, data, { courses });
  };

  /* اشتراكي في الباقات */
  DB.myBundles = async function () {
    if (!profile) return [];
    if (!LIVE) {
      const d = demoLoad();
      return (d.bundle_access || [])
        .filter(a => a.student_id === profile.id)
        .map(a => Object.assign({}, a, { bundle: (d.bundles || []).find(b => b.id === a.bundle_id) }));
    }
    const { data, error } = await sb.from("bundle_access")
      .select("id,status,amount,activated_at,expires_at,bundle_id,sender_phone,bundles(*)")
      .eq("student_id", profile.id);
    if (error) throw error;
    return (data || []).map(a => Object.assign({}, a, { bundle: a.bundles }));
  };

  /* ---------- باقة الحصة: درس واحد بيتباع لوحده ---------- */
  DB.myLessonAccess = async function () {
    if (!profile) return [];
    if (!LIVE) {
      const d = demoLoad();
      return (d.lesson_access || []).filter(a => a.student_id === profile.id);
    }
    const { data, error } = await sb.from("lesson_access")
      .select("id,status,lesson_id,amount,activated_at,expires_at,lessons(id,title,course_id)")
      .eq("student_id", profile.id);
    if (error) throw error;
    return data || [];
  };

  DB.hasLessonAccess = async function (lessonId) {
    if (DB.isAdmin()) return true;
    if (!profile) return false;
    if (!LIVE) {
      const d = demoLoad();
      const l = (d.lessons || []).find(x => x.id === lessonId);
      if (!l) return false;
      const now = new Date();
      const act = a => a.student_id === profile.id && a.status === "active" &&
        (!a.expires_at || new Date(a.expires_at) > now);
      /* باقة الحصة */
      if ((d.lesson_access || []).some(a => act(a) && a.lesson_id === lessonId)) return true;
      /* مجاني / اشتراك كورس / باقة مفتوحة على المسار */
      return mediaVisible(l, profile.id);
    }
    const { data, error } = await sb.rpc("has_lesson_access", { p_lesson: lessonId });
    if (error) return false;
    return data === true;
  };

  /* الدروس اللي بتتباع لوحدها (باقة الحصة) */
  DB.lessonProducts = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return d.lessons.filter(l => l.sell_alone).map(l => Object.assign({}, l, {
        course: d.courses.find(c => c.id === l.course_id)
      }));
    }
    const { data, error } = await sb.from("lessons")
      .select("id,title,description,duration_minutes,price,course_id,cover_url,courses(id,title,grade,stage,cover_url)")
      .eq("sell_alone", true).order("sort", { ascending: true });
    if (error) throw error;
    return (data || []).map(l => Object.assign({}, l, { course: l.courses }));
  };

  DB.requestLesson = async function ({ lesson_id, sender_phone, receipt_path, note }) {
    if (!profile) throw new Error("سجّل دخول الأول");
    if (!LIVE) {
      const d = demoLoad();
      d.lesson_access = d.lesson_access || [];
      let a = d.lesson_access.find(x => x.student_id === profile.id && x.lesson_id === lesson_id);
      if (a && a.status === "active") throw new Error("الدرس مفعّل بالفعل");
      if (!a) {
        a = { id: "la" + Date.now(), student_id: profile.id, lesson_id, amount: 0, status: "pending",
              started_at: new Date().toISOString() };
        d.lesson_access.push(a);
      }
      a.status = "pending"; a.sender_phone = sender_phone || ""; a.note = note || "";
      if (receipt_path) a.receipt_path = receipt_path;
      demoSave(d); return a;
    }
    const payload = { student_id: profile.id, lesson_id, status: "pending",
                      sender_phone: sender_phone || null, note: note || null };
    if (receipt_path) payload.receipt_path = receipt_path;
    const { data, error } = await sb.from("lesson_access")
      .upsert(payload, { onConflict: "student_id,lesson_id" }).select().maybeSingle();
    if (error) throw error;
    return data;
  };

  DB.admin.lessonRequests = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.lesson_access || []).map(a => Object.assign({}, a, {
        student: d.profiles.find(p => p.id === a.student_id),
        lesson: d.lessons.find(l => l.id === a.lesson_id)
      }));
    }
    const { data, error } = await sb.from("lesson_access")
      .select("*, profiles(id,full_name,phone), lessons(id,title,price)")
      .order("started_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(a => Object.assign({}, a, { student: a.profiles, lesson: a.lessons }));
  };

  DB.admin.setLessonAccess = async function (id, status) {
    if (!LIVE) {
      const d = demoLoad();
      const a = (d.lesson_access || []).find(x => x.id === id);
      if (a) { a.status = status; if (status === "active") a.activated_at = new Date().toISOString(); }
      demoSave(d); return true;
    }
    const { data, error } = await sb.rpc("admin_set_lesson_access", { p_id: id, p_status: status });
    if (error) throw error;
    return data;
  };

  /* المسار: كل كورس وحالته */
  DB.bundlePath = async function (bundleId) {
    if (!profile) return { ok: false, error: "login" };
    if (!LIVE) {
      const d = demoLoad();
      const b = (d.bundles || []).find(x => x.id === bundleId);
      if (!b) return { ok: false, error: "not_found" };
      const acc = (d.bundle_access || []).find(a => a.student_id === profile.id && a.bundle_id === bundleId);
      const pr = (d.student_progress || []).filter(x => x.student_id === profile.id);
      return { ok: true, owned: !!(acc && acc.status === "active"), access: acc || null,
               bundle: b, rows: pathRows(b, profile.id, pr) };
    }
    const { data, error } = await sb.rpc("my_bundle_path", { p_bundle: bundleId });
    if (error) throw error;
    return data || { ok: false, error: "not_found" };
  };

  /* حالة كورس جوه باقة (لو مش في باقة → null) */

  /* ---------- الامتحان الشامل للباقة (ترم أو شهر) ----------
     وجود الامتحان وعنوانه وعدد أسئلته متاح لأي حد،
     والأسئلة نفسها بتوصل لصاحب الباقة المفعّلة أو الأدمن بس (RLS). */
  DB.bundleExamInfo = async function (bundleId) {
    if (!bundleId) return null;
    if (!LIVE) {
      const d = demoLoad();
      const e = (d.bundle_exams || []).find(x => x.bundle_id === bundleId && x.active !== false);
      return e ? { title: e.title, qcount: (e.questions || []).length, price: e.price || 0, sell_alone: !!e.sell_alone } : null;
    }
    if (!sb) return null;
    try {
      const { data, error } = await sb.rpc("bundle_exam_info", { p_bundle: bundleId });
      if (error) return null;
      const row = (data || [])[0];
      return row ? { title: row.title, qcount: Number(row.qcount) || 0, price: Number(row.price) || 0, sell_alone: !!row.sell_alone } : null;
    } catch (e) { return null; }
  };

  DB.bundleExam = async function (bundleId) {
    if (!bundleId) return null;
    if (!LIVE) {
      const d = demoLoad();
      const e = (d.bundle_exams || []).find(x => x.bundle_id === bundleId);
      return e ? Object.assign({}, e) : null;
    }
    if (!sb) return null;
    try {
      const { data, error } = await sb.from("bundle_exams")
        .select("bundle_id,title,questions,active").eq("bundle_id", bundleId).maybeSingle();
      if (error || !data) return null;
      return data;
    } catch (e) { return null; }
  };

  /* ---------- إدارة الامتحانات (أدمن) ---------- */
  DB.admin.exams = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.exams || []).slice().sort((a, b) => (a.sort || 100) - (b.sort || 100)).map(e => Object.assign({}, e, {
        qcount: (d.exam_questions || []).filter(q => q.exam_id === e.id).length
      }));
    }
    const { data, error } = await sb.from("exams").select("*").order("sort", { ascending: true });
    if (error) throw error;
    /* qcount لازم يتحسب هنا زي وضع الديمو — من غيره زرار النشر بيقفل على طول */
    const { data: qrows, error: qerr } = await sb.from("exam_questions").select("exam_id").range(0, 9999);
    if (qerr) throw qerr;
    const counts = {};
    (qrows || []).forEach(q => { counts[q.exam_id] = (counts[q.exam_id] || 0) + 1; });
    return (data || []).map(e => Object.assign({}, e, { qcount: counts[e.id] || 0 }));
  };

  DB.admin.saveExam = async function (e) {
    if (!LIVE) {
      const d = demoLoad();
      d.exams = d.exams || [];
      if (e.id) { const x = d.exams.find(v => v.id === e.id); if (x) Object.assign(x, e); }
      else { e.id = "x" + Date.now(); e.created_at = new Date().toISOString(); e.sort = d.exams.length + 1; d.exams.push(e); }
      const row = d.exams.find(v => v.id === e.id);
      if (row) row.total_mark = (d.exam_questions || []).filter(q => q.exam_id === row.id)
        .reduce((n, q) => n + (Number(q.mark) || 0), 0);
      demoSave(d); return row || e;
    }
    const payload = {
      title: e.title, description: e.description || null, stage: e.stage || null, grade: e.grade || null,
      cover_url: e.cover_url || null,
      bundle_id: e.bundle_id || null, duration_minutes: Number(e.duration_minutes) || 30,
      kind: e.kind === "final" ? "final" : "lesson",
      close_after_days: (e.kind === "final" && Number(e.close_after_days) > 0) ? Math.round(Number(e.close_after_days)) : null,
      pass_mark: Number(e.pass_mark) || 0,
      scope_flags: Array.isArray(e.scope_flags) ? e.scope_flags.filter(x => EXAM_SCOPE_KEYS.indexOf(x) > -1) : [],
      status: e.status || "draft", price: Number(e.price) || 0, sell_alone: !!e.sell_alone,
      sort: Number(e.sort) || 100, updated_at: new Date().toISOString()
    };
    if (e.id) {
      const { data, error } = await sb.from("exams").update(payload).eq("id", e.id).select().maybeSingle();
      if (error) throw error; return data;
    }
    const { data, error } = await sb.from("exams").insert(payload).select().maybeSingle();
    if (error) throw error; return data;
  };

  DB.admin.examQuestions = async function (examId) {
    if (!LIVE) {
      const d = demoLoad();
      return (d.exam_questions || []).filter(q => q.exam_id === examId)
        .sort((a, b) => (a.sort || 100) - (b.sort || 100))
        .map(q => Object.assign({}, q, { answer: (d.exam_keys || []).find(k => k.question_id === q.id)?.answer ?? null }));
    }
    const { data, error } = await sb.from("exam_questions").select("*, exam_keys(answer)").eq("exam_id", examId).order("sort", { ascending: true });
    if (error) throw error;
    return (data || []).map(q => Object.assign({}, q, { answer: q.exam_keys && q.exam_keys[0] ? q.exam_keys[0].answer : null }));
  };

  DB.admin.saveQuestion = async function (q) {
    if (!LIVE) {
      const d = demoLoad();
      d.exam_questions = d.exam_questions || []; d.exam_keys = d.exam_keys || [];
      let row;
      if (q.id) { row = d.exam_questions.find(x => x.id === q.id); Object.assign(row, { kind: q.kind, body: q.body, options: q.options || [], mark: q.mark, sort: q.sort }); }
      else {
        row = { id: "q" + Date.now(), exam_id: q.exam_id, kind: q.kind, body: q.body, options: q.options || [], mark: q.mark, sort: q.sort };
        d.exam_questions.push(row);
      }
      const k = d.exam_keys.find(x => x.question_id === row.id);
      if (k) k.answer = q.answer ?? null;
      else d.exam_keys.push({ question_id: row.id, exam_id: row.exam_id, answer: q.answer ?? null });
      const ex = (d.exams || []).find(x => x.id === row.exam_id);
      if (ex) ex.total_mark = d.exam_questions.filter(x => x.exam_id === row.exam_id)
        .reduce((n, x) => n + (Number(x.mark) || 0), 0);
      demoSave(d); return row;
    }
    const payload = { exam_id: q.exam_id, kind: q.kind, body: q.body, options: q.options || [], mark: Number(q.mark) || 1, sort: Number(q.sort) || 100 };
    let row;
    if (q.id) {
      const { data, error } = await sb.from("exam_questions").update(payload).eq("id", q.id).select().maybeSingle();
      if (error) throw error; row = data;
    } else {
      const { data, error } = await sb.from("exam_questions").insert(payload).select().maybeSingle();
      if (error) throw error; row = data;
    }
    const { error: kerr } = await sb.from("exam_keys").upsert({ question_id: row.id, exam_id: q.exam_id, answer: q.answer ?? null }, { onConflict: "question_id" });
    if (kerr) throw kerr;
    return row;
  };

  DB.admin.deleteQuestion = async function (id) {
    if (!LIVE) {
      const d = demoLoad();
      const gone = (d.exam_questions || []).find(q => q.id === id);
      d.exam_questions = (d.exam_questions || []).filter(q => q.id !== id);
      d.exam_keys = (d.exam_keys || []).filter(k => k.question_id !== id);
      const ex = gone && (d.exams || []).find(x => x.id === gone.exam_id);
      if (ex) ex.total_mark = d.exam_questions.filter(x => x.exam_id === ex.id)
        .reduce((n, x) => n + (Number(x.mark) || 0), 0);
      demoSave(d); return;
    }
    const { error } = await sb.from("exam_questions").delete().eq("id", id);
    if (error) throw error;
  };

  DB.admin.deleteExam = async function (id) {
    if (!LIVE) { const d = demoLoad(); d.exams = (d.exams || []).filter(e => e.id !== id); d.exam_questions = (d.exam_questions || []).filter(q => q.exam_id !== id); demoSave(d); return; }
    const { error } = await sb.from("exams").delete().eq("id", id);
    if (error) throw error;
  };

  DB.admin.setExamStatus = async function (id, status) {
    if (!LIVE) {
      const d = demoLoad();
      const e = (d.exams || []).find(x => x.id === id);
      if (!e) throw new Error("الامتحان مش موجود");
      const qs = (d.exam_questions || []).filter(q => q.exam_id === id);
      const total = qs.reduce((n, q) => n + (Number(q.mark) || 0), 0);
      if (status === "published") {
        if (!qs.length) throw new Error("ضيف أسئلة الأول قبل النشر");
        if (total <= 0) throw new Error("مجموع درجات الأسئلة لازم يكون أكبر من صفر");
        if (!(Number(e.pass_mark) > 0)) throw new Error("حدد درجة النجاح قبل النشر");
        if (Number(e.pass_mark) > total) throw new Error("درجة النجاح أكبر من الدرجة الكلية (" + total + ")");
        if (!(e.scope_flags || []).length) throw new Error("حدد الامتحان ده ينزل فين (منفرد / شهري / ترم) قبل النشر");
      }
      e.status = status; e.total_mark = total;
      if (status === "published" && !e.published_at) e.published_at = new Date().toISOString();
      demoSave(d); return true;
    }
    const { error } = await sb.rpc("exam_set_status", { p_exam: id, p_status: status });
    if (error) throw error; return true;
  };

  /* طلبات الامتحانات المنفردة (أدمن) */
  DB.admin.examEntitlementRequests = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.exam_entitlements || []).map(e => Object.assign({}, e, {
        student: (d.profiles || []).find(p => p.id === e.student_id) || null,
        exam: (d.exams || []).find(x => x.id === e.exam_id) || null
      })).sort((a, b) => String(b.started_at || "").localeCompare(String(a.started_at || "")));
    }
    const { data, error } = await sb.from("exam_entitlements")
      .select("*, profiles(id,full_name,phone,email), exams(id,title,stage,price)")
      .order("started_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(a => Object.assign({}, a, { student: a.profiles, exam: a.exams }));
  };

  DB.admin.setExamEntitlement = async function (studentId, examId, status) {
    if (!LIVE) {
      const d = demoLoad();
      const row = (d.exam_entitlements || []).find(e => e.student_id === studentId && e.exam_id === examId);
      if (row) { row.status = status; if (status === "active") row.activated_at = new Date().toISOString(); }
      demoSave(d); return true;
    }
    const { error } = await sb.from("exam_entitlements")
      .update({ status, activated_at: status === "active" ? new Date().toISOString() : null })
      .eq("student_id", studentId).eq("exam_id", examId);
    if (error) throw error; return true;
  };

  /* محاولات الطلاب لامتحان (أدمن) */
  DB.admin.examAttempts = async function (examId) {
    if (!LIVE) {
      const d = demoLoad();
      const qs = (d.exam_questions || []).filter(q => q.exam_id === examId);
      return (d.exam_attempts || []).filter(a => a.exam_id === examId && a.status !== "in_progress").map(a => {
        const p = (d.profiles || []).find(x => x.id === a.student_id) || {};
        return Object.assign({}, a, {
          student: p.full_name || p.email, email: p.email, phone: p.phone,
          essays: qs.filter(q => q.kind === "essay").map(q => ({
            id: q.id, body: q.body, mark: q.mark,
            given: (a.answers || {})[q.id] === undefined ? null : a.answers[q.id]
          }))
        });
      }).sort((x, y) => String(y.submitted_at || "").localeCompare(String(x.submitted_at || "")));
    }
    const { data, error } = await sb.rpc("exam_attempts_admin", { p_exam: examId });
    if (error) throw error;
    return data || [];
  };

  /* تصحيح المقالي: marks = { question_id: mark } */
  DB.admin.gradeAttempt = async function (attemptId, marks) {
    if (!LIVE) {
      const d = demoLoad();
      const a = (d.exam_attempts || []).find(x => x.id === attemptId);
      if (!a) throw new Error("المحاولة مش موجودة");
      if (a.status === "in_progress") throw new Error("الطالب لسه ما سلّمتش");
      const qs = (d.exam_questions || []).filter(q => q.exam_id === a.exam_id && q.kind === "essay");
      Object.keys(marks || {}).forEach(qid => {
        const q = qs.find(x => x.id === qid);
        if (!q) return;
        if (Number(marks[qid]) > Number(q.mark)) throw new Error("الدرجة أكبر من درجة السؤال: " + q.body);
      });
      a.essay_marks = Object.assign({}, a.essay_marks || {}, marks || {});
      let sum = 0, have = 0;
      qs.forEach(q => {
        const v = (a.essay_marks || {})[q.id];
        if (v !== undefined && v !== null && v !== "") { sum += Number(v) || 0; have++; }
      });
      a.essay_mark = sum;
      if (have >= qs.length) {
        a.final_mark = Number(a.auto_mark || 0) + sum;
        a.status = "graded"; a.graded_at = new Date().toISOString();
      }
      demoSave(d);
      return { status: a.status, essay_mark: a.essay_mark, final_mark: a.final_mark,
               auto_mark: a.auto_mark, graded: a.status === "graded",
               remaining: Math.max(qs.length - have, 0) };
    }
    const { data, error } = await sb.rpc("exam_grade", { p_attempt: attemptId, p_marks: marks || {} });
    if (error) throw error;
    return data;
  };

  DB.admin.saveBundleExam = async function (e) {
    const payload = {
      bundle_id: e.bundle_id,
      title: (e.title || "").trim() || "الامتحان الشامل",
      questions: e.questions || [],
      active: e.active !== false,
      price: Number(e.price) || 0,
      sell_alone: !!e.sell_alone,
      updated_at: new Date().toISOString()
    };
    if (!LIVE) {
      const d = demoLoad();
      d.bundle_exams = d.bundle_exams || [];
      const i = d.bundle_exams.findIndex(x => x.bundle_id === e.bundle_id);
      if (i > -1) d.bundle_exams[i] = Object.assign({}, d.bundle_exams[i], payload);
      else d.bundle_exams.push(payload);
      demoSave(d); return true;
    }
    const { error } = await sb.from("bundle_exams").upsert(payload, { onConflict: "bundle_id" });
    if (error) throw error; return true;
  };

  /* ---------- الامتحان الشامل كمنتج لوحده ---------- */
  DB.examProducts = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.bundle_exams || []).filter(e => e.active !== false && e.sell_alone).map(e => {
        const b = (d.bundles || []).find(x => x.id === e.bundle_id) || {};
        return { bundle_id: e.bundle_id, title: e.title, price: e.price || 0,
                 qcount: (e.questions || []).length, bundle_title: b.title, grade: b.grade, stage: b.stage };
      });
    }
    if (!sb) return [];
    try {
      const { data, error } = await sb.rpc("exam_products");
      if (error) return [];
      return data || [];
    } catch (e) { return []; }
  };

  /* =====================================================================
     الامتحانات (الكيان الجديد) — امتحان مستقل بأسئلته ومحاولة واحدة للطالب
     ===================================================================== */
  DB.exams = async function (opts) {
    opts = opts || {};
    if (!LIVE) {
      const d = demoLoad();
      let list = (d.exams || []);
      if (!opts.all && !DB.isAdmin()) list = list.filter(e => e.status === "published");
      if (opts.stage) list = list.filter(e => (e.stage || "") === opts.stage);
      return list.sort((a, b) => (a.sort || 100) - (b.sort || 100)).map(e => Object.assign({}, e, {
        qcount: (d.exam_questions || []).filter(q => q.exam_id === e.id).length,
        total_mark: (d.exam_questions || []).filter(q => q.exam_id === e.id).reduce((n, q) => n + (Number(q.mark) || 0), 0)
      }));
    }
    let q = sb.from("exams").select("*");
    if (opts.stage) q = q.eq("stage", opts.stage);
    if (!opts.all) q = q.eq("status", "published");
    const { data, error } = await q.order("sort", { ascending: true });
    if (error) throw error;
    return data || [];
  };

  /* الامتحانات اللي الطالب بيشوفها حسب نطاقها (منفرد / شهري / ترم) + المرحلة */
  const EXAM_SCOPE_KEYS = ["single", "month", "term"];

  function demoOwnsScope(d, exam) {
    const me = DB.me();
    if (!me) return false;
    const flags = exam.scope_flags || [];
    const now = Date.now();
    const active = a => a && a.status === "active" && (!a.expires_at || new Date(a.expires_at).getTime() > now);
    if (flags.indexOf("single") > -1) {
      if ((d.exam_entitlements || []).some(e => e.student_id === me.id && e.exam_id === exam.id && active(e))) return true;
    }
    const kinds = [];
    if (flags.indexOf("month") > -1) kinds.push("month");
    if (flags.indexOf("term") > -1) kinds.push("term");
    if (!kinds.length) return false;
    return (d.bundle_access || []).some(ba => {
      if (ba.student_id !== me.id || !active(ba)) return false;
      const b = (d.bundles || []).find(x => x.id === ba.bundle_id);
      if (!b || kinds.indexOf(b.kind) < 0) return false;
      if (exam.stage && b.stage && b.stage !== exam.stage) return false;
      return true;
    });
  }

  DB.examsVisible = async function (stage) {
    if (!LIVE) {
      const d = demoLoad();
      const isAdmin = DB.isAdmin();
      const me = DB.me();
      return (d.exams || []).filter(e => {
        if (stage && (e.stage || "") !== stage) return false;
        if (isAdmin) return true;
        if (e.status !== "published") return false;
        if (e.stage && me && me.stage && me.stage !== e.stage) return false;
        /* المنفرد بيظهر لكل طلبة المرحلة عشان يشتروه، والباقي بيفتح بالملكية */
        if ((e.scope_flags || []).indexOf("single") > -1) return true;
        return demoOwnsScope(d, e);
      }).sort((a, b) => (a.sort || 100) - (b.sort || 100)).map(e => Object.assign({}, e, {
        can_open: isAdmin || demoOwnsScope(d, e),
        qcount: (d.exam_questions || []).filter(q => q.exam_id === e.id).length,
        total_mark: (d.exam_questions || []).filter(q => q.exam_id === e.id).reduce((n, q) => n + (Number(q.mark) || 0), 0)
      }));
    }
    const { data, error } = await sb.rpc("exams_visible", { p_stage: stage || null });
    if (error) throw error;
    return data || [];
  };

  /* ================= دعم الطلاب / المحتوى العلمي ================= */
  const SCI_KINDS = { lesson: "درس", homework: "واجب", exam: "امتحان" };
  function demoScience() {
    const d = demoLoad();
    d.sci_questions = d.sci_questions || [];
    d.sci_messages = d.sci_messages || [];
    d.sci_faq = d.sci_faq || [];
    return d;
  }

  DB.science = {
    kinds: SCI_KINDS,

    /* هل الطالب مشترك في أي كورس؟ (بيحدد لو الصفحة مفتوحة ولا مقفولة) */
    async canAsk() {
      if (DB.isAdmin()) return true;
      const me = DB.me();
      if (!me) return false;
      try {
        const list = await DB.myCourses();
        return Array.isArray(list) && list.length > 0;
      } catch (e) { return false; }
    },

    async myQuestions() {
      const me = DB.me();
      if (!me) return [];
      if (!LIVE) {
        const d = demoScience();
        return d.sci_questions.filter(q => q.student_id === me.id)
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }
      const { data, error } = await sb.from("science_questions")
        .select("id,course_id,course_title,item_kind,item_title,body,status,created_at,answered_at")
        .eq("student_id", me.id).order("created_at", { ascending: false });
      if (error) return [];
      return data || [];
    },

    async ask(q) {
      const me = DB.me();
      if (!me) throw new Error("سجّل دخول الأول");
      const row = {
        student_id: me.id, student_name: me.full_name || me.email,
        course_id: q.course_id || null, course_title: q.course_title || null,
        item_kind: q.item_kind || "lesson", item_title: q.item_title || null,
        body: String(q.body || "").trim(),
        image_url: q.image_url || null, voice_url: q.voice_url || null,
        status: "waiting", created_at: new Date().toISOString()
      };
      if (!row.body && !row.image_url && !row.voice_url) throw new Error("اكتب سؤالك الأول");
      if (!LIVE) {
        const d = demoScience();
        row.id = "sq" + Date.now();
        d.sci_questions.push(row);
        d.sci_messages.push({ id: "sm" + Date.now(), question_id: row.id, author_role: "student",
          author_name: row.student_name, body: row.body, image_url: row.image_url, voice_url: row.voice_url,
          created_at: row.created_at });
        demoSave(d);
        return row;
      }
      const { data, error } = await sb.from("science_questions").insert(row).select().maybeSingle();
      if (error) throw error;
      await sb.from("science_messages").insert({
        question_id: data.id, author_id: me.id, author_role: "student",
        author_name: row.student_name, body: row.body,
        image_url: row.image_url, voice_url: row.voice_url
      });
      return data;
    },

    async thread(id) {
      if (!LIVE) {
        const d = demoScience();
        const q = d.sci_questions.find(x => x.id === id);
        if (!q) return null;
        return Object.assign({}, q, {
          messages: d.sci_messages.filter(m => m.question_id === id)
            .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
        });
      }
      const { data: q, error } = await sb.from("science_questions").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      if (!q) return null;
      const { data: msgs } = await sb.from("science_messages").select("*")
        .eq("question_id", id).order("created_at", { ascending: true });
      return Object.assign({}, q, { messages: msgs || [] });
    },

    async reply(questionId, msg) {
      const me = DB.me();
      if (!me) throw new Error("سجّل دخول الأول");
      const isTeam = DB.isAdmin();
      const row = {
        question_id: questionId, author_id: me.id,
        author_role: isTeam ? (msg.asTeacher ? "teacher" : "team") : "student",
        author_name: me.full_name || me.email,
        body: String(msg.body || "").trim(),
        image_url: msg.image_url || null, voice_url: msg.voice_url || null,
        created_at: new Date().toISOString()
      };
      if (!row.body && !row.image_url && !row.voice_url) throw new Error("اكتب الرد الأول");
      if (!LIVE) {
        const d = demoScience();
        row.id = "sm" + Date.now();
        d.sci_messages.push(row);
        const q = d.sci_questions.find(x => x.id === questionId);
        if (q && isTeam) { q.status = "answered"; q.answered_at = row.created_at; }
        demoSave(d);
        return row;
      }
      const { data, error } = await sb.from("science_messages").insert(row).select().maybeSingle();
      if (error) throw error;
      if (isTeam) {
        await sb.from("science_questions").update({ status: "answered", answered_at: row.created_at })
          .eq("id", questionId).eq("status", "waiting");
      }
      return data;
    },

    /* تحويل السؤال لدعم المنصة (سؤال مش علمي) */
    async forwardToSupport(questionId) {
      if (!LIVE) {
        const d = demoScience();
        const q = d.sci_questions.find(x => x.id === questionId);
        if (q) { q.forwarded = true; q.status = "answered"; demoSave(d); }
        return true;
      }
      const { error } = await sb.from("science_questions")
        .update({ forwarded: true, status: "answered", answered_at: new Date().toISOString() })
        .eq("id", questionId);
      if (error) throw error;
      return true;
    },

    async faq() {
      if (!LIVE) {
        const d = demoScience();
        return d.sci_faq.filter(f => f.published !== false).sort((a, b) => (a.sort || 100) - (b.sort || 100));
      }
      const { data, error } = await sb.from("science_faq")
        .select("id,question_text,answer_text,sort").eq("published", true).order("sort", { ascending: true });
      if (error) return [];
      return data || [];
    }
  };

  DB.admin.science = {
    /* صندوق الوارد: الأقدم الأول — والمتأخر عن ٦٠ دقيقة بيتحط فوق */
    async inbox() {
      if (!LIVE) {
        const d = demoScience();
        return d.sci_questions.slice().sort((a, b) => {
          const fa = a.status === "waiting", fb = b.status === "waiting";
          if (fa !== fb) return fa ? -1 : 1;
          return new Date(a.created_at) - new Date(b.created_at);
        });
      }
      const { data, error } = await sb.from("science_questions").select("*")
        .order("created_at", { ascending: true });
      if (error) return [];
      return (data || []).sort((a, b) => {
        const fa = a.status === "waiting", fb = b.status === "waiting";
        if (fa !== fb) return fa ? -1 : 1;
        return new Date(a.created_at) - new Date(b.created_at);
      });
    },

    async faqList() {
      if (!LIVE) { const d = demoScience(); return d.sci_faq.slice(); }
      const { data, error } = await sb.from("science_faq").select("*").order("sort", { ascending: true });
      if (error) return [];
      return data || [];
    },

    async publishFaq(questionId, questionText, answerText) {
      if (!LIVE) {
        const d = demoScience();
        d.sci_faq.push({ id: "sf" + Date.now(), question_id: questionId, question_text: questionText,
          answer_text: answerText, published: true, sort: (d.sci_faq.length + 1) * 10,
          created_at: new Date().toISOString() });
        demoSave(d); return true;
      }
      const { error } = await sb.from("science_faq").insert({
        question_id: questionId, question_text: questionText, answer_text: answerText,
        published: true, sort: 100
      });
      if (error) throw error;
      return true;
    },

    async unpublishFaq(id) {
      if (!LIVE) {
        const d = demoScience();
        d.sci_faq = d.sci_faq.filter(f => f.id !== id);
        demoSave(d); return true;
      }
      const { error } = await sb.from("science_faq").delete().eq("id", id);
      if (error) throw error;
      return true;
    }
  };

  /* ================= الصفحات اللي الأدمن بيضيفها ================= */
  DB.pages = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.pages || []).filter(p => p.is_published !== false)
        .sort((a, b) => (a.sort || 100) - (b.sort || 100));
    }
    try {
      const { data, error } = await sb.from("site_pages")
        .select("id,slug,title,subtitle,body_html,in_nav,sort,is_published")
        .eq("is_published", true).order("sort", { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (e) { return []; }   // الجدول لسه ما اتعملش؟ الموقع بيفضل شغال عادي
  };

  DB.page = async function (slug) {
    const s2 = String(slug || "").trim();
    if (!s2) return null;
    if (!LIVE) {
      const d = demoLoad();
      return (d.pages || []).find(p => p.slug === s2) || null;
    }
    try {
      const { data, error } = await sb.from("site_pages")
        .select("id,slug,title,subtitle,body_html,in_nav,sort,is_published")
        .eq("slug", s2).maybeSingle();
      if (error) throw error;
      return data || null;
    } catch (e) { return null; }
  };

  DB.admin.pages = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.pages || []).slice().sort((a, b) => (a.sort || 100) - (b.sort || 100));
    }
    try {
      const { data, error } = await sb.from("site_pages")
        .select("id,slug,title,subtitle,body_html,in_nav,sort,is_published")
        .order("sort", { ascending: true });
      if (error) throw error;
      return data || [];
    } catch (e) { return []; }
  };

  DB.admin.savePage = async function (pg) {
    const row = {
      slug: String(pg.slug || "").trim().toLowerCase().replace(/\s+/g, "-"),
      title: String(pg.title || "").trim(),
      subtitle: pg.subtitle || null,
      body_html: pg.body_html || "",
      in_nav: !!pg.in_nav,
      sort: Number(pg.sort) || 100,
      is_published: pg.is_published !== false,
      updated_at: new Date().toISOString()
    };
    if (!row.slug) throw new Error("اكتب رابط الصفحة (slug)");
    if (!row.title) throw new Error("اكتب عنوان الصفحة");
    if (!LIVE) {
      const d = demoLoad();
      d.pages = d.pages || [];
      if (pg.id) { const x = d.pages.find(v => v.id === pg.id); if (x) Object.assign(x, row); }
      else { row.id = "pg" + Date.now(); d.pages.push(row); }
      demoSave(d);
      return d.pages.find(v => v.id === (pg.id || row.id));
    }
    if (pg.id) {
      const { data, error } = await sb.from("site_pages").update(row).eq("id", pg.id).select().maybeSingle();
      if (error) throw error; return data;
    }
    const { data, error } = await sb.from("site_pages").insert(row).select().maybeSingle();
    if (error) throw error; return data;
  };

  DB.admin.deletePage = async function (id) {
    if (!id) return false;
    if (!LIVE) {
      const d = demoLoad();
      d.pages = (d.pages || []).filter(p => p.id !== id);
      demoSave(d); return true;
    }
    const { error } = await sb.from("site_pages").delete().eq("id", id);
    if (error) throw error; return true;
  };

  /* ترتيب الصفحات: بيمرر مصفوفة IDs بالترتيب الجديد */
  DB.admin.reorderPages = async function (ids) {
    if (!Array.isArray(ids) || !ids.length) return true;
    if (!LIVE) {
      const d = demoLoad();
      (d.pages || []).forEach(p => {
        const i = ids.indexOf(p.id);
        if (i > -1) p.sort = (i + 1) * 10;
      });
      demoSave(d); return true;
    }
    for (let i = 0; i < ids.length; i++) {
      const { error } = await sb.from("site_pages").update({ sort: (i + 1) * 10 }).eq("id", ids[i]);
      if (error) throw error;
    }
    return true;
  };

  DB.examInfo = async function (id) {
    if (!LIVE) {
      const d = demoLoad();
      const e = (d.exams || []).find(x => x.id === id);
      if (!e) return null;
      const qs = (d.exam_questions || []).filter(q => q.exam_id === id);
      const sum = qs.reduce((n, q) => n + (Number(q.mark) || 0), 0);
      return Object.assign({}, e, { qcount: qs.length, marks_sum: sum, total_mark: sum,
        essay_count: qs.filter(q => q.kind === "essay").length,
        can_open: DB.isAdmin() || demoOwnsScope(d, e) });
    }
    const { data, error } = await sb.rpc("exam_info", { p_exam: id });
    if (error) throw error;
    return data;
  };

  DB.examStart = async function (id) {
    if (!LIVE) {
      const me = DB.me();
      if (!me) throw new Error("سجّل دخول الأول");
      const d = demoLoad();
      const e = (d.exams || []).find(x => x.id === id);
      if (!e) throw new Error("الامتحان مش موجود");
      if (e.status !== "published" && !DB.isAdmin()) throw new Error("الامتحان مش مفتوح دلوقتي");
      if (!DB.isAdmin() && !demoOwnsScope(d, e)) throw new Error("الامتحان ده مش متاح على حسابك");
      d.exam_attempts = d.exam_attempts || [];
      let a = d.exam_attempts.find(x => x.exam_id === id && x.student_id === me.id);
      if (a && a.status !== "in_progress") throw new Error("سلّمت الامتحان قبل كده");
      if (!a) {
        a = { id: "xa" + Date.now(), exam_id: id, student_id: me.id, started_at: new Date().toISOString(),
              expires_at: new Date(Date.now() + (Number(e.duration_minutes) || 30) * 60000).toISOString(),
              submitted_at: null, answers: {}, auto_mark: null, status: "in_progress" };
        d.exam_attempts.push(a); demoSave(d);
      }
      const questions = (d.exam_questions || []).filter(q => q.exam_id === id)
        .sort((x, y) => (x.sort || 100) - (y.sort || 100))
        .map(q => ({ id: q.id, kind: q.kind, body: q.body, options: q.options || [], mark: q.mark, sort: q.sort }));
      return { attempt: a, questions };
    }
    const { data, error } = await sb.rpc("exam_start", { p_exam: id });
    if (error) throw error;
    return data;
  };

  DB.myAttempt = async function (examId) {
    if (!LIVE) {
      const me = DB.me(); if (!me) return null;
      const d = demoLoad();
      return (d.exam_attempts || []).find(x => x.exam_id === examId && x.student_id === me.id) || null;
    }
    const me = DB.me(); if (!me) return null;
    const { data, error } = await sb.from("exam_attempts").select("*").eq("exam_id", examId).eq("student_id", me.id).maybeSingle();
    if (error) throw error;
    return data;
  };

  DB.examSubmit = async function (attemptId, answers) {
    if (!LIVE) {
      const d = demoLoad();
      const a = (d.exam_attempts || []).find(x => x.id === attemptId);
      if (!a) throw new Error("المحاولة مش موجودة");
      if (a.status === "submitted") throw new Error("سلّمت الامتحان قبل كده");
      const e = (d.exams || []).find(x => x.id === a.exam_id) || {};
      const qs = (d.exam_questions || []).filter(q => q.exam_id === a.exam_id);
      let mark = 0, pending = false;
      const rows = qs.map(q => {
        const key = (d.exam_keys || []).find(k => k.question_id === q.id);
        const given = answers[q.id] === undefined ? null : answers[q.id];
        const correct = q.kind === "essay" ? null : (key ? key.answer : null);
        const ok = q.kind === "essay" ? null : (correct !== null && String(given) === String(correct));
        if (q.kind === "essay") pending = true;
        if (ok) mark += Number(q.mark) || 0;
        return { id: q.id, kind: q.kind, body: q.body, options: q.options || [], mark: q.mark, given, correct, ok };
      });
      const total = qs.reduce((n, q) => n + (Number(q.mark) || 0), 0);
      a.answers = answers; a.submitted_at = new Date().toISOString(); a.auto_mark = mark;
      a.essay_marks = {}; a.essay_mark = 0; a.final_mark = null;
      if (pending) {
        a.status = "submitted"; demoSave(d);
        return { status: "submitted", pending: true, qcount: qs.length, total_mark: total,
                 submitted_at: a.submitted_at };
      }
      a.status = "graded"; a.final_mark = mark; a.graded_at = new Date().toISOString();
      demoSave(d);
      return { status: "graded", pending: false, mark, total_mark: total, pass_mark: Number(e.pass_mark) || 0,
               passed: mark >= (Number(e.pass_mark) || 0),
               correct: rows.filter(r => r.ok === true).length,
               wrong: rows.filter(r => r.kind !== "essay" && r.ok === false).length,
               qcount: qs.length, submitted_at: a.submitted_at, questions: rows };
    }
    const { data, error } = await sb.rpc("exam_submit", { p_attempt: attemptId, p_answers: answers });
    if (error) throw error;
    return data;
  };

  DB.examReview = async function (examId) {
    if (!LIVE) {
      const me = DB.me(); if (!me) return null;
      const d = demoLoad();
      const a = (d.exam_attempts || []).find(x => x.exam_id === examId && x.student_id === me.id);
      if (!a) return null;
      if (a.status === "in_progress") return { status: "in_progress" };
      if (a.status === "submitted") return { status: "submitted", submitted_at: a.submitted_at };
      const e = (d.exams || []).find(x => x.id === examId) || {};
      const qs = (d.exam_questions || []).filter(q => q.exam_id === examId).sort((x, y) => (x.sort || 100) - (y.sort || 100));
      let mark = 0, pending = false;
      const rows = qs.map(q => {
        const key = (d.exam_keys || []).find(k => k.question_id === q.id);
        const given = (a.answers || {})[q.id] === undefined ? null : a.answers[q.id];
        const correct = q.kind === "essay" ? null : (key ? key.answer : null);
        const ok = q.kind === "essay" ? null : (correct !== null && String(given) === String(correct));
        if (q.kind === "essay") pending = true;
        if (ok) mark += Number(q.mark) || 0;
        return { id: q.id, kind: q.kind, body: q.body, options: q.options || [], mark: q.mark, given, correct, ok };
      });
      const total = qs.reduce((n, q) => n + (Number(q.mark) || 0), 0);
      const finalMark = Number(a.final_mark != null ? a.final_mark : 0);
      const em = a.essay_marks || {};
      rows.forEach(r => { if (r.kind === "essay") r.essay_mark = em[r.id] != null ? Number(em[r.id]) : null; });
      return { status: "graded", mark: finalMark, total_mark: total, pass_mark: Number(e.pass_mark) || 0,
               passed: finalMark >= (Number(e.pass_mark) || 0),
               correct: rows.filter(r => r.ok === true).length,
               wrong: rows.filter(r => r.kind !== "essay" && r.ok === false).length,
               qcount: qs.length, submitted_at: a.submitted_at, graded_at: a.graded_at, questions: rows };
    }
    const { data, error } = await sb.rpc("exam_review", { p_exam: examId });
    if (error) throw error;
    return data;
  };

  /* ---------- ملكية الامتحان المنفرد ---------- */
  DB.examEntitlement = async function (examId) {
    const me = DB.me(); if (!me) return null;
    if (!LIVE) {
      const d = demoLoad();
      return (d.exam_entitlements || []).find(e => e.exam_id === examId && e.student_id === me.id) || null;
    }
    const { data, error } = await sb.from("exam_entitlements")
      .select("*").eq("exam_id", examId).eq("student_id", me.id).maybeSingle();
    if (error) return null;
    return data;
  };

  DB.requestExamEntitlement = async function ({ exam_id, sender_phone, receipt_path }) {
    const me = DB.me();
    if (!me) throw new Error("سجّل دخول الأول");
    if (!LIVE) {
      const d = demoLoad();
      d.exam_entitlements = d.exam_entitlements || [];
      let row = d.exam_entitlements.find(e => e.exam_id === exam_id && e.student_id === me.id);
      if (row && row.status === "active") throw new Error("الامتحان مفتوح عندك بالفعل");
      if (!row) {
        row = { student_id: me.id, exam_id, status: "pending", started_at: new Date().toISOString(),
                activated_at: null, expires_at: null, sender_phone: "", receipt_path: null };
        d.exam_entitlements.push(row);
      }
      row.status = "pending";
      row.sender_phone = sender_phone || "";
      if (receipt_path) row.receipt_path = receipt_path;
      demoSave(d); return row;
    }
    const payload = { student_id: me.id, exam_id, status: "pending", sender_phone: sender_phone || null };
    if (receipt_path) payload.receipt_path = receipt_path;
    const { data, error } = await sb.from("exam_entitlements")
      .upsert(payload, { onConflict: "student_id,exam_id" }).select().maybeSingle();
    if (error) throw error;
    return data;
  };

  DB.myExamAccess = async function () {
    if (!profile) return [];
    if (!LIVE) {
      const d = demoLoad();
      return (d.exam_access || []).filter(a => a.student_id === profile.id);
    }
    const { data, error } = await sb.from("exam_access")
      .select("*").eq("student_id", profile.id);
    if (error) return [];
    return data || [];
  };

  DB.hasExamAccess = async function (bundleId) {
    if (DB.isAdmin()) return true;
    if (!profile) return false;
    if (!LIVE) {
      const d = demoLoad();
      const own = (d.exam_access || []).some(a => a.student_id === profile.id && a.bundle_id === bundleId &&
        a.status === "active" && (!a.expires_at || new Date(a.expires_at) > new Date()));
      if (own) return true;
      return (d.bundle_access || []).some(a => a.student_id === profile.id && a.bundle_id === bundleId &&
        a.status === "active" && (!a.expires_at || new Date(a.expires_at) > new Date()));
    }
    try {
      const { data, error } = await sb.rpc("has_exam_access", { p_bundle: bundleId });
      if (error) return false;
      return data === true;
    } catch (e) { return false; }
  };

  DB.requestExam = async function ({ bundle_id, sender_phone, receipt_path, note }) {
    if (!profile) throw new Error("سجّل دخول الأول");
    if (!LIVE) {
      const d = demoLoad();
      d.exam_access = d.exam_access || [];
      let a = d.exam_access.find(x => x.student_id === profile.id && x.bundle_id === bundle_id);
      if (a && a.status === "active") throw new Error("الامتحان مفعّل بالفعل");
      if (!a) {
        a = { id: "ea" + Date.now(), student_id: profile.id, bundle_id, amount: 0, status: "pending",
              started_at: new Date().toISOString() };
        d.exam_access.push(a);
      }
      a.status = "pending"; a.sender_phone = sender_phone || ""; a.note = note || "";
      if (receipt_path) a.receipt_path = receipt_path;
      demoSave(d); return a;
    }
    const payload = { student_id: profile.id, bundle_id, status: "pending",
                      sender_phone: sender_phone || null, note: note || null };
    if (receipt_path) payload.receipt_path = receipt_path;
    const { data, error } = await sb.from("exam_access")
      .upsert(payload, { onConflict: "student_id,bundle_id" }).select().maybeSingle();
    if (error) throw error;
    return data;
  };

  DB.admin.examRequests = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.exam_access || []).map(a => Object.assign({}, a, {
        student: (d.profiles || []).find(p => p.id === a.student_id),
        bundle: (d.bundles || []).find(b => b.id === a.bundle_id),
        exam: (d.bundle_exams || []).find(e => e.bundle_id === a.bundle_id)
      }));
    }
    const { data, error } = await sb.from("exam_access")
      .select("*, profiles(id,full_name,phone,email), bundles(id,title,price,grade,term)")
      .order("started_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(a => Object.assign({}, a, { student: a.profiles, bundle: a.bundles }));
  };

  DB.admin.setExamAccess = async function (id, status) {
    if (!LIVE) {
      const d = demoLoad();
      const a = (d.exam_access || []).find(x => x.id === id);
      if (a) { a.status = status; if (status === "active") a.activated_at = new Date().toISOString(); }
      demoSave(d); return true;
    }
    const { error } = await sb.rpc("admin_set_exam_access", { p_id: id, p_status: status });
    if (error) throw error; return true;
  };

  DB.admin.deleteBundleExam = async function (bundleId) {
    if (!LIVE) {
      const d = demoLoad();
      d.bundle_exams = (d.bundle_exams || []).filter(x => x.bundle_id !== bundleId);
      demoSave(d); return true;
    }
    const { error } = await sb.from("bundle_exams").delete().eq("bundle_id", bundleId);
    if (error) throw error; return true;
  };

  DB.bundleGate = async function (courseId) {
    if (!profile || DB.isAdmin()) return null;
    const rows = await DB.myBundles();
    for (const a of rows) {
      if (a.status !== "active" || !a.bundle) continue;
      if ((a.bundle.course_ids || []).indexOf(courseId) < 0) continue;
      const p = await DB.bundlePath(a.bundle_id);
      if (!p || p.ok !== true) return null;
      const row = (p.rows || []).find(r => r.course_id === courseId);
      return { bundle: p.bundle, access: a, row, rows: p.rows };
    }
    return null;
  };

  /* طلب باقة (فودافون كاش — نفس مسار التحويل) */
  DB.requestBundle = async function ({ bundle_id, sender_phone, receipt_path, note }) {
    if (!profile) throw new Error("سجّل دخول الأول");
    if (!LIVE) {
      const d = demoLoad();
      d.bundle_access = d.bundle_access || [];
      let a = d.bundle_access.find(x => x.student_id === profile.id && x.bundle_id === bundle_id);
      if (a && a.status === "active") throw new Error("الباقة مفعّلة بالفعل");
      if (!a) {
        a = { id: "ba" + Date.now(), student_id: profile.id, bundle_id, amount: 0, status: "pending",
              started_at: new Date().toISOString() };
        d.bundle_access.push(a);
      }
      a.status = "pending"; a.sender_phone = sender_phone || ""; a.note = note || "";
      if (receipt_path) a.receipt_path = receipt_path;
      demoSave(d);
      return a;
    }
    const payload = { student_id: profile.id, bundle_id, status: "pending",
                      sender_phone: sender_phone || null, note: note || null };
    if (receipt_path) payload.receipt_path = receipt_path;
    const { data, error } = await sb.from("bundle_access")
      .upsert(payload, { onConflict: "student_id,bundle_id" }).select().maybeSingle();
    if (error) throw error;
    return data;
  };

  /* ---------- أدمن: الباقات ---------- */
  DB.admin.bundles = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.bundles || []).map(b => Object.assign({}, b, {
        courses: (b.course_ids || []).map(id => d.courses.find(c => c.id === id)).filter(Boolean)
      }));
    }
    const { data, error } = await sb.from("bundles").select("*").order("sort", { ascending: true });
    if (error) throw error;
    return data || [];
  };

  /* ---------- المستخدمين وصلاحيات الأدمن ---------- */
  /* ---------- طلبات الانضمام لفريق المنصة ---------- */
  /* مجرد طلب: مفيش أي صلاحية بتتاخد منه. الموافقة بتمر من admin_set_scopes. */
  DB.admin.teamRequests = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.profiles || [])
        .filter(p => p.team_request && p.role !== "admin")
        .map(p => ({ id: p.id, full_name: p.full_name, email: p.email, phone: p.phone,
                     requested_at: p.team_requested_at || p.created_at }));
    }
    try {
      const { data, error } = await sb.rpc("admin_team_requests");
      if (error) return [];            /* الملف SQL لسه ما اتشغّلش — التاب بتشتغل عادي */
      return data || [];
    } catch (e) { return []; }
  };

  DB.admin.clearTeamRequest = async function (id) {
    if (!LIVE) {
      const d = demoLoad();
      const p = (d.profiles || []).find(x => x.id === id);
      if (p) { p.team_request = false; p.team_requested_at = null; }
      demoSave(d); return true;
    }
    const { error } = await sb.rpc("admin_clear_team_request", { p_user: id });
    if (error) throw error;
    return true;
  };

  DB.admin.users = async function (q) {
    if (!LIVE) {
      const d = demoLoad();
      const t = String(q || "").trim();
      return d.profiles.filter(p => !t ||
        String(p.full_name || "").includes(t) ||
        String(p.email || "").includes(t) ||
        String(p.phone || "").includes(t));
    }
    const { data, error } = await sb.rpc("admin_users", { q: q || "" });
    if (error) throw error;
    const rows = (data || []).map(u => Object.assign({}, u, { email: isSynthEmail(u.email) ? "" : u.email }));
    /* دالة admin_users مش بترجّع المرحلة، فبنجيبها من البروفايلات —
       الأدمن مسموح له يقرا كل البروفايلات، فمفيش أي SQL جديد */
    try {
      let profs = null;
      const r1 = await sb.from("profiles").select("id,stage,is_owner");
      if (!r1.error) profs = r1.data;
      else {
        /* العمود is_owner لسه ما اتعملش — بنكمل من غيره */
        const r2 = await sb.from("profiles").select("id,stage");
        profs = r2.data || [];
      }
      const byId = {};
      (profs || []).forEach(p => { byId[p.id] = p; });
      rows.forEach(u => {
        const p = byId[u.id] || {};
        if (u.stage === undefined) u.stage = p.stage || null;
        if (u.is_owner === undefined) u.is_owner = !!p.is_owner;
      });
    } catch (e) { /* لو القراءة فشلت، الخانة تفضل فاضية زي الأول */ }
    return rows;
  };

  /* آخر دخول للأدمنز — الدالة admin_last_seen في sql/team-last-seen.sql.
     لو مش متعملة بنرجّع null، وتبويب «الفريق» بيخفي العمود بدل ما يبوّظ. */
  DB.admin.lastSeen = async function () {
    if (!LIVE) {
      const d = demoLoad();
      const m = {};
      (d.profiles || []).filter(p => p.role === "admin").forEach(p => { if (p.created_at) m[p.id] = p.created_at; });
      return m;
    }
    try {
      const { data, error } = await sb.rpc("admin_last_seen");
      if (error) return null;
      const m = {};
      (data || []).forEach(r => { if (r && r.id) m[r.id] = r.last_sign_in_at || null; });
      return m;
    } catch (e) { return null; }
  };

  DB.admin.setStage = async function (userId, stage) {
    if (!LIVE) {
      const d = demoLoad();
      const p = (d.profiles || []).find(x => x.id === userId);
      if (p) p.stage = stage || null;
      demoSave(d); return true;
    }
    const { error } = await sb.rpc("admin_set_stage", { p_user: userId, p_stage: stage || null });
    if (error) throw error; return true;
  };

  DB.admin.setScopes = async function (userId, scopes) {
    if (!LIVE) {
      const d = demoLoad();
      const p = d.profiles.find(x => x.id === userId);
      if (p) { p.role = (scopes && scopes.length) ? "admin" : "student"; p.admin_scopes = scopes || []; }
      demoSave(d);
      return true;
    }
    const { error } = await sb.rpc("admin_set_scopes", { p_user: userId, p_scopes: scopes || [] });
    if (error) throw error;
    return true;
  };

  /* ---------- شات الدعم ---------- */
  DB.support = {
    async mine() {
      if (!profile) return null;
      if (!LIVE) {
        const d = demoLoad();
        d.support_threads = d.support_threads || [];
        d.support_messages = d.support_messages || [];
        const t = d.support_threads.filter(x => x.student_id === profile.id)
          .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
        if (!t) return null;
        return Object.assign({}, t, { messages: d.support_messages.filter(m => m.thread_id === t.id) });
      }
      const { data: t, error } = await sb.from("support_threads").select("*")
        .eq("student_id", profile.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      if (!t) return null;
      const { data: msgs } = await sb.from("support_messages").select("*")
        .eq("thread_id", t.id).order("created_at", { ascending: true });
      return Object.assign({}, t, { messages: msgs || [] });
    },

    async start(info) {
      if (!profile) throw new Error("سجّل دخول الأول");
      const first = String(info.message || info.problem || "").trim();
      if (!LIVE) {
        const d = demoLoad();
        d.support_threads = d.support_threads || [];
        d.support_messages = d.support_messages || [];
        const t = { id: "st" + Date.now(), student_id: profile.id, name: info.name || profile.full_name,
          phone: info.phone || profile.phone, problem: info.problem || "", status: "open",
          admin_unread: 1, student_unread: 0, created_at: new Date().toISOString(), last_at: new Date().toISOString() };
        d.support_threads.push(t);
        d.support_messages.push({ id: "sm" + Date.now(), thread_id: t.id, from_admin: false, body: first, created_at: new Date().toISOString() });
        demoSave(d);
        return t.id;
      }
      const { data: t, error } = await sb.from("support_threads").insert({
        student_id: profile.id, name: info.name || profile.full_name, phone: info.phone || profile.phone,
        problem: info.problem || "", admin_unread: 1
      }).select("id").single();
      if (error) throw error;
      const { error: e2 } = await sb.from("support_messages").insert({ thread_id: t.id, from_admin: false, body: first });
      if (e2) throw e2;
      return t.id;
    },

    async send(threadId, body, fromAdmin) {
      const text = String(body || "").trim();
      if (!text) return;
      if (!LIVE) {
        const d = demoLoad();
        d.support_messages = d.support_messages || [];
        d.support_messages.push({ id: "sm" + Date.now() + Math.random(), thread_id: threadId, from_admin: !!fromAdmin, body: text, created_at: new Date().toISOString() });
        const t = (d.support_threads || []).find(x => x.id === threadId);
        if (t) { t.last_at = new Date().toISOString(); if (fromAdmin) t.student_unread = (t.student_unread || 0) + 1; else t.admin_unread = (t.admin_unread || 0) + 1; }
        demoSave(d);
        return true;
      }
      const { error } = await sb.from("support_messages").insert({ thread_id: threadId, from_admin: !!fromAdmin, body: text });
      if (error) throw error;
      /* الديمو بيعدّل عدّاد الرسائل ووقت آخر رسالة بنفسه — لازم نفس الحاجة لايف،
         وإلا الشات مش بيطلع فوق في الوارد والعداد ما بيزيدش */
      const { data: th } = await sb.from("support_threads").select("admin_unread,student_unread").eq("id", threadId).maybeSingle();
      const patch = { last_at: new Date().toISOString() };
      if (fromAdmin) patch.student_unread = (Number(th && th.student_unread) || 0) + 1;
      else patch.admin_unread = (Number(th && th.admin_unread) || 0) + 1;
      const { error: tErr } = await sb.from("support_threads").update(patch).eq("id", threadId);
      if (tErr) console.warn("support thread counter:", tErr.message);
      return true;
    },

    async list() {
      if (!LIVE) {
        const d = demoLoad();
        d.support_threads = d.support_threads || [];
        d.support_messages = d.support_messages || [];
        return d.support_threads.slice().sort((a, b) => String(b.last_at).localeCompare(String(a.last_at)))
          .map(t => Object.assign({}, t, { messages: d.support_messages.filter(m => m.thread_id === t.id) }));
      }
      const { data, error } = await sb.from("support_threads").select("*").order("last_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },

    async thread(id) {
      if (!LIVE) {
        const d = demoLoad();
        const t = (d.support_threads || []).find(x => x.id === id);
        return t ? Object.assign({}, t, { messages: (d.support_messages || []).filter(m => m.thread_id === id) }) : null;
      }
      const { data: t } = await sb.from("support_threads").select("*").eq("id", id).maybeSingle();
      if (!t) return null;
      const { data: msgs } = await sb.from("support_messages").select("*").eq("thread_id", id).order("created_at", { ascending: true });
      return Object.assign({}, t, { messages: msgs || [] });
    },

    async setStatus(id, status) {
      if (!LIVE) { const d = demoLoad(); const t = (d.support_threads || []).find(x => x.id === id); if (t) t.status = status; demoSave(d); return true; }
      const { error } = await sb.from("support_threads").update({ status }).eq("id", id);
      if (error) throw error; return true;
    },

    async markRead(id, side) {
      const patch = side === "admin" ? { admin_unread: 0 } : { student_unread: 0 };
      if (!LIVE) { const d = demoLoad(); const t = (d.support_threads || []).find(x => x.id === id); if (t) Object.assign(t, patch); demoSave(d); return true; }
      const { error } = await sb.from("support_threads").update(patch).eq("id", id);
      if (error) throw error; return true;
    }
  };

  DB.admin.saveBundle = async function (b) {
    if (!LIVE) {
      const d = demoLoad();
      d.bundles = d.bundles || [];
      b = Object.assign({}, b, { stage: b.stage || stageOfGrade(b.grade) });
      if (b.id) {
        const i = d.bundles.findIndex(x => x.id === b.id);
        d.bundles[i] = Object.assign({}, d.bundles[i], b);
      } else {
        d.bundles.push(Object.assign({ id: "b" + Date.now(), created_at: new Date().toISOString() }, b));
      }
      demoSave(d); return true;
    }
    const payload = {
      kind: b.kind || "term", title: b.title, stage: b.stage || stageOfGrade(b.grade), grade: b.grade || null,
      term: b.term || null, month: b.month || null,
      description: b.description || null, price: Number(b.price) || 0, old_price: Number(b.old_price) || 0,
      course_ids: b.course_ids || [], active: b.active !== false, sort: Number(b.sort) || 100
    };
    if (b.cover_url !== undefined) payload.cover_url = b.cover_url || null;
    if (b.starts_at !== undefined) payload.starts_at = b.starts_at || null;
    if (b.ends_at !== undefined) payload.ends_at = b.ends_at || null;
    if (b.id) {
      const { error } = await sb.from("bundles").update(payload).eq("id", b.id);
      if (error) throw error;
    } else {
      const { error } = await sb.from("bundles").insert(payload);
      if (error) throw error;
    }
    return true;
  };

  DB.admin.deleteBundle = async function (id) {
    if (!LIVE) {
      const d = demoLoad();
      d.bundles = (d.bundles || []).filter(b => b.id !== id);
      demoSave(d); return;
    }
    const { error } = await sb.from("bundles").delete().eq("id", id);
    if (error) throw error;
  };

  DB.admin.bundleRequests = async function () {
    if (!LIVE) {
      const d = demoLoad();
      return (d.bundle_access || []).map(a => Object.assign({}, a, {
        student: d.profiles.find(p => p.id === a.student_id),
        bundle: (d.bundles || []).find(b => b.id === a.bundle_id)
      }));
    }
    const { data, error } = await sb.from("bundle_access")
      .select("*, profiles(id,full_name,phone,email), bundles(id,title,price,grade,term)")
      .order("started_at", { ascending: false });
    if (error) throw error;
    return (data || []).map(a => Object.assign({}, a, { student: a.profiles, bundle: a.bundles }));
  };

  DB.admin.setBundleAccess = async function (id, status) {
    if (!LIVE) {
      const d = demoLoad();
      const a = (d.bundle_access || []).find(x => x.id === id);
      if (a) {
        a.status = status;
        if (status === "active") { a.activated_at = new Date().toISOString();
          a.expires_at = a.expires_at || new Date(Date.now() + 180 * 864e5).toISOString(); }
      }
      demoSave(d); return true;
    }
    const { data, error } = await sb.rpc("admin_set_bundle_access", { p_id: id, p_status: status });
    if (error) throw error;
    return data;
  };


  /* ---------- أدمن: واجب المحاضرة (سؤال + إجابة متوقعة + إجابات الطلبة) ---------- */
  function hwSeedDemo(d) {
    if (d.__hw_seeded) return;
    d.homework_questions = d.homework_questions || [];
    d.homework_answers = d.homework_answers || [];
    var ls = (d.lessons || []).slice(0, 3);
    var studs = (d.profiles || []).filter(function (p) { return p.role !== "admin"; });
    var names = studs.length ? studs : [{ id: "u-sara", full_name: "سارة" }, { id: "u-youssef", full_name: "يوسف" }, { id: "u-hana", full_name: "هنا" }];
    var bank = [["س ١", "الموقع الفلكى"], ["س ٢", "خط الاستواء"], ["س ٣", "التضاريس"], ["س ٤", "المناخ"], ["س ١", "الموارد الطبيعية"]];
    var n = 0;
    ls.forEach(function (lesson, li) {
      var count = li === 0 ? 2 : 1;
      for (var k = 0; k < count; k++) {
        var qq = bank[n % bank.length];
        d.homework_questions.push({ id: "hwq" + (n + 1), lesson_id: lesson.id, sort: k + 1, prompt: qq[0], expected_answer: qq[1] });
        n++;
      }
    });
    var q1 = d.homework_questions[0], q2 = d.homework_questions[1] || q1,
        q3 = d.homework_questions[2] || q1, q4 = d.homework_questions[3] || q1;
    var when = new Date().toISOString();
    var s0 = names[0], s1 = names[1] || names[0], s2 = names[2] || names[0];
    d.homework_answers.push(
      { id: "hwa1", question_id: q1.id, student_id: s0.id, answer: "الموقع الفلكى", status: "auto_ok", created_at: when },
      { id: "hwa2", question_id: q2.id, student_id: s1.id, answer: "خط الأستواء", status: "auto_ok", created_at: when },
      { id: "hwa3", question_id: q1.id, student_id: s2.id, answer: "مش فاهم", status: "review", created_at: when },
      { id: "hwa4", question_id: q2.id, student_id: s0.id, answer: "خط جرينتش", status: "review", created_at: when },
      { id: "hwa5", question_id: q3.id, student_id: s1.id, answer: "الجبال والهضاب", status: "review", created_at: when },
      { id: "hwa6", question_id: q4.id, student_id: s2.id, answer: "حار وجاف", status: "review", created_at: when }
    );
    d.__hw_seeded = true;
    demoSave(d);
  }

  DB.admin.homeworkOf = async function (lessonId) {
    if (!lessonId) return [];
    if (!LIVE) {
      const d = demoLoad(); hwSeedDemo(d);
      return (d.homework_questions || []).filter(q => q.lesson_id === lessonId)
        .sort((a, b) => (a.sort || 0) - (b.sort || 0));
    }
    /* الجدول بييجي من sql/upgrade-v10-dashboard.sql — لو لسه ما اتشغّلش بنرجّع فاضي بدل ما نكسر الصفحة */
    const { data, error } = await sb.from("homework_questions")
      .select("*").eq("lesson_id", lessonId).order("sort", { ascending: true });
    if (error) return [];
    return data || [];
  };

  DB.admin.saveHomeworkQuestion = async function (q) {
    const payload = {
      lesson_id: q.lesson_id, prompt: String(q.prompt || "").trim(),
      expected_answer: String(q.expected_answer || "").trim() || null,
      sort: Number(q.sort) || 0
    };
    if (!LIVE) {
      const d = demoLoad(); hwSeedDemo(d);
      d.homework_questions = d.homework_questions || [];
      if (q.id) { const old = d.homework_questions.find(x => x.id === q.id); if (old) Object.assign(old, payload); }
      else {
        payload.id = "hwq" + Date.now();
        payload.sort = payload.sort || (d.homework_questions.filter(x => x.lesson_id === q.lesson_id).length + 1);
        d.homework_questions.push(payload);
      }
      demoSave(d); return payload;
    }
    if (!payload.sort) {
      const { data } = await sb.from("homework_questions").select("id").eq("lesson_id", q.lesson_id);
      payload.sort = ((data || []).length + 1);
    }
    if (q.id) {
      const { data, error } = await sb.from("homework_questions").update(payload).eq("id", q.id).select().maybeSingle();
      if (error) throw error; return data;
    }
    const { data, error } = await sb.from("homework_questions").insert(payload).select().maybeSingle();
    if (error) throw error; return data;
  };

  DB.admin.deleteHomeworkQuestion = async function (id) {
    if (!LIVE) {
      const d = demoLoad();
      d.homework_questions = (d.homework_questions || []).filter(q => q.id !== id);
      d.homework_answers = (d.homework_answers || []).filter(a => a.question_id !== id);
      demoSave(d); return true;
    }
    const { error } = await sb.from("homework_questions").delete().eq("id", id);
    if (error) throw error;
    return true;
  };

  DB.admin.homeworkAnswers = async function (lessonId) {
    if (!lessonId) return [];
    if (!LIVE) {
      const d = demoLoad(); hwSeedDemo(d);
      const qids = (d.homework_questions || []).filter(q => q.lesson_id === lessonId).map(q => q.id);
      return (d.homework_answers || []).filter(a => qids.indexOf(a.question_id) > -1)
        .map(a => Object.assign({}, a, {
          student: (d.profiles || []).find(p => p.id === a.student_id),
          student_name: ((d.profiles || []).find(p => p.id === a.student_id) || {}).full_name
        }));
    }
    const q = await sb.from("homework_questions").select("id").eq("lesson_id", lessonId);
    if (q.error) return [];
    const ids = (q.data || []).map(r => r.id);
    if (!ids.length) return [];
    const { data, error } = await sb.from("homework_answers")
      .select("*, profiles(id,full_name,phone)").in("question_id", ids)
      .order("created_at", { ascending: false });
    if (error) return [];
    return (data || []).map(a => Object.assign({}, a, {
      student: a.profiles, student_name: (a.profiles || {}).full_name
    }));
  };

  /* طابور التصحيح: كل إجابة status = review، من كل المحاضرات */
  DB.admin.pendingHomework = async function () {
    if (!LIVE) {
      const d = demoLoad(); hwSeedDemo(d);
      const qs = d.homework_questions || [], ans = d.homework_answers || [];
      return ans.filter(a => a.status === "review").map(a => {
        const q = qs.find(x => x.id === a.question_id) || {};
        const l = (d.lessons || []).find(x => x.id === q.lesson_id) || {};
        const c = (d.courses || []).find(x => x.id === l.course_id) || {};
        const p = (d.profiles || []).find(x => x.id === a.student_id) || {};
        return { id: a.id, answer: a.answer, status: a.status, created_at: a.created_at,
          question_id: q.id, prompt: q.prompt, expected_answer: q.expected_answer,
          lesson_id: l.id, lesson_title: l.title, course_id: c.id, course_title: c.title,
          student_id: a.student_id, student_name: p.full_name || p.email || "طالب", student_phone: p.phone || "" };
      });
    }
    const { data, error } = await sb.from("homework_answers")
      .select("*, homework_questions(id,prompt,expected_answer,lesson_id), profiles(id,full_name,phone)")
      .eq("status", "review").order("created_at", { ascending: true });
    if (error) return [];
    const rows = data || [];
    const lids = Array.from(new Set(rows.map(r => (r.homework_questions || {}).lesson_id).filter(Boolean)));
    let lessons = [], courses = [];
    if (lids.length) {
      const r1 = await sb.from("lessons").select("id,title,course_id").in("id", lids);
      lessons = r1.data || [];
      const cids = Array.from(new Set(lessons.map(l => l.course_id).filter(Boolean)));
      if (cids.length) {
        const r2 = await sb.from("courses").select("id,title").in("id", cids);
        courses = r2.data || [];
      }
    }
    const L = {}, C = {};
    lessons.forEach(l => { L[l.id] = l; });
    courses.forEach(c => { C[c.id] = c; });
    return rows.map(r => {
      const q = r.homework_questions || {}, l = L[q.lesson_id] || {}, c = C[l.course_id] || {}, p = r.profiles || {};
      return { id: r.id, answer: r.answer, status: r.status, created_at: r.created_at,
        question_id: q.id, prompt: q.prompt, expected_answer: q.expected_answer,
        lesson_id: l.id, lesson_title: l.title, course_id: c.id, course_title: c.title,
        student_id: r.student_id, student_name: p.full_name || p.email || "طالب", student_phone: p.phone || "" };
    });
  };

  DB.admin.reviewHomeworkAnswer = async function (id, status) {
    if (!LIVE) {
      const d = demoLoad();
      const a = (d.homework_answers || []).find(x => x.id === id);
      if (a) a.status = status;
      demoSave(d); return true;
    }
    const { error } = await sb.from("homework_answers").update({ status }).eq("id", id);
    if (error) throw error;
    return true;
  };

  /* ---------- تعليمات مودال التسجيل: حفظ من اللوحة ---------- */
  DB.admin.saveInstructions = async function (rows) {
    const clean = (rows || []).map((r, i) => ({
      id: r.id && String(r.id).length > 8 ? r.id : null,
      sort_order: i + 1,
      title: String(r.title || "").slice(0, 120),
      description: String(r.description || "").slice(0, 400),
      icon: PRESTART_ICONS[r.icon] ? r.icon : "star",
      is_active: r.is_active !== false
    })).filter(r => r.title.trim());
    if (!LIVE) {
      const out = clean.map((r, i) => Object.assign({}, r, { id: r.id || "d" + i }));
      try { localStorage.setItem(INSTR_KEY, JSON.stringify(out)); } catch (e) { }
      return out;
    }
    const newId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
      "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16);
      });
    const payload = clean.map(r => ({
      id: r.id || newId(), sort_order: r.sort_order, title: r.title,
      description: r.description, icon: r.icon, is_active: r.is_active
    }));
    if (payload.length) {
      const { error } = await sb.from("signup_instructions").upsert(payload, { onConflict: "id" });
      if (error) throw error;
    }
    const { data: existing, error: e2 } = await sb.from("signup_instructions").select("id");
    if (e2) throw e2;
    const keep = {};
    payload.forEach(r => { keep[r.id] = 1; });
    const gone = (existing || []).map(x => x.id).filter(id => !keep[id]);
    if (gone.length) {
      const { error } = await sb.from("signup_instructions").delete().in("id", gone);
      if (error) throw error;
    }
    return payload;
  };

  /* عناصر الأقسام لأكتر من درس في استعلام واحد (صفحة الكورس) */
  DB.itemsFor = itemsFor;
  DB.mediaFor = mediaFor;
  DB.PRESTART_ICONS = PRESTART_ICONS;
  DB.PRESTART_KEYS = PRESTART_KEYS;
  DB.DEFAULT_INSTRUCTIONS = DEFAULT_INSTRUCTIONS;

  window.DB = DB;
})();
