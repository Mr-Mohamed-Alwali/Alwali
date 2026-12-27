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
        const png = /png|svg|gif|webp/.test(file.type) && file.size < 300 * 1024;
        resolve(cv.toDataURL(png ? "image/png" : "image/jpeg", quality));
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

  function demoSeed() {
    const lessons = (course, rows) =>
      rows.map((r, i) => ({
        id: `${course}-l${i + 1}`, course_id: course, title: r[0], description: r[4] || "",
        duration_minutes: r[1], is_free: !!r[2], sort: i + 1,
        lesson_media: [{ youtube_url: "https://www.youtube.com/watch?v=DEMO_" + (i + 1), pdf_url: r[3] || "" }]
      }));
    return {
      courses: [
        { id: "c-prep-3", stage: "prep", title: "الدراسات الاجتماعية — الصف الثالث الإعدادي", description: "منهج الترم كامل: جغرافيا الوطن العربي وتاريخ مصر الحديث، شرح مبسط وملازم وامتحانات على كل درس.", cover_url: "", price: 200, old_price: 250, is_featured: true, is_published: true, sort: 1 },
        { id: "c-sec-1", stage: "secondary", title: "التاريخ — الصف الأول الثانوي", description: "تاريخ مصر والعالم من الحضارة القديمة لحد العصر الحديث، بأسلوب حكاية مش حفظ.", cover_url: "", price: 250, old_price: 300, is_featured: true, is_published: true, sort: 2 },
        { id: "c-sec-2", stage: "secondary", title: "الجغرافيا — الصف الثاني الثانوي", description: "جغرافيا التنمية: السكان والموارد والأنشطة الاقتصادية، مع خرائط ورسومات توضيحية.", cover_url: "", price: 250, old_price: 0, is_featured: true, is_published: true, sort: 3 },
        { id: "c-prep-2", stage: "prep", title: "الدراسات — الصف الثاني الإعدادي", description: "شرح كامل لمنهج الصف الثاني الإعدادي مع مراجعات وامتحانات دورية.", cover_url: "", price: 180, old_price: 0, is_featured: false, is_published: true, sort: 4 },
        { id: "c-pri-4", stage: "primary", title: "الدراسات الاجتماعية — الصف الرابع الابتدائي", description: "أساسيات الدراسات بأسلوب سهل وممتع للأطفال، مع مذكرات ملونة.", cover_url: "", price: 150, old_price: 0, is_featured: false, is_published: true, sort: 5 },
        { id: "c-pri-6", stage: "primary", title: "الدراسات الاجتماعية — الصف السادس الابتدائي", description: "منهج الصف السادس كامل مع تدريبات على نمط الامتحان.", cover_url: "", price: 150, old_price: 200, is_featured: false, is_published: true, sort: 6 }
      ],
      lessons: [
        ...lessons("c-prep-3", [
          ["مقدمة المنهج وطريقة المذاكرة", 12, true, "", "إزاي تذاكر دراسات صح من أول يوم"],
          ["الموقع الفلكي والجغرافي للوطن العربي", 34, true, "", ""],
          ["التضاريس والمناخ في الوطن العربي", 41, false, "", ""],
          ["الموارد الطبيعية والأنشطة الاقتصادية", 38, false, "", ""],
          ["ثورة ١٩١٩ وأثرها في مصر", 45, false, "", ""],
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
        ...lessons("c-pri-6", [
          ["الموقع والحدود", 10, true, "", ""],
          ["المناخ والنبات الطبيعي", 24, false, "", ""],
          ["الاقتصاد المصري", 26, false, "", ""]
        ])
      ],
      profiles: [
        { id: "u-admin", email: "admin@demo.com", full_name: "عبدالرحمن وليد", phone: "01000000000", role: "admin", created_at: "2026-11-02T10:00:00Z" },
        { id: "u-sara", email: "sara@demo.com", full_name: "سارة محمود", phone: "01122334455", role: "student", created_at: "2026-12-10T09:30:00Z" },
        { id: "u-omar", email: "omar@demo.com", full_name: "عمر خالد", phone: "01233445566", role: "student", created_at: "2026-12-14T16:20:00Z" },
        { id: "u-nour", email: "nour@demo.com", full_name: "نور الدين حسن", phone: "01099887766", role: "student", created_at: "2026-12-18T11:05:00Z" }
      ],
      subscriptions: [
        { id: "s1", student_id: "u-sara", course_id: "c-prep-3", status: "active", amount: 200, source: "cash", started_at: "2026-12-11T10:00:00Z", activated_at: "2026-12-11T10:05:00Z", expires_at: "2027-06-01T00:00:00Z", note: "فودافون كاش ٢٠٠" },
        { id: "s2", student_id: "u-sara", course_id: "c-sec-1", status: "pending", amount: 250, started_at: "2026-12-20T18:00:00Z", activated_at: null, expires_at: null, payment_ref: "VF-8891023", note: "حوّلت من رقم 01122334455" },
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
      payments: [
        { id: "p1", student_id: "u-sara", course_id: "c-prep-3", amount: 200, method: "vodafone_cash", reference: "VF-8842130", paid_at: "2026-12-11T09:58:00Z", recorded_at: "2026-12-11T10:05:00Z" },
        { id: "p2", student_id: "u-omar", course_id: "c-sec-2", amount: 250, method: "vodafone_cash", reference: "VF-8890721", paid_at: "2026-12-15T11:52:00Z", recorded_at: "2026-12-15T12:10:00Z" }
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

  const mediaVisible = (lesson, uid) => {
    if (!uid) return false;   /* مفيش مشاهدة قبل تسجيل الدخول */
    if (lesson.is_free) return true;
    const d = demoLoad();
    const p = d.profiles.find(x => x.id === uid);
    if (p && p.role === "admin") return true;
    return d.subscriptions.some(s => s.student_id === uid && s.course_id === lesson.course_id &&
      s.status === "active" && (!s.expires_at || new Date(s.expires_at) > new Date()));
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

  const withMedia = (lesson, uid) => Object.assign({}, lesson, {
    lesson_media: mediaVisible(lesson, uid) ? lesson.lesson_media : []
  });

  /* ================= الواجهة العامة ================= */
  let profile = null;          // بروفايل المستخدم الحالي
  let subsCache = [];
  const listeners = [];

  function emit() { listeners.forEach(fn => { try { fn(profile); } catch (e) { console.error(e); } }); }

  const DB = {
    live: LIVE,
    stages: STAGES,
    stageName, money,
    config: C,

    /* ---------- الحساب ---------- */
    async loadProfile() {
      if (!LIVE) { profile = demoUser(); emit(); return profile; }
      const { data: { user } } = await sb.auth.getUser();
      if (!user) { profile = null; emit(); return null; }
      const { data, error } = await sb.from("profiles")
        .select("id,full_name,phone,role,email").eq("id", user.id).maybeSingle();
      profile = error ? null : Object.assign({ email: user.email }, data);
      emit();
      return profile;
    },

    isAdmin() { return !!profile && profile.role === "admin"; },

    /* هل المستخدم الحالي يقدر يشوف درس في الكورس ده؟
       الأدمن دايمًا، أو اشتراك active على نفس الكورس. */
    async hasCourseAccess(courseId) {
      if (DB.isAdmin()) return true;
      if (!profile) return false;
      try {
        const subs = await DB.mySubs();
        return (subs || []).some(s => s.course_id === courseId && s.status === "active" &&
          (!s.expires_at || new Date(s.expires_at) > new Date()));
      } catch (e) { return false; }
    },
    me() { return profile; },

    onChange(fn) {
      listeners.push(fn);
      if (LIVE) sb.auth.onAuthStateChange(() => { DB.loadProfile().then(() => fn(profile)); });
      return fn;
    },

    async signUp({ email, password, full_name, phone }) {
      if (!LIVE) {
        const d = demoLoad();
        if (d.profiles.some(p => p.email === email)) throw new Error("الإيميل ده مسجل قبل كده");
        d.profiles.push({ id: "u-" + Date.now(), email, full_name, phone, role: "student", created_at: new Date().toISOString() });
        demoSave(d); localStorage.setItem(SESSION_KEY, email);
        await DB.loadProfile(); return profile;
      }
      const { data, error } = await sb.auth.signUp({
        email, password, options: { data: { full_name, phone } }
      });
      if (error) throw error;
      if (!data.session) {
        const e = new Error("اتعمل الحساب. افتح إيميلك وأكد الحساب، وبعدها سجل دخول.");
        e.needsConfirm = true; throw e;
      }
      await DB.loadProfile(); return profile;
    },

    async signIn(email, password) {
      if (!LIVE) {
        const d = demoLoad();
        const p = d.profiles.find(x => x.email === email);
        if (!p || password !== "123456") throw new Error("الإيميل أو الباسورد غلط");
        localStorage.setItem(SESSION_KEY, email);
        await DB.loadProfile(); return profile;
      }
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await DB.loadProfile(); return profile;
    },

    async signOut() {
      if (!LIVE) { localStorage.removeItem(SESSION_KEY); profile = null; emit(); return; }
      await sb.auth.signOut(); profile = null; emit();
    },

    /* ---------- الكورسات ---------- */
    async listCourses(opts = {}) {
      if (!LIVE) {
        let list = demoLoad().courses.filter(c => c.is_published || DB.isAdmin());
        if (opts.stage) list = list.filter(c => c.stage === opts.stage);
        if (opts.featured) list = list.filter(c => c.is_featured);
        const d = demoLoad();
        return list.sort((a, b) => a.sort - b.sort).map(c => Object.assign({}, c, {
          lesson_count: d.lessons.filter(l => l.course_id === c.id).length
        }));
      }
      let q = sb.from("courses").select("id,stage,title,description,cover_url,price,old_price,is_featured,is_published,sort,lessons(count)");
      if (!DB.isAdmin()) q = q.eq("is_published", true);
      if (opts.stage) q = q.eq("stage", opts.stage);
      if (opts.featured) q = q.eq("is_featured", true);
      const { data, error } = await q.order("sort", { ascending: true });
      if (error) throw error;
      return (data || []).map(c => Object.assign({}, c, {
        lesson_count: c.lessons && c.lessons[0] ? Number(c.lessons[0].count) : 0
      }));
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
        .select("id,course_id,title,description,duration_minutes,is_free,sort")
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
        return Object.assign(withMedia(l, uid), { courses: course });
      }
      const { data, error } = await sb.from("lessons")
        .select("id,course_id,title,description,duration_minutes,is_free,sort,courses(id,title,stage,price)")
        .eq("id", id).maybeSingle();
      if (error) throw error;
      if (!data) return data;
      const mediaMap = await mediaFor([data.id]);
      return Object.assign({}, data, { lesson_media: mediaMap[data.id] ? [mediaMap[data.id]] : [] });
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
        .select("id,course_id,status,amount,source,started_at,expires_at,activated_at,note,payment_ref,courses(id,title,stage,price)")
        .eq("student_id", profile.id);
      if (error) throw error;
      subsCache = data || [];
      return subsCache;
    },

    /* الطالب يبعت طلب اشتراك من الفورم */
    async requestSub({ course_id, payment_ref, note }) {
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
        s.payment_ref = payment_ref || "";
        s.note = note || "";
        demoSave(d);
        return s;
      }
      const { data, error } = await sb.from("subscriptions").upsert({
        student_id: profile.id, course_id, status: "pending",
        payment_ref: payment_ref || null, note: note || null
      }, { onConflict: "student_id,course_id" }).select().maybeSingle();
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
          .select("id,full_name,phone,email,role,created_at,subscriptions(id,course_id,status,amount,source,activated_at,note,payment_ref,expires_at,courses(id,title))")
          .order("created_at", { ascending: false });
        if (error) throw error;
        return data || [];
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

      async saveCourse(c) {
        if (!LIVE) {
          const d = demoLoad();
          if (c.id) { Object.assign(d.courses.find(x => x.id === c.id), c); }
          else { c.id = "c" + Date.now(); c.sort = d.courses.length + 1; d.courses.push(c); }
          demoSave(d); return c;
        }
        const payload = {
          stage: c.stage, title: c.title, description: c.description, cover_url: c.cover_url || null,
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
            Object.assign(old, { title: l.title, description: l.description, duration_minutes: l.duration_minutes, is_free: l.is_free, sort: l.sort });
            old.lesson_media = [{ youtube_url: l.youtube_url, pdf_url: l.pdf_url }];
          } else {
            d.lessons.push({
              id: "l" + Date.now(), course_id: l.course_id, title: l.title, description: l.description,
              duration_minutes: l.duration_minutes, is_free: l.is_free,
              sort: d.lessons.filter(x => x.course_id === l.course_id).length + 1,
              lesson_media: [{ youtube_url: l.youtube_url, pdf_url: l.pdf_url }]
            });
          }
          demoSave(d); return;
        }
        const payload = {
          course_id: l.course_id, title: l.title, description: l.description || null,
          duration_minutes: Number(l.duration_minutes) || 0, is_free: !!l.is_free,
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

        const ext = isSvg ? "svg" : "jpg";
        const path = `site/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const body = isSvg ? file : await dataUrlToBlob(dataUrl);
        const { error } = await sb.storage.from("media").upload(path, body, {
          cacheControl: "31536000", upsert: false,
          contentType: isSvg ? "image/svg+xml" : "image/jpeg"
        });
        if (error) throw error;
        const { data } = sb.storage.from("media").getPublicUrl(path);
        return data.publicUrl;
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

  window.DB = DB;
})();
