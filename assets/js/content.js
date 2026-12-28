/* =========================================================
   محتوى الموقع القابل للتعديل
   =========================================================
   كل نص ظاهر في الموقع ليه مفتاح هنا. الأدمن يعدّل النص من
   لوحة التحكم → تبويب «محتوى الموقع»، والقيمة بتتخزن في جدول
   site_content (أو على المتصفح في وضع المعاينة).
   لو مفيش قيمة معدّلة، الموقع بيستخدم «الافتراضي» المكتوب هنا.
   ========================================================= */
(function () {
  const groups = [
    {
      id: "brand", title: "اسم المنصة والمدرس والأرقام",
      note: "أي تغيير هنا بيظهر في كل الصفحات: الشعار، العنوان، الفوتر، وأرقام التواصل.",
      items: [
        { k: "site.name", label: "الاسم الرسمي للمنصة (عنوان التاب ونتايج البحث والمشاركة)", def: "منصة مستر محمد صبحي - الوالي" },
        { k: "site.brand_name", label: "الاسم التجاري (الشعار وأول شاشة)", def: "الوالي" },
        { k: "site.teacher_name", label: "اسم المدرس الحقيقي (في النصوص التعريفية)", def: "محمد صبحي" },
        { k: "site.teacher_title", label: "لقب المدرس", def: "مدرس الدراسات الاجتماعية والتاريخ" },
        { k: "site.tagline", label: "الشعار اللفظي (تحت اللوجو والفوتر)", def: "التاريخ يُروى.. ولا يُنسى" },
        { k: "site.description", label: "وصف المنصة (بيظهر في بحث جوجل)", type: "area",
          def: "منصة مستر محمد صبحي - الوالي — التاريخ يُروى.. ولا يُنسى. شرح الدراسات الاجتماعية والتاريخ للابتدائي والإعدادي والثانوي: فيديوهات، ملازم PDF، وامتحانات على كل درس." },
        { k: "contact.whatsapp", label: "رقم واتساب (دولي، بدون + وبدون مسافات)", dir: "ltr", def: "201000000000" },
        { k: "contact.vodafone_cash", label: "رقم فودافون كاش", dir: "ltr", def: "0100 000 0000" }
      ]
    },
    {
      id: "images", title: "الصور والشعار", type: "images",
      note: "ارفع صورة من جهازك وهيظهر على الموقع على طول. سيبها فاضية لو عايز ترجع للأصل.",
      items: [
        { k: "image.logo", label: "الشعار (اللوجو)", def: "" },
        { k: "image.teacher", label: "صورة المدرس (مكان الشعار في أول شاشة)", def: "" },
        { k: "image.teacher_card", label: "صورة كارت المستر (صفحة الكورس والباقة)", def: "",
          note: "مستقلة عن صورة أول شاشة. سيبها فاضية وهياخد صورة المدرس اللي فوق." },
        { k: "image.teacher_hide_caption", label: "إخفاء الاسم والتاجلاين فوق صورة الغلاف", type: "toggle", def: "0",
          note: "شغّلها لو الصورة نفسها فيها اللوجو والاسم (بوستر جاهز)." },
        { k: "image.hero", label: "خلفية أول شاشة (اختياري)", def: "" }
      ]
    },
    {
      id: "loginform", title: "صفحة تسجيل الدخول",
      note: "اختار الخانات اللي تظهر للطالب وهو بيسجل. الاسم والموبايل والباسورد أساسيين ومش بيتشالوا.",
      items: [
        { k: "login.show_email", label: "خانة الإيميل — تظهر؟", type: "toggle", def: "1" },
        { k: "login.req_email", label: "الإيميل إجباري؟", type: "toggle", def: "0",
          note: "بيشتغل بس لو الخانة ظاهرة فوق." },
        { k: "login.show_parent_phone", label: "خانة رقم ولي الأمر — تظهر؟", type: "toggle", def: "1",
          note: "لو شيلتها، الطلبة الجدد مش هيبقى ليهم رقم ولي أمر، وصفحة المتابعة مش هتلاقيهم." },
        { k: "login.req_parent_phone", label: "رقم ولي الأمر إجباري؟", type: "toggle", def: "0",
          note: "بيشتغل بس لو الخانة ظاهرة فوق." },
        { k: "login.show_stage", label: "خانة المرحلة الدراسية", type: "toggle", def: "1",
          note: "لو شيلتها، كل حساب جديد بيتسجل إعدادي، وتغيّرها من تبويب الطلاب." },
        { k: "login.show_team", label: "خانة «أنا من فريق المنصة»", type: "toggle", def: "1" }
      ]
    },
    {
      id: "avatar", title: "أفاتار المستر (بيطلّ ويقول جملة)",
      note: "لكل لحظة صورتها وجملتها. لو لحظة معندهاش صورة، بياخد الصورة الافتراضية؛ ولو مفيش صورة افتراضية كمان، اللحظة دي مش هتظهر. كل جملة بتظهر مرة واحدة في الجلسة، وبتختفي لوحدها بعد ٦ ثواني أو أول ما الطالب يدوس عليها.",
      items: [
        { k: "avatar.enabled", label: "تشغيل الأفاتار", type: "toggle", def: "1",
          note: "اقفلها لو مش عايزه يظهر خالص." },
        { k: "image.avatar", label: "الصورة الافتراضية (لأي لحظة مفيهاش صورة خاصة)", def: "assets/img/avatar/avatar-default.png" },
        { k: "image.avatar.welcome", label: "١) أول ما يفتح المنصة — الصورة", def: "assets/img/avatar/avatar-welcome.png" },
        { k: "avatar.line.welcome", label: "١) أول ما يفتح المنصة — الجملة", def: "أهلا بك يا بطل" },
        { k: "image.avatar.subscribe", label: "٢) لما يروح يشترك في كورس — الصورة", def: "assets/img/avatar/avatar-subscribe.png" },
        { k: "avatar.line.subscribe", label: "٢) لما يروح يشترك في كورس — الجملة", def: "تمام، انت كده في الخطوة الصح" },
        { k: "image.avatar.joined", label: "٣) بعد ما الاشتراك يتأكد — الصورة", def: "assets/img/avatar/avatar-joined.png" },
        { k: "avatar.line.joined", label: "٣) بعد ما الاشتراك يتأكد — الجملة", def: "أهلا بيك في عيلتنا" },
        { k: "image.avatar.lesson_open", label: "٤) أول ما يفتح درس — الصورة", def: "assets/img/avatar/avatar-lesson.png" },
        { k: "avatar.line.lesson_open", label: "٤) أول ما يفتح درس — الجملة", def: "اسمع بتركيز عشان في امتحان" },
        { k: "image.avatar.wrong", label: "٥) لما يجاوب غلط — الصورة", def: "assets/img/avatar/avatar-wrong.png" },
        { k: "avatar.line.wrong", label: "٥) لما يجاوب غلط — الجملة", def: "ركز" },
        { k: "image.avatar.right", label: "٦) لما يجاوب صح — الصورة", def: "assets/img/avatar/avatar-right.png" },
        { k: "avatar.line.right", label: "٦) لما يجاوب صح — الجملة", def: "برافو، كده تمام" },
        { k: "image.avatar.lesson_done", label: "٧) لما يخلّص درس — الصورة", def: "assets/img/avatar/avatar-lesson_done.png" },
        { k: "avatar.line.lesson_done", label: "٧) لما يخلّص درس — الجملة", def: "خلاص كده، الدرس ده تمام" },
        { k: "image.avatar.pass", label: "٨) لما ينجح في الامتحان — الصورة", def: "assets/img/avatar/avatar-pass.png" },
        { k: "avatar.line.exam_pass", label: "٨) لما ينجح في الامتحان — الجملة", def: "مبروك يا بطل" },
        { k: "image.avatar.fail", label: "٩) لما مينجحش في الامتحان — الصورة", def: "assets/img/avatar/avatar-fail.png" },
        { k: "avatar.line.exam_fail", label: "٩) لما مينجحش في الامتحان — الجملة", def: "متزعلش، راجع تاني" },
      ]
    },
    {
      id: "nav", title: "لينكات القائمة",
      items: [
        { k: "nav.home", label: "الرئيسية", def: "الرئيسية" },
        { k: "nav.stages", label: "الصفوف", def: "الصفوف" },
        { k: "nav.courses", label: "الكورسات", def: "الكورسات" },
        { k: "nav.why", label: "ليه معانا؟", def: "ليه معانا؟" },
        { k: "nav.faq", label: "الأسئلة الشائعة", def: "الأسئلة الشائعة" },
        { k: "nav.science", label: "دعم الطلاب (السطر الكبير)", def: "دعم الطلاب" },
        { k: "nav.science_sub", label: "دعم الطلاب (السطر الصغير)", def: "المحتوى العلمي" }
      ]
    },
    {
      id: "hero", title: "الرئيسية — أول شاشة",
      items: [
        { k: "home.hero.title_1", label: "العنوان — السطر الأول", def: "التاريخ والدراسات" },
        { k: "home.hero.title_2", label: "العنوان — السطر المميز", def: "حكاية مش حفظ" },
        { k: "home.hero.lead", label: "الوصف تحت العنوان", type: "area",
          def: "منصة مستر محمد صبحي - الوالي لطلاب الابتدائي والإعدادي والثانوي. شرح مبسّط، ملزمة PDF مع كل درس، وامتحان بعد كل وحدة — وأول درس في كل كورس مجاني، تشوف الأسلوب قبل ما تشترك." },
        { k: "home.hero.cta1", label: "زرار التسجيل", def: "سجّل وابدأ أول درس" },
        { k: "home.hero.cta2", label: "زرار تصفّح الكورسات", def: "تصفّح الكورسات" },
        { k: "home.hero.note", label: "السطر الصغير تحت الأزرار", def: "الاشتراك بفودافون كاش والتفعيل على حسابك في دقايق" },
        { k: "home.hero.badge1", label: "البادج — السطر الأول", def: "ابتدائي · إعدادي · ثانوي" },
        { k: "home.hero.badge2", label: "البادج — السطر التاني", def: "ثلاث مراحل في مكان واحد" }
      ]
    },
    {
      id: "strip", title: "شريط الأرقام",
      items: [
        { k: "home.strip.l1", label: "تحت الرقم ١", def: "مراحل دراسية" },
        { k: "home.strip.l2", label: "تحت عدد الكورسات", def: "كورس متاح" },
        { k: "home.strip.l3", label: "تحت عدد الدروس", def: "درس مشروح" },
        { k: "home.strip.l4", label: "تحت PDF", def: "ملزمة مع كل درس" }
      ]
    },
    {
      id: "stages", title: "قسم الصفوف",
      items: [
        { k: "home.stages.kicker", label: "الكلمة الصغيرة فوق", def: "ابدأ من مرحلتك" },
        { k: "home.stages.title", label: "العنوان", def: "كل السنين الدراسية؟" },
        { k: "home.stages.text", label: "الوصف", def: "اختار مرحلتك وهتلاقي كورسات الترم كاملة، مقسّمة درس ورا درس." },
        { k: "home.stage.primary.desc", label: "وصف الابتدائي", def: "من الرابع للسادس الابتدائي — تأسيس قوي في الدراسات." },
        { k: "home.stage.prep.desc", label: "وصف الإعدادي", def: "الأول للتالت الإعدادي — جغرافيا وتاريخ بشرح مرتب." },
        { k: "home.stage.secondary.desc", label: "وصف الثانوي", def: "تاريخ وجغرافيا الثانوي — تحليل وفهم مش حفظ." },
        { k: "home.stages.cta", label: "لينك الدخول", def: "الدخول لجميع الكورسات" }
      ]
    },
    {
      id: "courses", title: "قسم الكورسات",
      items: [
        { k: "home.courses.kicker", label: "الكلمة الصغيرة فوق", def: "الكورسات المقترحة" },
        { k: "home.courses.title", label: "العنوان", def: "ابدأ من أشهر الكورسات" },
        { k: "home.courses.text", label: "الوصف", def: "كل كورس فيه دروس مرتبة، ملازم، وامتحانات — والأول مجاني في كل كورس." },
        { k: "home.courses.cta", label: "زرار شوف كل الكورسات", def: "شوف كل الكورسات" }
      ]
    },
    {
      id: "why", title: "ليه معانا — الأربع مميزات",
      items: [
        { k: "home.why.title", label: "عنوان القسم", def: "أربع حاجات بتفرق فعلًا" },
        { k: "home.why.1.t", label: "الميزة ١ — العنوان", def: "شرح على شكل حكاية" },
        { k: "home.why.1.x", label: "الميزة ١ — الوصف", type: "area", def: "مش تواريخ وأرقام تتحفظ. كل درس بيبدأ بقصة وبيوصل للفكرة، فالمعلومة تثبت." },
        { k: "home.why.2.t", label: "الميزة ٢ — العنوان", def: "ملزمة PDF مع كل درس" },
        { k: "home.why.2.x", label: "الميزة ٢ — الوصف", type: "area", def: "مش محتاج تكتب ورا الشرح. نزّل الملزمة وذاكر منها، وراجع قبل الامتحان في دقايق." },
        { k: "home.why.3.t", label: "الميزة ٣ — العنوان", def: "خط زمني يلمّ المنهج" },
        { k: "home.why.3.x", label: "الميزة ٣ — الوصف", type: "area", def: "كل وحدة ليها خط زمني يوضّح الأحداث ورا بعضها، فمش هتتلخبط بين التواريخ." },
        { k: "home.why.4.t", label: "الميزة ٤ — العنوان", def: "دعم جوه المنصة" },
        { k: "home.why.4.x", label: "الميزة ٤ — الوصف", type: "area", def: "سؤال في درس؟ افتح دعم المنصة من أي صفحة وهتلاقي رد. الواتساب للطوارئ بس." }
      ]
    },
    {
      id: "steps", title: "خط سير الطالب",
      items: [
        { k: "home.steps.kicker", label: "الكلمة الصغيرة فوق", def: "خط سير الطالب" },
        { k: "home.steps.title", label: "العنوان", def: "من التسجيل لأول امتحان" },
        { k: "home.steps.text", label: "الوصف", def: "أربع خطوات بس، وكل واحدة أقل من خمس دقايق." },
        { k: "home.steps.card_title", label: "عنوان الكارت جوه القسم", def: "خطتك للبداية" },
        { k: "home.steps.card_sub", label: "السطر التوضيحي تحت عنوان الكارت", def: "أربع خطوات مرتبة — من أول حساب لأول امتحان." },
        { k: "home.steps.1.t", label: "الخطوة ١ — العنوان", def: "اعمل حسابك" },
        { k: "home.steps.1.x", label: "الخطوة ١ — الوصف", type: "area", def: "إيميل وباسورد واسمك ورقمك — دقيقة واحدة، ومجاني." },
        { k: "home.steps.2.t", label: "الخطوة ٢ — العنوان", def: "اختار كورسك واشترك" },
        { k: "home.steps.2.x", label: "الخطوة ٢ — الوصف", type: "area", def: "حوّل على فودافون كاش، وابعت صورة التحويل ورقم اللي حوّلت منه في فورم الاشتراك، والتفعيل بيتم في دقايق." },
        { k: "home.steps.3.t", label: "الخطوة ٣ — العنوان", def: "اتفرّج ونزّل الملازم" },
        { k: "home.steps.3.x", label: "الخطوة ٣ — الوصف", type: "area", def: "كل الدروس بتفتح على حسابك، ومعاها ملزمة PDF لكل درس." },
        { k: "home.steps.4.t", label: "الخطوة ٤ — العنوان", def: "امتحن واتأكد إنك فهمت" },
        { k: "home.steps.4.x", label: "الخطوة ٤ — الوصف", type: "area", def: "امتحان بعد كل وحدة، ومراجعات قبل الامتحان النهائي." },
        { k: "home.steps.caption", label: "السطر الصغير تحت الكارت", def: "نموذج توضيحي لخط سير الطالب على المنصة." }
      ]
    },
    {
      id: "faq", title: "الأسئلة الشائعة",
      note: "كل سؤال وجواب بيظهر في قسم «الأسئلة الشائعة» في آخر الرئيسية. السؤال هو المشكلة اللي الطالب بيتقابل معاها، والجواب هو الحل.",
      items: [
        { k: "faq.kicker", label: "الكلمة الصغيرة فوق العنوان", def: "قبل ما تشترك" },
        { k: "faq.title", label: "عنوان القسم", def: "الأسئلة الشائعة" },
        { k: "faq.note", label: "السطر الصغير تحت العنوان", def: "الكورس بيفضل فاتح لآخر السنة — مفيش مدة." },
        { k: "faq.q1", label: "السؤال ١", def: "حوّلت فودافون كاش والمحتوى ما فتحش" },
        { k: "faq.a1", label: "جواب ١", type: "area", def: "الأدمن بيتأكد من التحويل وبيفتحه، وبيوصلك على حسابك." },
        { k: "faq.q2", label: "السؤال ٢", def: "دفعت في السنتر وبيطلبوا مني أدفع تاني" },
        { k: "faq.a2", label: "جواب ٢", type: "area", def: "لأ، خد كود السنتر واكتبه من صفحة أي كورس." },
        { k: "faq.q3", label: "السؤال ٣", def: "الدرس اللي بعده ما فتحش" },
        { k: "faq.a3", label: "جواب ٣", type: "area", def: "لازم تسلّم واجب الدرس الأول وتعدّي امتحانه." },
        { k: "faq.q4", label: "السؤال ٤", def: "الفيديو بيقولي اشترك وأنا مشترك" },
        { k: "faq.a4", label: "جواب ٤", type: "area", def: "الكورس لسه مش متفعل على حسابك." },
        { k: "faq.q5", label: "السؤال ٥", def: "الملزمة مش عارف أنزّلها" },
        { k: "faq.a5", label: "جواب ٥", type: "area", def: "PDF جوه كل درس، بتنزّلها من هناك." },
        { k: "faq.q6", label: "السؤال ٦", def: "امتحنت والدرجة ما ظهرتش" },
        { k: "faq.a6", label: "جواب ٦", type: "area", def: "فيه سؤال مقالي، وبتفضل «جاري التصحيح» لحد ما المستر يصححها." },
        { k: "faq.q7", label: "السؤال ٧", def: "الوقت خلص والامتحان قفل لوحده" },
        { k: "faq.a7", label: "جواب ٧", type: "area", def: "المدة على الامتحان، ولما تخلص بيتسلّم أوتوماتيك." },
        { k: "faq.q8", label: "السؤال ٨", def: "دخلت من جهاز تاني والكورس قفل" },
        { k: "faq.a8", label: "جواب ٨", type: "area", def: "حسابك بيفتح من جهاز واحد في نفس الوقت." },
        { k: "faq.q9", label: "السؤال ٩", def: "ولي أمري عايز يتابعني" },
        { k: "faq.a9", label: "جواب ٩", type: "area", def: "من صفحتك في لينك، يفتحله من غير حساب." },
        { k: "faq.support", label: "آخر صف — دعوة الدعم", def: "لو محتاج حاجة كلم دعم المنصة" }
      ]
    },
    {
      id: "course", title: "صفحة الكورس",
      items: [
        { k: "course.lessons_title", label: "عنوان قائمة الدروس", def: "دروس الكورس" },
        { k: "course.sub_note", label: "السطر تحت السعر", type: "area", def: "الاشتراك مرة واحدة، والدروس كلها تفتح على حسابك." },
        { k: "course.pay_cash", label: "تبويب فودافون كاش", def: "فودافون كاش" },
        { k: "course.pay_code", label: "تبويب كود سنتر", def: "كود سنتر" },
        { k: "course.cash_label", label: "عنوان صندوق التحويل", def: "حوّل المبلغ على فودافون كاش" },
        { k: "course.btn_submit", label: "زرار إرسال الطلب", def: "ابعت طلب الاشتراك" },
        { k: "course.form_note", label: "الملاحظة تحت الفورم", type: "area", def: "بعد ما تبعت الطلب، بيتسجل على طول في لوحة التحكم، والأدمن يتأكد من التحويل ويفعّل حسابك." },
        { k: "course.code_hint", label: "شرح كود السنتر", type: "area", def: "لو انت من طلاب السنتر ودفعت هناك، مش هتدفع تاني على الموقع. اكتب الكود اللي المستر اداهولك، وهيفتحلك كل الكورسات على حسابك على طول." },
        { k: "course.btn_code", label: "زرار دخول الكود", def: "دخّل الكود" },
        { k: "course.watch", label: "زرار المشاهدة", def: "اتفرّج على الدروس" },
        { k: "course.locked", label: "زرار الدرس المقفول", def: "اشترك للمشاهدة" }
      ]
    },
    {
      id: "lesson", title: "صفحة الدرس",
      items: [
        { k: "lesson.locked_title", label: "عنوان شاشة القفل", def: "الدرس ده للمشتركين" },
        { k: "lesson.locked_text", label: "وصف شاشة القفل (استخدم {course} لاسم الكورس)", type: "area", def: "اشترك في كورس «{course}» وافتح كل الدروس والملازم على حسابك." },
        { k: "lesson.locked_cta", label: "زرار الاشتراك", def: "اشترك للمشاهدة" },
        { k: "lesson.no_video_title", label: "عنوان حالة «الفيديو لسه مش مرفوع»", def: "الفيديو لسه مش مرفوع" },
        { k: "lesson.login_title", label: "عنوان «سجّل دخولك عشان تتفرج»", def: "سجّل دخولك عشان تتفرج على الدرس" },
        { k: "lesson.login_text", label: "وصف «سجّل دخولك عشان تتفرج»", type: "area",
          def: "الدرس ده مجاني، بس محتاج حساب عشان يتفتح على حسابك وتكمّل باقي الدروس من مكانك." },
        { k: "course.login_cta", label: "زرار الدرس المجاني للزائر", def: "سجّل دخول عشان تتفرج" },
        { k: "lesson.no_video_text", label: "وصف حالة «الفيديو لسه مش مرفوع»", type: "area",
          def: "الدرس متاح على حسابك، بس المستر لسه ما رفعش فيديو الدرس ده — هيتحدّث قريب." },
        { k: "lesson.files_title", label: "عنوان الملفات", def: "المذكرة والملفات" },
        { k: "lesson.more_title", label: "عنوان باقي الدروس", def: "باقي دروس الكورس" },
        { k: "lesson.pdf", label: "اسم الملزمة", def: "ملزمة الدرس PDF" },
        { k: "lesson.pdf_sub", label: "تحت اسم الملزمة", def: "نزّلها وذاكر منها" },
        { k: "lesson.prev", label: "زرار الدرس السابق", def: "→ الدرس السابق" },
        { k: "lesson.next", label: "زرار الدرس اللي بعده", def: "الدرس اللي بعده ←" },
        { k: "lesson.all", label: "زرار كل دروس الكورس", def: "كل دروس الكورس" },
        { k: "lesson.sec.explain", label: "اسم القسم ١ (الشرح)", def: "الشرح" },
        { k: "lesson.sec.practice", label: "اسم القسم ٢ (التطبيق)", def: "التطبيق التفاعلي" },
        { k: "lesson.sec.homework", label: "اسم القسم ٣ (الواجب)", def: "تسليم الواجب" },
        { k: "lesson.sec.exam", label: "اسم القسم ٤ (الامتحان)", def: "الامتحان" },
        { k: "lesson.sec_empty", label: "نص القسم الفاضي", def: "مفيش عناصر في القسم ده لسه." },
        { k: "lesson.video_item", label: "اسم عنصر الفيديو التلقائي", def: "فيديو الشرح" },
        { k: "lesson.pdf_item", label: "اسم عنصر الملزمة التلقائي", def: "ملزمة الدرس (PDF)" },
        { k: "lesson.items_locked_title", label: "عنوان قفل عناصر الدرس", def: "عناصر الدرس بتفتح مع الاشتراك" },
        { k: "lesson.items_locked_text", label: "وصف قفل عناصر الدرس", type: "area",
          def: "الشرح والتطبيق والواجب والامتحان — كلهم على حسابك بعد تفعيل الاشتراك." }
      ]
    },
    {
      id: "login", title: "صفحة الدخول",
      items: [
        { k: "login.title", label: "عنوان تسجيل الدخول", def: "تسجيل الدخول" },
        { k: "login.sub", label: "وصف تسجيل الدخول", def: "ادخل على حسابك وكمّل من الدرس اللي وقفت عنده." },
        { k: "login.register_title", label: "عنوان حساب جديد", def: "حساب جديد" },
        { k: "login.register_sub", label: "وصف حساب جديد", def: "سجّل في دقيقة، وأول درس في كل كورس مجاني." },
        { k: "login.btn_login", label: "زرار الدخول", def: "دخول" },
        { k: "login.btn_register", label: "زرار إنشاء الحساب", def: "اعمل الحساب" }
      ]
    },
    {
      id: "dashboard", title: "لوحة الطالب وصفحة الصفوف",
      items: [
        { k: "dashboard.code_title", label: "عنوان خانة كود السنتر", def: "طالب سنتر؟" },
        { k: "dashboard.code_text", label: "وصف خانة كود السنتر", type: "area", def: "لو دفعت في السنتر، اكتب الكود اللي المستر اداهولك، وهيفتحلك كل الكورسات على حسابك من غير ما تدفع تاني." },
        { k: "dashboard.empty", label: "رسالة مفيش كورسات", def: "لسه مفيش كورس مفعّل على حسابك." },
        { k: "dashboard.locked_hint", label: "سطر تحت قسم المقفول", def: "الدروس بتفتح أول ما الاشتراك يتفعّل" },
        { k: "stage.desc", label: "وصف صفحة الصفوف", def: "اختار كورسك وابدأ من أول درس — أول درس في كل كورس مجاني." }
      ]
    },
    {
      id: "footer", title: "الفوتر",
      items: [
        { k: "support.problems", label: "أنواع مشاكل الدعم (بينهم فاصلة)", def: "مشكلة في الاشتراك, مشكلة في الفيديو, مشكلة في الامتحان, مشكلة في الحساب, حاجة تانية" },
        { k: "footer.about", label: "الوصف تحت الشعار", type: "area", def: "منصة مستر محمد صبحي - الوالي — شرح الدراسات الاجتماعية والتاريخ لطلاب الابتدائي والإعدادي والثانوي: فيديوهات، ملازم، وامتحانات على كل درس." },
        { k: "footer.pages", label: "عنوان عمود الصفحات", def: "الصفحات" },
        { k: "footer.subs", label: "عنوان عمود الاشتراك", def: "الاشتراك" },
        { k: "footer.rights", label: "سطر الحقوق", def: "كل الحقوق محفوظة.  All rights reserved." },
        { k: "footer.made", label: "السطر الأخير", def: "made by:" },
        { k: "footer.author_name", label: "الاسم في آخر الفوتر (بيبقى لينك فيسبوك)", def: "eng/abdulrahman waleed" },
        { k: "footer.author_url", label: "لينك فيسبوك صاحب المنصة", dir: "ltr", def: "https://www.facebook.com/share/1HmaxBBcZX/",
          note: "ده اللينك اللي الاسم في آخر الفوتر بيفتحه. غيّره من هنا وبس." }
      ]
    }
  ];

  const DEFAULTS = {};
  groups.forEach(g => g.items.forEach(it => { DEFAULTS[it.k] = it.def; }));

  window.SITE_CONTENT = { groups, defaults: DEFAULTS };
})();
