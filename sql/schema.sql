-- =====================================================================
--  قاعدة بيانات المنصة — كاملة (Supabase / PostgreSQL)
--  ملاحظة: اسم المنصة والمدرس مش موجودين هنا — مكانهم الوحيد assets/js/config.js
--  انسخ الملف ده كله والصقه في Supabase → SQL Editor → New query → Run
-- =====================================================================
--
--  ليه الـ RLS مهم؟ لأنه الحماية الحقيقية للفيديوهات: حتى لو حد فتح
--  أدوات المتصفح وشاف كود الصفحة، قاعدة البيانات نفسها مش هترجّع له
--  لينك اليوتيوب بتاع درس مش مشترك فيه — الحماية مش في الواجهة، في الداتا.
--
--  الجداول: profiles · courses · lessons · lesson_media · subscriptions · payments
--  ملاحظة: لينك اليوتيوب مش مخزّن في جدول الدروس، هو في جدول منفصل
--  (lesson_media) ليه صلاحية قراءة مستقلة، علشان نقدر نخفي اللينك
--  عن الطالب اللي مش مشترك من غير ما نخفي اسم الدرس نفسه.
-- =====================================================================

-- ---------------------------------------------------------------------
-- ١) بروفايلات المستخدمين (طالب / أدمن)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text,
  full_name   text not null default '',
  phone       text,
  role        text not null default 'student' check (role in ('student','admin')),
  created_at  timestamptz not null default now()
);

-- إنشاء بروفايل تلقائيًا مع كل حساب جديد
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, stage)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    nullif(new.raw_user_meta_data->>'stage', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- منع أي طالب من ترقية نفسه لأدمن (بيتعدل من SQL Editor أو من حساب أدمن بس)
create or replace function public.protect_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'غير مسموح بتغيير صلاحية الحساب';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_role();

-- ---------------------------------------------------------------------
-- ٢) الكورسات
-- ---------------------------------------------------------------------
create table if not exists public.courses (
  id           uuid primary key default gen_random_uuid(),
  stage        text not null check (stage in ('primary','prep','secondary')),
  title        text not null,
  description  text,
  cover_url    text,
  price        numeric(10,2) not null default 0,
  old_price    numeric(10,2) not null default 0,
  is_featured  boolean not null default false,
  is_published boolean not null default true,
  sort         int not null default 100,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ٣) الدروس (بيانات ظاهرة: الاسم والمدة والترتيب)
-- ---------------------------------------------------------------------
create table if not exists public.lessons (
  id               uuid primary key default gen_random_uuid(),
  course_id        uuid not null references public.courses(id) on delete cascade,
  title            text not null,
  description      text,
  duration_minutes int not null default 0,
  is_free          boolean not null default false,
  sort             int not null default 1,
  created_at       timestamptz not null default now()
);
create index if not exists lessons_course_idx on public.lessons(course_id, sort);

-- ---------------------------------------------------------------------
-- ٤) روابط الفيديو والمذكرة (بيانات محمية: مش بتظهر غير للمشترك)
-- ---------------------------------------------------------------------
create table if not exists public.lesson_media (
  lesson_id   uuid primary key references public.lessons(id) on delete cascade,
  youtube_url text,
  pdf_url     text,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ٤-ب) عناصر الدرس — أربع أقسام ثابتة: الشرح / التطبيق التفاعلي /
--      تسليم الواجب / الامتحان. كل قسم فيه عناصر (فيديو، ملف، لينك، اختبار).
-- ---------------------------------------------------------------------
create table if not exists public.lesson_items (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid not null references public.lessons(id) on delete cascade,
  section    text not null default 'explain'
             check (section in ('explain','practice','homework','exam')),
  title      text not null,
  kind       text not null default 'video'
             check (kind in ('video','file','link','quiz')),
  url        text not null,
  sort_order integer not null default 1,
  created_at timestamptz not null default now()
);
create index if not exists lesson_items_lesson_idx on public.lesson_items(lesson_id, section, sort_order);
-- أسئلة الاختبار (لكل عنصر من نوع quiz): [{ "q": "السؤال", "opts": ["أ","ب"], "a": 0 }]
alter table public.lesson_items add column if not exists questions jsonb not null default '[]'::jsonb;

-- ---------------------------------------------------------------------
-- ٥) الاشتراكات (الأدمن هو اللي يفعّلها يدويًا)
-- ---------------------------------------------------------------------
create table if not exists public.subscriptions (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles(id) on delete cascade,
  course_id    uuid not null references public.courses(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','active','suspended')),
  amount       numeric(10,2) not null default 0,
  source       text not null default 'cash',   -- cash = دفع فودافون كاش | code = كود سنتر | admin = تفعيل يدوي
  payment_ref  text,          -- رقم عملية فودافون كاش اللي الطالب كتبه في الفورم
  note         text,
  started_at   timestamptz not null default now(),
  activated_at timestamptz,
  expires_at   timestamptz,
  unique (student_id, course_id)
);
-- ترقية لمشروع قديم شغّال
alter table public.subscriptions add column if not exists payment_ref text;
alter table public.subscriptions add column if not exists source text not null default 'cash';
-- طلب الاشتراك: رقم الموبايل اللي الطالب حوّل منه + مسار صورة التحويل في باكِت receipts
alter table public.subscriptions add column if not exists sender_phone text;
alter table public.subscriptions add column if not exists receipt_path text;

create index if not exists subs_student_idx on public.subscriptions(student_id);
create index if not exists subs_course_idx  on public.subscriptions(course_id);

-- ---------------------------------------------------------------------
-- ٧) أكواد طلاب السنتر
--    الطالب اللي دفع في السنتر بياخد كود، يدخله في الموقع، والكورس يفتح
--    على حسابه من غير ما يدفع تاني. الكود ليه عدد استخدامات وتاريخ انتهاء.
-- ---------------------------------------------------------------------
create table if not exists public.access_codes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  course_id  uuid references public.courses(id) on delete cascade,  -- فاضي = بيفتح كل الكورسات
  note       text,                                   -- اسم السنتر أو اسم الطالب
  max_uses   int  not null default 1 check (max_uses >= 1),
  uses       int  not null default 0 check (uses >= 0),
  expires_at timestamptz,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index if not exists codes_course_idx on public.access_codes(course_id);
-- ترقية لمشروع قديم: الكود ممكن يبقى لكل الكورسات
alter table public.access_codes alter column course_id drop not null;

-- مين استخدم أنهي كود (كل كود ليه عدد استخدامات، ومحدش يقدر يستخدم نفس الكود مرتين)
create table if not exists public.code_redemptions (
  id          uuid primary key default gen_random_uuid(),
  code_id     uuid not null references public.access_codes(id) on delete cascade,
  student_id  uuid not null references public.profiles(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  unique (code_id, student_id)
);
create index if not exists redemptions_student_idx on public.code_redemptions(student_id);

-- ---------------------------------------------------------------------
-- ٨) محتوى الموقع
--    كل نص أو صورة ظاهرة في الموقع ليه مفتاح هنا (مثال: home.hero.lead).
--    لو مفيش صف للمفتاح، الموقع بيستخدم النص الافتراضي من assets/js/content.js
-- ---------------------------------------------------------------------
create table if not exists public.site_content (
  key        text primary key,
  value      text,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

-- ---------------------------------------------------------------------
-- ٦) سجل المدفوعات (مين دفع إمتى وكام)
-- ---------------------------------------------------------------------
create table if not exists public.payments (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles(id) on delete cascade,
  course_id   uuid references public.courses(id) on delete set null,
  amount      numeric(10,2) not null default 0,
  method      text not null default 'vodafone_cash',
  reference   text,
  paid_at     timestamptz not null default now(),
  recorded_at timestamptz not null default now()
);
create index if not exists payments_student_idx on public.payments(student_id, paid_at desc);

-- ---------------------------------------------------------------------
-- ٠) دوال مساعدة
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.has_active_sub(p_course uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.subscriptions s
    where s.student_id = auth.uid()
      and s.course_id = p_course
      and s.status = 'active'
      and (s.expires_at is null or s.expires_at > now())
  );
$$;

grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.has_active_sub(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
--  تفعيل كود سنتر
--  الدالة دي بتشتغل بصلاحية المالك (security definer) عشان تقدر تكتب
--  اشتراك active — حاجة الطالب نفسه ممنوع يعملها.
--  الكود من غير course_id بيفتح كل الكورسات المنشورة.
--  بترجع: {ok:true, already, all_courses, course_id, course_title, courses_count}
--       أو {ok:false, error:"login|empty|not_found|disabled|expired|used_up"}
-- ---------------------------------------------------------------------
create or replace function public.redeem_access_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_code   public.access_codes%rowtype;
  v_used   boolean := false;
  v_count  int := 0;
  v_title  text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'login');
  end if;

  if p_code is null or btrim(p_code) = '' then
    return jsonb_build_object('ok', false, 'error', 'empty');
  end if;

  select * into v_code
    from public.access_codes
   where upper(replace(btrim(code), ' ', '')) = upper(replace(btrim(p_code), ' ', ''))
   for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if not v_code.is_active then
    return jsonb_build_object('ok', false, 'error', 'disabled');
  end if;

  if v_code.expires_at is not null and v_code.expires_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'expired');
  end if;

  -- نفس الطالب استخدم نفس الكود قبل كده؟ (مش بنستهلك استخدام جديد)
  select exists (
    select 1 from public.code_redemptions r
    where r.code_id = v_code.id and r.student_id = v_uid
  ) into v_used;

  if v_used then
    return jsonb_build_object('ok', true, 'already', true,
                              'all_courses', v_code.course_id is null,
                              'course_id', v_code.course_id);
  end if;

  if v_code.uses >= v_code.max_uses then
    return jsonb_build_object('ok', false, 'error', 'used_up');
  end if;

  insert into public.code_redemptions (code_id, student_id)
  values (v_code.id, v_uid)
  on conflict (code_id, student_id) do nothing;

  update public.access_codes set uses = uses + 1 where id = v_code.id;

  if v_code.course_id is null then
    -- كود السنتر: بيفتح كل الكورسات المنشورة
    insert into public.subscriptions
      (student_id, course_id, status, amount, source, note, started_at, activated_at, expires_at)
    select v_uid, c.id, 'active', 0, 'code', 'كود سنتر: ' || v_code.code, now(), now(), null
      from public.courses c
     where c.is_published
    on conflict (student_id, course_id) do update
       set status       = 'active',
           amount       = 0,
           source       = 'code',
           note         = 'كود سنتر: ' || v_code.code,
           activated_at = now(),
           expires_at   = null;
    get diagnostics v_count = row_count;
  else
    insert into public.subscriptions
      (student_id, course_id, status, amount, source, note, started_at, activated_at, expires_at)
    values
      (v_uid, v_code.course_id, 'active', 0, 'code', 'كود سنتر: ' || v_code.code, now(), now(), null)
    on conflict (student_id, course_id) do update
       set status       = 'active',
           amount       = 0,
           source       = 'code',
           note         = 'كود سنتر: ' || v_code.code,
           activated_at = now(),
           expires_at   = null;
    v_count := 1;
    select title into v_title from public.courses where id = v_code.course_id;
  end if;

  return jsonb_build_object('ok', true, 'already', false,
                            'all_courses', v_code.course_id is null,
                            'course_id', v_code.course_id,
                            'course_title', v_title,
                            'courses_count', v_count);
end $$;

grant execute on function public.redeem_access_code(text) to authenticated;

-- =====================================================================
--  تفعيل الـ RLS + الصلاحيات
-- =====================================================================
alter table public.profiles      enable row level security;
alter table public.courses       enable row level security;
alter table public.lessons       enable row level security;
alter table public.lesson_media  enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments      enable row level security;
alter table public.access_codes  enable row level security;
alter table public.code_redemptions enable row level security;
alter table public.site_content      enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.courses, public.lessons to anon;
grant select on public.profiles, public.courses, public.lessons, public.lesson_media,
               public.subscriptions, public.payments to authenticated;
grant insert, update, delete on public.courses, public.lessons, public.lesson_media,
                                 public.subscriptions, public.payments to authenticated;
grant select, insert, update, delete on public.access_codes to authenticated;
grant select, insert, update, delete on public.code_redemptions to authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- ---------- profiles ----------
drop policy if exists "profile: قراءة بتاعي أو أدمن" on public.profiles;
create policy "profile: قراءة بتاعي أو أدمن" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profile: أعدّل بياناتي" on public.profiles;
create policy "profile: أعدّل بياناتي" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists "profile: الأدمن يدير الكل" on public.profiles;
create policy "profile: الأدمن يدير الكل" on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- courses ----------
drop policy if exists "courses: المنشور للجميع" on public.courses;
create policy "courses: المنشور للجميع" on public.courses
  for select to anon, authenticated
  using (is_published or public.is_admin());

drop policy if exists "courses: الأدمن يكتب" on public.courses;
create policy "courses: الأدمن يكتب" on public.courses
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- lessons ----------
-- الطالب يشوف اسم الدرس ومدته (علشان يعرف إيه المقفول)، لكن مش اللينك
drop policy if exists "lessons: دروس الكورس المنشور" on public.lessons;
create policy "lessons: دروس الكورس المنشور" on public.lessons
  for select to anon, authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.courses c where c.id = course_id and c.is_published)
  );

drop policy if exists "lessons: الأدمن يكتب" on public.lessons;
create policy "lessons: الأدمن يكتب" on public.lessons
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- lesson_media: قلب الحماية ----------
drop policy if exists "media: مجاني أو مشترك أو أدمن" on public.lesson_media;
create policy "media: مجاني أو مشترك أو أدمن" on public.lesson_media
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = lesson_id
        and c.is_published
        and (l.is_free or public.has_active_sub(l.course_id))
    )
  );

drop policy if exists "media: الأدمن يكتب" on public.lesson_media;
create policy "media: الأدمن يكتب" on public.lesson_media
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- lesson_items: نفس حماية lesson_media ----------
alter table public.lesson_items enable row level security;

drop policy if exists "items: مجاني أو مشترك أو أدمن" on public.lesson_items;
create policy "items: مجاني أو مشترك أو أدمن" on public.lesson_items
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = lesson_id
        and c.is_published
        and (l.is_free or public.has_active_sub(l.course_id))
    )
  );

drop policy if exists "items: الأدمن يكتب" on public.lesson_items;
create policy "items: الأدمن يكتب" on public.lesson_items
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- subscriptions ----------
drop policy if exists "subs: اشتراكي أو أدمن" on public.subscriptions;
create policy "subs: اشتراكي أو أدمن" on public.subscriptions
  for select to authenticated
  using (student_id = auth.uid() or public.is_admin());

-- الطالب يبعت طلب اشتراك من الفورم (pending بس، ومش يقدر يفعّل نفسه)
drop policy if exists "subs: الطالب يبعت طلب" on public.subscriptions;
create policy "subs: الطالب يبعت طلب" on public.subscriptions
  for insert to authenticated
  with check (student_id = auth.uid() and status = 'pending');

-- ويقدر يعدّل طلبه وهو لسه مستني (يصحّح رقم العملية مثلًا)
drop policy if exists "subs: الطالب يعدّل طلبه" on public.subscriptions;
create policy "subs: الطالب يعدّل طلبه" on public.subscriptions
  for update to authenticated
  using (student_id = auth.uid() and status = 'pending')
  with check (student_id = auth.uid() and status = 'pending');

drop policy if exists "subs: الأدمن يدير" on public.subscriptions;
create policy "subs: الأدمن يدير" on public.subscriptions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- access_codes ----------
-- مفيش أي سياسة للطالب: الأكواد مش بتتقرا من المتصفح خالص.
-- الطالب بيدخل الكود عن طريق دالة redeem_access_code بس.
drop policy if exists "codes: الأدمن يدير" on public.access_codes;
create policy "codes: الأدمن يدير" on public.access_codes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- code_redemptions ----------
drop policy if exists "redemptions: الأدمن" on public.code_redemptions;
create policy "redemptions: الأدمن" on public.code_redemptions
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "redemptions: بتاعتي" on public.code_redemptions;
create policy "redemptions: بتاعتي" on public.code_redemptions
  for select to authenticated
  using (student_id = auth.uid());

-- ---------- site_content ----------
-- نصوص وصور الموقع: الكل يقرا، والأدمن بس يكتب
drop policy if exists "content: القراءة للجميع" on public.site_content;
create policy "content: القراءة للجميع" on public.site_content
  for select to anon, authenticated
  using (true);

drop policy if exists "content: الأدمن يكتب" on public.site_content;
create policy "content: الأدمن يكتب" on public.site_content
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- payments ----------
drop policy if exists "payments: مدفوعاتي أو أدمن" on public.payments;
create policy "payments: مدفوعاتي أو أدمن" on public.payments
  for select to authenticated
  using (student_id = auth.uid() or public.is_admin());

drop policy if exists "payments: الأدمن يدير" on public.payments;
create policy "payments: الأدمن يدير" on public.payments
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =====================================================================
--  ترقية: نقل الفيديو والملزمة القديمين لعناصر الدرس (مرة واحدة لكل درس)
--  الفيديو → قسم «الشرح»، الملزمة → قسم «الشرح» كمان (ملف).
--  لو الدرس أصلاً له عناصر، مش بنلمس حاجة.
-- =====================================================================
insert into public.lesson_items (lesson_id, section, title, kind, url, sort_order)
select lm.lesson_id, 'explain', 'فيديو الشرح', 'video', lm.youtube_url, 1
from public.lesson_media lm
where coalesce(lm.youtube_url, '') <> ''
  and not exists (select 1 from public.lesson_items li where li.lesson_id = lm.lesson_id);

insert into public.lesson_items (lesson_id, section, title, kind, url, sort_order)
select lm.lesson_id, 'explain', 'ملزمة الدرس (PDF)', 'file', lm.pdf_url, 2
from public.lesson_media lm
where coalesce(lm.pdf_url, '') <> ''
  and not exists (
    select 1 from public.lesson_items li
    where li.lesson_id = lm.lesson_id and li.kind = 'file' and li.url = lm.pdf_url
  );

-- =====================================================================
--  بيانات تجريبية (اختياري) — امسحها بعد ما تجرب
-- =====================================================================
insert into public.courses (stage, title, description, price, old_price, is_featured, sort)
select * from (values
  ('prep','الدراسات الاجتماعية — الصف الثالث الإعدادي','منهج الترم كامل: جغرافيا الوطن العربي وتاريخ مصر الحديث.',200,250,true,1),
  ('secondary','التاريخ — الصف الأول الثانوي','تاريخ مصر والعالم من الحضارة القديمة للعصر الحديث.',250,300,true,2),
  ('secondary','الجغرافيا — الصف الثاني الثانوي','جغرافيا التنمية: السكان والموارد والأنشطة الاقتصادية.',250,0,true,3),
  ('primary','الدراسات الاجتماعية — الصف السادس الابتدائي','منهج الصف السادس كامل مع تدريبات على نمط الامتحان.',150,200,false,4)
) as v(stage,title,description,price,old_price,is_featured,sort)
where not exists (select 1 from public.courses);

-- دروس تجريبية لأول كورس
with c as (select id from public.courses where title like '%الثالث الإعدادي%' limit 1)
insert into public.lessons (course_id, title, duration_minutes, is_free, sort)
select c.id, t.title, t.dur, t.free, t.sort from c,
  (values ('مقدمة المنهج وطريقة المذاكرة',12,true,1),
          ('الموقع الفلكي والجغرافي للوطن العربي',34,true,2),
          ('التضاريس والمناخ في الوطن العربي',41,false,3),
          ('ثورة ١٩١٩ وأثرها في مصر',45,false,4)) as t(title,dur,free,sort);

with c as (select id from public.courses where title like '%الأول الثانوي%' limit 1)
insert into public.lessons (course_id, title, duration_minutes, is_free, sort)
select c.id, t.title, t.dur, t.free, t.sort from c,
  (values ('مقدمة في علم التاريخ ومصادره',15,true,1),
          ('حضارة مصر القديمة',39,true,2),
          ('الدولة الحديثة وبناء الإمبراطورية',44,false,3),
          ('مصر في العصر اليوناني والروماني',36,false,4)) as t(title,dur,free,sort);

-- كود تجربة لطلاب السنتر: بيفتح كل الكورسات (امسحه بعد ما تجرب)
insert into public.access_codes (code, course_id, note, max_uses)
select 'SNTR-TEST-2026', null, 'كود تجربة — بيفتح كل الكورسات', 50
where not exists (select 1 from public.access_codes where code = 'SNTR-TEST-2026');

insert into public.lesson_media (lesson_id, youtube_url, pdf_url)
select id, 'https://www.youtube.com/watch?v=ضع_لينك_اليوتيوب_هنا', '' from public.lessons
on conflict (lesson_id) do nothing;

-- =====================================================================
--  باكِت الصور (Supabase Storage)
--  الأدمن يرفع صور الموقع من لوحة التحكم، والصور بتتقرا من الكل.
-- =====================================================================
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public)
    values ('media', 'media', true)
    on conflict (id) do nothing;

    execute 'drop policy if exists "media: قراءة للجميع" on storage.objects';
    execute 'create policy "media: قراءة للجميع" on storage.objects for select using (bucket_id = ''media'')';

    execute 'drop policy if exists "media: الأدمن يرفع" on storage.objects';
    execute 'create policy "media: الأدمن يرفع" on storage.objects for insert to authenticated with check (bucket_id = ''media'' and public.is_admin())';

    execute 'drop policy if exists "media: الأدمن يمسح" on storage.objects';
    execute 'create policy "media: الأدمن يمسح" on storage.objects for delete to authenticated using (bucket_id = ''media'' and public.is_admin())';
  end if;
end $$;

-- =====================================================================
--  باكِت صور التحويل (Supabase Storage) — خاص
--  الطالب يرفع صورة تحويله في فولدر باسم معرّفه، والأدمن بس يقدر يقراها
--  (أو صاحب الصورة). مفيش قراءة عامة، والصور بتتفتح برابط موقّت من اللوحة.
-- =====================================================================
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public)
    values ('receipts', 'receipts', false)
    on conflict (id) do nothing;

    execute 'drop policy if exists "receipts: الطالب يرفع صورته" on storage.objects';
    execute 'create policy "receipts: الطالب يرفع صورته" on storage.objects for insert to authenticated
             with check (bucket_id = ''receipts'' and (storage.foldername(name))[1] = auth.uid()::text)';

    execute 'drop policy if exists "receipts: صاحبها أو الأدمن يقرا" on storage.objects';
    execute 'create policy "receipts: صاحبها أو الأدمن يقرا" on storage.objects for select to authenticated
             using (bucket_id = ''receipts'' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()))';

    execute 'drop policy if exists "receipts: الأدمن يمسح" on storage.objects';
    execute 'create policy "receipts: الأدمن يمسح" on storage.objects for delete to authenticated
             using (bucket_id = ''receipts'' and public.is_admin())';
  end if;
end $$;

-- =====================================================================
--  بعد التشغيل: خُد الـ URL والـ anon key من Project Settings → API
--  والصقهم في assets/js/config.js
-- =====================================================================

-- =====================================================================
--  ٩) أكواد الطلاب — التسجيل بقى بكود، مش مفتوح
--  كل كود مربوط بصف واحد (سادسة ابتدائي، أولى إعدادي، ...) أو بمرحلة
--  كاملة. الكود بيتستخدم مرة واحدة، وبعد ما الطالب يدخله الحساب يبقى
--  «مستني موافقة» لحد ما الأدمن يوافق. وكل جهاز بيدخل بالكود بيتسجل،
--  فالأدمن بيشوف الكود مفتوح على كام جهاز.
-- =====================================================================

-- صف الكورس (p4..s3) — فاضي = الكورس لكل المرحلة
alter table public.courses add column if not exists grade text;

create table if not exists public.student_codes (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  scope       text not null,          -- p4 p5 p6 i1 i2 i3 s1 s2 s3 أو primary/prep/secondary
  note        text,                   -- اسم السنتر أو أي ملاحظة
  status      text not null default 'unused'
              check (status in ('unused','pending','active','revoked')),
  student_id  uuid references public.profiles(id) on delete set null,
  max_devices int  not null default 1 check (max_devices between 1 and 10),
  created_at  timestamptz not null default now(),
  used_at     timestamptz,
  approved_at timestamptz,
  approved_by uuid,
  revoked_at  timestamptz,
  created_by  uuid default auth.uid()
);
create index if not exists student_codes_student_idx on public.student_codes(student_id);
create index if not exists student_codes_status_idx  on public.student_codes(status);

-- الأجهزة اللي دخلت بالكود (عشان الأدمن يشوف الكود مفتوح على كام جهاز)
create table if not exists public.code_devices (
  id         uuid primary key default gen_random_uuid(),
  code_id    uuid not null references public.student_codes(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  device_id  text not null,
  label      text,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  unique (code_id, device_id)
);
create index if not exists code_devices_code_idx on public.code_devices(code_id);

-- المرحلة اللي بيتبعها الصف
create or replace function public.grade_stage(p_scope text)
returns text language sql immutable as $$
  select case
    when p_scope in ('primary','prep','secondary') then p_scope
    when p_scope like 'p%' then 'primary'
    when p_scope like 'i%' then 'prep'
    when p_scope like 's%' then 'secondary'
    else null end;
$$;

-- الطالب بيدخل الكود
create or replace function public.redeem_student_code(p_code text, p_device text default null, p_label text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_row   public.student_codes%rowtype;
  v_count int := 0;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  if p_code is null or btrim(p_code) = '' then return jsonb_build_object('ok', false, 'error', 'empty'); end if;

  select * into v_row from public.student_codes
   where upper(replace(btrim(code), ' ', '')) = upper(replace(btrim(p_code), ' ', ''))
   for update;

  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if v_row.status = 'revoked' then return jsonb_build_object('ok', false, 'error', 'revoked'); end if;
  if v_row.student_id is not null and v_row.student_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'used');
  end if;

  if v_row.status = 'unused' then
    update public.student_codes
       set student_id = v_uid, status = 'pending', used_at = now()
     where id = v_row.id;
    v_row.status := 'pending';
    v_row.student_id := v_uid;
  end if;

  if p_device is not null and btrim(p_device) <> '' then
    insert into public.code_devices (code_id, student_id, device_id, label)
    values (v_row.id, v_uid, btrim(p_device), nullif(left(coalesce(p_label, ''), 120), ''))
    on conflict (code_id, device_id) do update
      set last_seen = now(), student_id = excluded.student_id;
  end if;

  select count(*) into v_count from public.code_devices where code_id = v_row.id;

  return jsonb_build_object('ok', true, 'status', v_row.status, 'scope', v_row.scope,
                            'device_count', v_count, 'max_devices', v_row.max_devices,
                            'over', v_count > v_row.max_devices);
end $$;

-- بيتنادى مع كل فتحة للموقع: بيسجل الجهاز ويرجّع حالة الحساب
create or replace function public.touch_student_device(p_device text default null, p_label text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_row   public.student_codes%rowtype;
  v_count int := 0;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;

  select * into v_row from public.student_codes
   where student_id = v_uid and status in ('pending','active')
   order by created_at desc limit 1;

  if not found then return jsonb_build_object('ok', false, 'error', 'no_code'); end if;

  if p_device is not null and btrim(p_device) <> '' then
    insert into public.code_devices (code_id, student_id, device_id, label)
    values (v_row.id, v_uid, btrim(p_device), nullif(left(coalesce(p_label, ''), 120), ''))
    on conflict (code_id, device_id) do update set last_seen = now();
  end if;

  select count(*) into v_count from public.code_devices where code_id = v_row.id;

  return jsonb_build_object('ok', true, 'status', v_row.status, 'scope', v_row.scope,
                            'device_count', v_count, 'max_devices', v_row.max_devices,
                            'over', v_count > v_row.max_devices);
end $$;

-- حالة حساب الطالب الحالي (الواجهة بتستخدمها عشان تفتح أو تقفل)
create or replace function public.my_student_access()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_row public.student_codes%rowtype;
  v_count int := 0;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  select * into v_row from public.student_codes
   where student_id = v_uid and status <> 'revoked'
   order by created_at desc limit 1;
  if not found then return jsonb_build_object('ok', true, 'has_code', false); end if;
  select count(*) into v_count from public.code_devices where code_id = v_row.id;
  return jsonb_build_object('ok', true, 'has_code', true, 'status', v_row.status,
                            'scope', v_row.scope, 'device_count', v_count,
                            'max_devices', v_row.max_devices, 'over', v_count > v_row.max_devices);
end $$;

-- الأدمن: توليد أكواد دفعة واحدة لصف معيّن
create or replace function public.admin_generate_student_codes(p_scope text, p_count int default 1,
                                                               p_note text default null, p_max_devices int default 1)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_out   jsonb := '[]'::jsonb;
  v_code  text;
  v_n     int := least(greatest(coalesce(p_count, 1), 1), 200);
  i       int;
  j       int;
begin
  if not public.is_admin() then raise exception 'غير مسموح'; end if;
  if public.grade_stage(p_scope) is null then raise exception 'مرحلة غير معروفة: %', p_scope; end if;

  for i in 1..v_n loop
    loop
      v_code := 'SB-';
      for j in 1..4 loop
        v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
      end loop;
      v_code := v_code || '-';
      for j in 1..4 loop
        v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
      end loop;
      exit when not exists (select 1 from public.student_codes where code = v_code);
    end loop;

    insert into public.student_codes (code, scope, note, max_devices, created_by)
    values (v_code, p_scope, nullif(btrim(coalesce(p_note, '')), ''), greatest(coalesce(p_max_devices, 1), 1), auth.uid());

    v_out := v_out || to_jsonb(v_code);
  end loop;

  return jsonb_build_object('ok', true, 'codes', v_out);
end $$;

-- الأدمن: موافقة أو إيقاف كود
--  الموافقة بتفعّل كورسات الصف على حساب الطالب (اشتراك مصدره code).
--  لو الكورس ملوش صف محدد، بنفتحه لو مرحلته هي مرحلة الكود.
create or replace function public.admin_set_student_code_status(p_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_row public.student_codes%rowtype;
  v_n   int := 0;
begin
  if not public.is_admin() then raise exception 'غير مسموح'; end if;
  if p_status not in ('active','revoked','pending') then raise exception 'حالة غير معروفة'; end if;

  select * into v_row from public.student_codes where id = p_id for update;
  if not found then raise exception 'الكود مش موجود'; end if;

  if p_status = 'active' then
    if v_row.student_id is null then raise exception 'الكود لسه محدش دخّله'; end if;

    update public.student_codes
       set status = 'active', approved_at = now(), approved_by = auth.uid(), revoked_at = null
     where id = p_id;

    insert into public.subscriptions
      (student_id, course_id, status, amount, source, note, started_at, activated_at, expires_at)
    select v_row.student_id, c.id, 'active', 0, 'code',
           'كود طالب: ' || v_row.code, now(), now(), null
      from public.courses c
     where c.is_published
       and (
         (v_row.scope in ('primary','prep','secondary') and c.stage = v_row.scope)
         or c.grade = v_row.scope
         or (c.grade is null and c.stage = public.grade_stage(v_row.scope))
       )
    on conflict (student_id, course_id) do update
      set status = 'active', activated_at = now()
      where public.subscriptions.status <> 'active';
    get diagnostics v_n = row_count;

  elsif p_status = 'revoked' then
    update public.student_codes
       set status = 'revoked', revoked_at = now()
     where id = p_id;
    delete from public.subscriptions
     where student_id = v_row.student_id and source = 'code';
  else
    update public.student_codes set status = 'pending' where id = p_id;
  end if;

  return jsonb_build_object('ok', true, 'status', p_status, 'courses_activated', v_n);
end $$;

-- الصلاحيات و RLS
alter table public.student_codes enable row level security;
alter table public.code_devices  enable row level security;

drop policy if exists student_codes_own on public.student_codes;
create policy student_codes_own on public.student_codes
  for select to authenticated
  using (student_id = auth.uid() or public.is_admin());

drop policy if exists student_codes_admin_write on public.student_codes;
create policy student_codes_admin_write on public.student_codes
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists code_devices_own on public.code_devices;
create policy code_devices_own on public.code_devices
  for select to authenticated
  using (student_id = auth.uid() or public.is_admin());

drop policy if exists code_devices_admin_write on public.code_devices;
create policy code_devices_admin_write on public.code_devices
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant execute on function public.redeem_student_code(text, text, text) to authenticated;
grant execute on function public.touch_student_device(text, text) to authenticated;
grant execute on function public.my_student_access() to authenticated;
grant execute on function public.admin_generate_student_codes(text, int, text, int) to authenticated;
grant execute on function public.admin_set_student_code_status(uuid, text) to authenticated;

-- =====================================================================
--  ١٠) متابعة الطالب + لوحة ولي الأمر
--  بنسجل: نتيجة كل امتحان، تسليم الواجب، وحالة كل درس (اتفتح / اتشاف).
--  ولي الأمر بيفتح لينك فيه كود قصير من غير حساب، ويشوف ملخص بسيط.
-- =====================================================================

create table if not exists public.student_progress (
  id         uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  kind       text not null check (kind in ('exam','homework','lesson')),
  ref_id     text not null,                 -- معرّف الدرس أو عنصر الدرس
  course_id  uuid,
  status     text not null,                 -- exam: passed|failed · homework: submitted · lesson: opened|done
  score      int,
  total      int,
  updated_at timestamptz not null default now(),
  unique (student_id, kind, ref_id)
);
create index if not exists progress_student_idx on public.student_progress(student_id, kind);

alter table public.student_progress enable row level security;

drop policy if exists progress_own_read on public.student_progress;
create policy progress_own_read on public.student_progress
  for select to authenticated
  using (student_id = auth.uid() or public.is_admin());

drop policy if exists progress_own_write on public.student_progress;
create policy progress_own_write on public.student_progress
  for insert to authenticated
  with check (student_id = auth.uid());

drop policy if exists progress_own_update on public.student_progress;
create policy progress_own_update on public.student_progress
  for update to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid());

drop policy if exists progress_admin_all on public.student_progress;
create policy progress_admin_all on public.student_progress
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- كود ولي الأمر (لينك يتفتح من غير حساب)
alter table public.profiles add column if not exists parent_token text unique;

create or replace function public.ensure_parent_token()
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v     text;
begin
  if v_uid is null then return null; end if;
  select parent_token into v from public.profiles where id = v_uid;
  if v is not null then return v; end if;
  loop
    v := 'p-' || substr(md5(random()::text), 1, 10);
    exit when not exists (select 1 from public.profiles where parent_token = v);
  end loop;
  update public.profiles set parent_token = v where id = v_uid;
  return v;
end $$;

-- ملخص ولي الأمر: امتحانات · واجب · دروس
create or replace function public.parent_summary(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_p          public.profiles%rowtype;
  v_scope      text;
  v_course_ids uuid[] := '{}';
begin
  if p_token is null or btrim(p_token) = '' then
    return jsonb_build_object('ok', false, 'error', 'token');
  end if;

  select * into v_p from public.profiles where parent_token = btrim(p_token);
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;

  select s.scope into v_scope
    from public.student_codes s
   where s.student_id = v_p.id and s.status = 'active'
   order by s.created_at desc limit 1;

  select coalesce(array_agg(distinct sub.course_id), '{}') into v_course_ids
    from public.subscriptions sub
   where sub.student_id = v_p.id and sub.status = 'active';

  return jsonb_build_object(
    'ok', true,
    'student', jsonb_build_object('name', coalesce(nullif(v_p.full_name, ''), 'الطالب'), 'scope', v_scope),
    'exams', coalesce((
      select jsonb_agg(jsonb_build_object(
               'title', li.title, 'course', c.title,
               'score', p.score, 'total', p.total,
               'pass', (p.status = 'passed'), 'done', (p.id is not null),
               'date', p.updated_at)
             order by c.title, l.sort, li.sort_order)
        from public.lesson_items li
        join public.lessons l on l.id = li.lesson_id
        join public.courses c on c.id = l.course_id
        left join public.student_progress p
               on p.ref_id = li.id::text and p.student_id = v_p.id and p.kind = 'exam'
       where li.section = 'exam' and li.kind = 'quiz'
         and l.course_id = any(v_course_ids)
    ), '[]'::jsonb),
    'homework', coalesce((
      select jsonb_agg(jsonb_build_object(
               'title', li.title, 'course', c.title,
               'done', (p.id is not null), 'date', p.updated_at)
             order by c.title, l.sort, li.sort_order)
        from public.lesson_items li
        join public.lessons l on l.id = li.lesson_id
        join public.courses c on c.id = l.course_id
        left join public.student_progress p
               on p.ref_id = li.id::text and p.student_id = v_p.id and p.kind = 'homework'
       where li.section = 'homework'
         and l.course_id = any(v_course_ids)
    ), '[]'::jsonb),
    'lessons', coalesce((
      select jsonb_agg(jsonb_build_object(
               'title', l.title, 'course', c.title,
               'state', case when p.status = 'done' then 'done'
                             when p.status = 'opened' then 'opened'
                             else 'none' end,
               'date', p.updated_at)
             order by c.title, l.sort)
        from public.lessons l
        join public.courses c on c.id = l.course_id
        left join public.student_progress p
               on p.ref_id = l.id::text and p.student_id = v_p.id and p.kind = 'lesson'
       where l.course_id = any(v_course_ids)
    ), '[]'::jsonb)
  );
end $$;

grant execute on function public.ensure_parent_token() to authenticated;
grant execute on function public.parent_summary(text) to anon, authenticated;

-- =====================================================================
--  ١١) الباقات والمسار الإلزامي
--  تلات منتجات، وكل واحد بيتباع لوحده:
--   • باقة الترم  (kind = 'term')  — كل كورسات الترم.
--   • باقة الشهر  (kind = 'month') — كورسات الشهر ده.
--   • باقة الحصة  — درس واحد بيتباع لوحده (lessons.sell_alone + lessons.price)،
--     ومش بتدخل جوه أي باقة.
--
--  جوه باقة الترم/الشهر المحتوى بيفتح بالترتيب:
--   • أول كورس مفتوح على طول.
--   • الكورس اللي بعده بيفتح لما اللي قبله يتقفل (واجبه اتسلّم + امتحانه اتعمل).
--   • والامتحان نفسه بيفتح بعد ما واجب نفس الكورس يتسلّم.
--  الكورسات اللي بتتباع لوحدها (بره الباقات) مفيش عليها بوابة خالص.
-- =====================================================================

create table if not exists public.bundles (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null default 'term' check (kind in ('term','month')),
  title       text not null,
  stage       text,
  grade       text,
  term        text,
  month       text,
  description text,
  price       numeric(10,2) not null default 0,
  old_price   numeric(10,2) not null default 0,
  course_ids  uuid[] not null default '{}',
  active      boolean not null default true,
  sort        int not null default 100,
  created_at  timestamptz not null default now()
);
alter table public.bundles add column if not exists kind text not null default 'term';
alter table public.bundles add column if not exists month text;
alter table public.bundles add column if not exists cover_url text;
alter table public.bundles add column if not exists starts_at date;
alter table public.bundles add column if not exists ends_at date;

-- اشتراك الطالب في باقة (طلب فودافون كاش → الأدمن يفعّله)
create table if not exists public.bundle_access (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles(id) on delete cascade,
  bundle_id    uuid not null references public.bundles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','active','suspended')),
  amount       numeric(10,2) not null default 0,
  source       text not null default 'cash',
  sender_phone text,
  receipt_path text,
  note         text,
  started_at   timestamptz not null default now(),
  activated_at timestamptz,
  expires_at   timestamptz,
  unique (student_id, bundle_id)
);
create index if not exists bundle_access_student_idx on public.bundle_access(student_id);
create index if not exists bundle_access_bundle_idx  on public.bundle_access(bundle_id);

-- باقة الحصة: الدرس الواحد بيتباع لوحده
alter table public.lessons add column if not exists price numeric(10,2) not null default 0;
alter table public.lessons add column if not exists sell_alone boolean not null default false;

create table if not exists public.lesson_access (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles(id) on delete cascade,
  lesson_id    uuid not null references public.lessons(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','active','suspended')),
  amount       numeric(10,2) not null default 0,
  source       text not null default 'cash',
  sender_phone text,
  receipt_path text,
  note         text,
  started_at   timestamptz not null default now(),
  activated_at timestamptz,
  expires_at   timestamptz,
  unique (student_id, lesson_id)
);
create index if not exists lesson_access_student_idx on public.lesson_access(student_id);

-- ---------- هل الكورس ده مفتوح في الباقة؟ ----------
create or replace function public.bundle_course_unlocked(p_bundle uuid, p_course uuid, p_uid uuid)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare
  v_ids  uuid[];
  v_pos  int;
  v_prev uuid;
  v_hw   boolean;
  v_ex   boolean;
begin
  select b.course_ids into v_ids from public.bundles b where b.id = p_bundle;
  if v_ids is null then return false; end if;
  v_pos := array_position(v_ids, p_course);
  if v_pos is null then return false; end if;
  if v_pos = 1 then return true; end if;
  v_prev := v_ids[v_pos - 1];
  select exists (
    select 1 from public.student_progress p
    where p.student_id = p_uid and p.kind = 'homework'
      and p.status = 'submitted' and p.course_id = v_prev
  ) into v_hw;
  select exists (
    select 1 from public.student_progress p
    where p.student_id = p_uid and p.kind = 'exam'
      and p.status in ('passed','failed') and p.course_id = v_prev
  ) into v_ex;
  return v_hw and v_ex;
end $$;

-- ---------- بوابة الدرس: هو ده اللي بيحرس الفيديوهات والعناصر ----------
create or replace function public.bundle_gate_ok(p_lesson uuid)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare
  v_course uuid;
  v_free   boolean;
begin
  select l.course_id, l.is_free into v_course, v_free from public.lessons l where l.id = p_lesson;
  if v_course is null then return false; end if;
  if v_free or public.is_admin() then return true; end if;
  -- اشتراك مستقل على الكورس → مفيش بوابة
  if public.has_active_sub(v_course) then return true; end if;
  -- باقة الحصة
  if exists (
    select 1 from public.lesson_access a
    where a.student_id = auth.uid() and a.lesson_id = p_lesson and a.status = 'active'
      and (a.expires_at is null or a.expires_at > now())
  ) then return true; end if;
  -- باقة الترم / الشهر: لازم الكورس يكون مفتوح في المسار
  return exists (
    select 1 from public.bundle_access ba
    join public.bundles b on b.id = ba.bundle_id
    where ba.student_id = auth.uid() and ba.status = 'active'
      and (ba.expires_at is null or ba.expires_at > now())
      and v_course = any (b.course_ids)
      and public.bundle_course_unlocked(b.id, v_course, auth.uid())
  );
end $$;

create or replace function public.has_lesson_access(p_lesson uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select public.bundle_gate_ok(p_lesson); $$;

-- ---------- المسار كامل (بيستخدمه الموقع) ----------
create or replace function public.my_bundle_path(p_bundle uuid)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_b     public.bundles;
  v_acc   public.bundle_access;
  v_rows  jsonb := '[]'::jsonb;
  v_id    uuid;
  v_i     int := 0;
  v_hw    boolean;
  v_ex    boolean;
  v_done  boolean;
  v_prev  boolean := true;
  v_state text;
  v_c     record;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'login'); end if;
  select * into v_b from public.bundles where id = p_bundle;
  if v_b.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  select * into v_acc from public.bundle_access
    where student_id = v_uid and bundle_id = p_bundle;

  foreach v_id in array v_b.course_ids loop
    v_i := v_i + 1;
    select c.id, c.title, c.grade, c.stage into v_c from public.courses c where c.id = v_id;
    if v_c.id is not null then
      select exists (select 1 from public.student_progress p
        where p.student_id = v_uid and p.kind = 'homework' and p.status = 'submitted' and p.course_id = v_id) into v_hw;
      select exists (select 1 from public.student_progress p
        where p.student_id = v_uid and p.kind = 'exam' and p.status in ('passed','failed') and p.course_id = v_id) into v_ex;
      v_done := v_hw and v_ex;
      v_state := case when v_done then 'done'
                      when not v_prev then 'locked'
                      when v_hw then 'exam' else 'hw' end;
      v_rows := v_rows || jsonb_build_object(
        'course_id', v_id, 'title', v_c.title, 'grade', v_c.grade, 'stage', v_c.stage,
        'pos', v_i, 'total', array_length(v_b.course_ids, 1),
        'hw', v_hw, 'exam', v_ex, 'done', v_done, 'state', v_state);
      v_prev := v_prev and v_done;
    end if;
  end loop;

  return jsonb_build_object(
    'ok', true,
    'owned', (v_acc.status = 'active' and (v_acc.expires_at is null or v_acc.expires_at > now())),
    'access', to_jsonb(v_acc),
    'bundle', to_jsonb(v_b),
    'rows', v_rows);
end $$;

-- ---------- الأدمن ----------
create or replace function public.admin_set_bundle_access(p_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v public.bundle_access;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'admin'); end if;
  if p_status not in ('pending','active','suspended') then
    return jsonb_build_object('ok', false, 'error', 'status');
  end if;
  update public.bundle_access set
    status = p_status,
    activated_at = case when p_status = 'active' then coalesce(activated_at, now()) else activated_at end,
    expires_at = case when p_status = 'active' and expires_at is null then now() + interval '180 days' else expires_at end
  where id = p_id returning * into v;
  return jsonb_build_object('ok', true, 'id', v.id, 'status', v.status);
end $$;

create or replace function public.admin_set_lesson_access(p_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare v public.lesson_access;
begin
  if not public.is_admin() then return jsonb_build_object('ok', false, 'error', 'admin'); end if;
  if p_status not in ('pending','active','suspended') then
    return jsonb_build_object('ok', false, 'error', 'status');
  end if;
  update public.lesson_access set
    status = p_status,
    activated_at = case when p_status = 'active' then coalesce(activated_at, now()) else activated_at end
  where id = p_id returning * into v;
  return jsonb_build_object('ok', true, 'id', v.id, 'status', v.status);
end $$;

grant execute on function public.bundle_course_unlocked(uuid, uuid, uuid) to authenticated;
grant execute on function public.bundle_gate_ok(uuid) to authenticated;
grant execute on function public.has_lesson_access(uuid) to authenticated;
grant execute on function public.my_bundle_path(uuid) to authenticated;
grant execute on function public.admin_set_bundle_access(uuid, text) to authenticated;
grant execute on function public.admin_set_lesson_access(uuid, text) to authenticated;

-- ---------- الحماية ----------
alter table public.bundles enable row level security;
alter table public.bundle_access enable row level security;
alter table public.lesson_access enable row level security;

drop policy if exists bundles_read on public.bundles;
create policy bundles_read on public.bundles
  for select to anon, authenticated
  using (active or public.is_admin());

drop policy if exists bundles_admin_write on public.bundles;
create policy bundles_admin_write on public.bundles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists bundle_access_own on public.bundle_access;
create policy bundle_access_own on public.bundle_access
  for select to authenticated
  using (student_id = auth.uid() or public.is_admin());

drop policy if exists bundle_access_request on public.bundle_access;
create policy bundle_access_request on public.bundle_access
  for insert to authenticated
  with check (student_id = auth.uid() and status = 'pending');

drop policy if exists bundle_access_update_own on public.bundle_access;
create policy bundle_access_update_own on public.bundle_access
  for update to authenticated
  using (student_id = auth.uid() and status = 'pending')
  with check (student_id = auth.uid() and status = 'pending');

drop policy if exists bundle_access_admin on public.bundle_access;
create policy bundle_access_admin on public.bundle_access
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists lesson_access_own on public.lesson_access;
create policy lesson_access_own on public.lesson_access
  for select to authenticated
  using (student_id = auth.uid() or public.is_admin());

drop policy if exists lesson_access_request on public.lesson_access;
create policy lesson_access_request on public.lesson_access
  for insert to authenticated
  with check (student_id = auth.uid() and status = 'pending');

drop policy if exists lesson_access_update_own on public.lesson_access;
create policy lesson_access_update_own on public.lesson_access
  for update to authenticated
  using (student_id = auth.uid() and status = 'pending')
  with check (student_id = auth.uid() and status = 'pending');

drop policy if exists lesson_access_admin on public.lesson_access;
create policy lesson_access_admin on public.lesson_access
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- الفيديوهات وعناصر الدرس بقت محروسة ببوابة الباقة كمان
drop policy if exists "media: مجاني أو مشترك أو أدمن" on public.lesson_media;
create policy "media: مجاني أو مشترك أو أدمن" on public.lesson_media
  for select to authenticated
  using (public.bundle_gate_ok(lesson_id));

drop policy if exists "items: مجاني أو مشترك أو أدمن" on public.lesson_items;
create policy "items: مجاني أو مشترك أو أدمن" on public.lesson_items
  for select to authenticated
  using (public.bundle_gate_ok(lesson_id));

-- ============================================================
-- ١٢) صلاحيات الأدمن المتعددة (admin_scopes)
-- ============================================================
-- كل أدمن معاه مجموعة صلاحيات (مش صلاحية واحدة):
--   full      = كل حاجة (سلوك الأدمن الحالي بالحرف)
--   content   = الكورسات والدروس والباقات ومحتوى الموقع
--   students  = الطلاب والاشتراكات والمدفوعات
--   codes     = أكواد الطلاب وأكواد السنتر
--   grading   = تصحيح الامتحانات والواجبات
-- ملحوظة: is_admin() لسه زي ما هي (توافق خلفي). has_scope() هي اللي
-- بتستخدمها السياسات الجديدة عشان تمنع الأدمن المحدود من بره واجهته كمان.

alter table public.profiles
  add column if not exists admin_scopes text[] not null default '{}';

-- أي أدمن موجود دلوقتي بياخد كل الصلاحيات (مايفقدش أي حاجة)
update public.profiles
   set admin_scopes = '{full}'
 where role = 'admin'
   and (admin_scopes is null or admin_scopes = '{}');

create or replace function public.has_scope(perm text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and ('full' = any(p.admin_scopes) or perm = any(p.admin_scopes))
  );
$$;

create or replace function public.is_full_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and 'full' = any(p.admin_scopes)
  );
$$;

-- قائمة المستخدمين للأدمن الكامل بس (بحث بالاسم أو الإيميل أو الموبايل)
create or replace function public.admin_users(q text default '')
returns table (id uuid, email text, full_name text, phone text, role text, admin_scopes text[], created_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.email, p.full_name, p.phone, p.role, p.admin_scopes, p.created_at
    from public.profiles p
   where public.is_full_admin()
     and (coalesce(q, '') = ''
          or p.full_name ilike '%' || q || '%'
          or p.email ilike '%' || q || '%'
          or p.phone ilike '%' || q || '%')
   order by p.created_at desc
   limit 200;
$$;

-- تعيين صلاحيات أدمن (أو رجوعه طالب لو المصفوفة فاضية)
create or replace function public.admin_set_scopes(p_user uuid, p_scopes text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean text[];
begin
  if not public.is_full_admin() then
    raise exception 'مش مسموح';
  end if;

  select coalesce(array_agg(distinct s), '{}')
    into clean
    from unnest(coalesce(p_scopes, '{}')) s
   where s in ('full', 'content', 'students', 'codes', 'grading', 'support');

  -- ماينفعش نشيل آخر أدمن كامل
  if not ('full' = any(clean)) and exists (
       select 1 from public.profiles p
        where p.id = p_user and 'full' = any(p.admin_scopes)
     ) and (
       select count(*) from public.profiles p
        where p.role = 'admin' and 'full' = any(p.admin_scopes)
     ) <= 1 then
    raise exception 'لازم يفضل أدمن كامل واحد على الأقل';
  end if;

  if array_length(clean, 1) is null then
    update public.profiles
       set role = 'student', admin_scopes = '{}'
     where id = p_user;
  else
    update public.profiles
       set role = 'admin', admin_scopes = clean
     where id = p_user;
  end if;
end;
$$;

grant execute on function public.has_scope(text) to authenticated;
grant execute on function public.is_full_admin() to authenticated;
grant execute on function public.admin_users(text) to authenticated;
grant execute on function public.admin_set_scopes(uuid, text[]) to authenticated;

-- ============================================================
-- ١٣) فرض الصلاحيات على سياسات RLS
-- ============================================================
-- كل سياسة أدمن بقت بتسأل has_scope('...') بدل is_admin().
-- صاحب «أدمن كامل» (full) بيعدّي من كلهم زي الأول بالحرف.
-- باقي السياسات (اللي للطالب نفسه) زي ما هي.
drop policy if exists "profile: الأدمن يدير الكل" on public.profiles;
create policy "profile: الأدمن يدير الكل" on public.profiles
  for all to authenticated
  using (public.has_scope('students'))
  with check (public.has_scope('students'));
drop policy if exists "courses: الأدمن يكتب" on public.courses;
create policy "courses: الأدمن يكتب" on public.courses
  for all to authenticated
  using (public.has_scope('content'))
  with check (public.has_scope('content'));
drop policy if exists "lessons: الأدمن يكتب" on public.lessons;
create policy "lessons: الأدمن يكتب" on public.lessons
  for all to authenticated
  using (public.has_scope('content'))
  with check (public.has_scope('content'));
drop policy if exists "media: الأدمن يكتب" on public.lesson_media;
create policy "media: الأدمن يكتب" on public.lesson_media
  for all to authenticated
  using (public.has_scope('content'))
  with check (public.has_scope('content'));
drop policy if exists "items: الأدمن يكتب" on public.lesson_items;
create policy "items: الأدمن يكتب" on public.lesson_items
  for all to authenticated
  using (public.has_scope('content'))
  with check (public.has_scope('content'));
drop policy if exists "content: الأدمن يكتب" on public.site_content;
create policy "content: الأدمن يكتب" on public.site_content
  for all to authenticated
  using (public.has_scope('content'))
  with check (public.has_scope('content'));
drop policy if exists bundles_admin_write on public.bundles;
create policy bundles_admin_write on public.bundles
  for all to authenticated
  using (public.has_scope('content'))
  with check (public.has_scope('content'));
drop policy if exists "subs: الأدمن يدير" on public.subscriptions;
create policy "subs: الأدمن يدير" on public.subscriptions
  for all to authenticated
  using (public.has_scope('students'))
  with check (public.has_scope('students'));
drop policy if exists "payments: الأدمن يدير" on public.payments;
create policy "payments: الأدمن يدير" on public.payments
  for all to authenticated
  using (public.has_scope('students'))
  with check (public.has_scope('students'));
drop policy if exists bundle_access_admin on public.bundle_access;
create policy bundle_access_admin on public.bundle_access
  for all to authenticated
  using (public.has_scope('students'))
  with check (public.has_scope('students'));
drop policy if exists lesson_access_admin on public.lesson_access;
create policy lesson_access_admin on public.lesson_access
  for all to authenticated
  using (public.has_scope('students'))
  with check (public.has_scope('students'));
drop policy if exists "codes: الأدمن يدير" on public.access_codes;
create policy "codes: الأدمن يدير" on public.access_codes
  for all to authenticated
  using (public.has_scope('codes'))
  with check (public.has_scope('codes'));
drop policy if exists "redemptions: الأدمن" on public.code_redemptions;
create policy "redemptions: الأدمن" on public.code_redemptions
  for all to authenticated
  using (public.has_scope('codes'))
  with check (public.has_scope('codes'));
drop policy if exists student_codes_admin_write on public.student_codes;
create policy student_codes_admin_write on public.student_codes
  for all to authenticated
  using (public.has_scope('codes'))
  with check (public.has_scope('codes'));
drop policy if exists code_devices_admin_write on public.code_devices;
create policy code_devices_admin_write on public.code_devices
  for all to authenticated
  using (public.has_scope('codes'))
  with check (public.has_scope('codes'));
drop policy if exists progress_admin_all on public.student_progress;
create policy progress_admin_all on public.student_progress
  for all to authenticated
  using (public.has_scope('grading'))
  with check (public.has_scope('grading'));

-- القراءة: الأدمن المحدود يشوف بس اللي في تخصصه
drop policy if exists "courses: المنشور للجميع" on public.courses;
create policy "courses: المنشور للجميع" on public.courses
  for select to anon, authenticated
  using (is_published or public.has_scope('content'));

drop policy if exists "media: مجاني أو مشترك أو أدمن" on public.lesson_media;
create policy "media: مجاني أو مشترك أو أدمن" on public.lesson_media
  for select to authenticated
  using (
    public.has_scope('content')
    or exists (
      select 1 from public.lessons l
      join public.courses c on c.id = l.course_id
      where l.id = lesson_id
        and c.is_published
        and (l.is_free or public.has_active_sub(l.course_id))
    )
  );

drop policy if exists "items: مجاني أو مشترك أو أدمن" on public.lesson_items;
create policy "items: مجاني أو مشترك أو أدمن" on public.lesson_items
  for select to authenticated
  using (public.bundle_gate_ok(lesson_id) or public.has_scope('content'));

drop policy if exists "subs: اشتراكي أو أدمن" on public.subscriptions;
create policy "subs: اشتراكي أو أدمن" on public.subscriptions
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('students'));

drop policy if exists "payments: مدفوعاتي أو أدمن" on public.payments;
create policy "payments: مدفوعاتي أو أدمن" on public.payments
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('students'));

drop policy if exists bundle_access_own on public.bundle_access;
create policy bundle_access_own on public.bundle_access
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('students'));

drop policy if exists lesson_access_own on public.lesson_access;
create policy lesson_access_own on public.lesson_access
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('students'));

drop policy if exists bundles_read on public.bundles;
create policy bundles_read on public.bundles
  for select to anon, authenticated
  using (active or public.has_scope('content'));

drop policy if exists student_codes_own on public.student_codes;
create policy student_codes_own on public.student_codes
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('codes'));

drop policy if exists code_devices_own on public.code_devices;
create policy code_devices_own on public.code_devices
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('codes'));


-- ============================================================
-- ١٤) شات الدعم
-- ============================================================
create table if not exists public.support_threads (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid references public.profiles(id) on delete cascade,
  name         text,
  phone        text,
  problem      text,
  status       text not null default 'open' check (status in ('open','closed')),
  admin_unread int not null default 0,
  student_unread int not null default 0,
  created_at   timestamptz not null default now(),
  last_at      timestamptz not null default now()
);

create table if not exists public.support_messages (
  id         uuid primary key default gen_random_uuid(),
  thread_id  uuid not null references public.support_threads(id) on delete cascade,
  from_admin boolean not null default false,
  body       text not null,
  created_at timestamptz not null default now()
);

alter table public.support_threads  enable row level security;
alter table public.support_messages enable row level security;

grant select, insert, update on public.support_threads  to authenticated;
grant select, insert on public.support_messages to authenticated;

-- الطالب: محادثته بس
drop policy if exists support_thread_own on public.support_threads;
create policy support_thread_own on public.support_threads
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('support'));

drop policy if exists support_thread_start on public.support_threads;
create policy support_thread_start on public.support_threads
  for insert to authenticated
  with check (student_id = auth.uid());

drop policy if exists support_thread_update_own on public.support_threads;
create policy support_thread_update_own on public.support_threads
  for update to authenticated
  using (student_id = auth.uid() or public.has_scope('support'))
  with check (student_id = auth.uid() or public.has_scope('support'));

drop policy if exists support_msg_own on public.support_messages;
create policy support_msg_own on public.support_messages
  for select to authenticated
  using (
    public.has_scope('support')
    or exists (select 1 from public.support_threads t where t.id = thread_id and t.student_id = auth.uid())
  );

drop policy if exists support_msg_insert on public.support_messages;
create policy support_msg_insert on public.support_messages
  for insert to authenticated
  with check (
    public.has_scope('support')
    or exists (select 1 from public.support_threads t where t.id = thread_id and t.student_id = auth.uid())
  );

-- ============================================================
-- ١٥) تصاريح الجداول الجديدة (كانت ناقصة → permission denied)
-- ============================================================
grant select on public.bundles to anon, authenticated;
grant insert, update, delete on public.bundles to authenticated;
grant select, insert, update, delete on public.bundle_access to authenticated;
grant select, insert, update, delete on public.lesson_access to authenticated;
grant select on public.lesson_items to authenticated;
grant insert, update, delete on public.lesson_items to authenticated;
grant select on public.student_codes, public.code_devices, public.student_progress to authenticated;
grant insert, update on public.student_progress to authenticated;
grant insert, update, delete on public.student_codes, public.code_devices to authenticated;

-- ---------------------------------------------------------------------
-- ---------------------------------------------------------------------
--  §16  الامتحان الشامل للباقة (اختياري — ترم أو شهر، وممكن يتباع لوحده)
-- ---------------------------------------------------------------------
--  ملف إضافي — ينفع تشغّله لوحده على قاعدة البيانات الموجودة.
--  • صف واحد لكل باقة (bundle_exams). لو مفيش صف = الباقة مالهاش امتحان شامل.
--  • ممكن يتباع لوحده (sell_alone) بسعر خاص بيه (exam_access).
-- =====================================================================

create table if not exists public.bundle_exams (
  bundle_id  uuid primary key references public.bundles(id) on delete cascade,
  title      text not null default 'الامتحان الشامل',
  questions  jsonb not null default '[]'::jsonb,
  active     boolean not null default true,
  price      numeric(10,2) not null default 0,
  sell_alone boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.bundle_exams add column if not exists price      numeric(10,2) not null default 0;
alter table public.bundle_exams add column if not exists sell_alone boolean not null default false;

-- طلب شراء الامتحان لوحده
create table if not exists public.exam_access (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles(id) on delete cascade,
  bundle_id    uuid not null references public.bundles(id) on delete cascade,
  status       text not null default 'pending' check (status in ('pending','active','suspended')),
  amount       numeric(10,2) not null default 0,
  source       text not null default 'cash',
  sender_phone text,
  receipt_path text,
  note         text,
  started_at   timestamptz not null default now(),
  activated_at timestamptz,
  expires_at   timestamptz,
  unique (student_id, bundle_id)
);
create index if not exists exam_access_student_idx on public.exam_access(student_id);
create index if not exists exam_access_bundle_idx  on public.exam_access(bundle_id);

-- صاحب الباقة المفعّلة (أو الأدمن)
create or replace function public.has_active_bundle(p_bundle uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.is_admin() or exists (
    select 1 from public.bundle_access ba
    where ba.student_id = auth.uid()
      and ba.bundle_id = p_bundle
      and ba.status = 'active'
      and (ba.expires_at is null or ba.expires_at > now())
  );
$$;
grant execute on function public.has_active_bundle(uuid) to anon, authenticated;

-- مين يقدر يقرا أسئلة الامتحان: صاحب الباقة أو اللي اشترى الامتحان لوحده أو الأدمن
create or replace function public.has_exam_access(p_bundle uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.has_active_bundle(p_bundle) or exists (
    select 1 from public.exam_access ea
    where ea.student_id = auth.uid()
      and ea.bundle_id = p_bundle
      and ea.status = 'active'
      and (ea.expires_at is null or ea.expires_at > now())
  );
$$;
grant execute on function public.has_exam_access(uuid) to anon, authenticated;

alter table public.bundle_exams enable row level security;
alter table public.exam_access  enable row level security;

drop policy if exists bundle_exams_admin on public.bundle_exams;
create policy bundle_exams_admin on public.bundle_exams for all
  using (public.has_scope('content')) with check (public.has_scope('content'));

drop policy if exists bundle_exams_student on public.bundle_exams;
create policy bundle_exams_student on public.bundle_exams for select
  using (public.has_exam_access(bundle_id));

drop policy if exists exam_access_own on public.exam_access;
create policy exam_access_own on public.exam_access for select to authenticated
  using (student_id = auth.uid() or public.has_scope('students'));

drop policy if exists exam_access_request on public.exam_access;
create policy exam_access_request on public.exam_access for insert to authenticated
  with check (student_id = auth.uid() and status = 'pending');

drop policy if exists exam_access_update_own on public.exam_access;
create policy exam_access_update_own on public.exam_access for update to authenticated
  using (student_id = auth.uid() and status = 'pending')
  with check (student_id = auth.uid() and status = 'pending');

drop policy if exists exam_access_admin on public.exam_access;
create policy exam_access_admin on public.exam_access for all to authenticated
  using (public.has_scope('students')) with check (public.has_scope('students'));

-- وجود الامتحان وعنوانه وعدده لأي حد — من غير الأسئلة
create or replace function public.bundle_exam_info(p_bundle uuid)
returns table(title text, qcount int, price numeric, sell_alone boolean)
language sql stable security definer set search_path = public
as $$
  select e.title, coalesce(jsonb_array_length(e.questions), 0), e.price, e.sell_alone
  from public.bundle_exams e
  where e.bundle_id = p_bundle and e.active;
$$;
grant execute on function public.bundle_exam_info(uuid) to anon, authenticated;

-- الامتحانات اللي بتتباع لوحدها (صفحة باقة الحصة)
create or replace function public.exam_products()
returns table(bundle_id uuid, title text, price numeric, qcount int,
              bundle_title text, grade text, stage text)
language sql stable security definer set search_path = public
as $$
  select e.bundle_id, e.title, e.price,
         coalesce(jsonb_array_length(e.questions), 0),
         b.title, b.grade, b.stage
  from public.bundle_exams e
  join public.bundles b on b.id = e.bundle_id
  where e.active and e.sell_alone and b.active
  order by b.sort, e.title;
$$;
grant execute on function public.exam_products() to anon, authenticated;

-- تفعيل/إيقاف طلب امتحان من لوحة التحكم
create or replace function public.admin_set_exam_access(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = public
as $$
declare v public.exam_access;
begin
  if not public.has_scope('students') then raise exception 'not allowed'; end if;
  update public.exam_access set
    status = p_status,
    activated_at = case when p_status = 'active' then now() else activated_at end
  where id = p_id returning * into v;
  if v.id is null then raise exception 'not found'; end if;
end;
$$;
grant execute on function public.admin_set_exam_access(uuid, text) to authenticated;

-- لازم GRANT صريح — الـRLS لوحدها مش كفاية (بترجع 42501 permission denied)
grant select, insert, update, delete on public.bundle_exams to authenticated;
grant select, insert, update, delete on public.exam_access  to authenticated;

-- ---------------------------------------------------------------------
--  §17  صفحات المحاضرة (زي «29/186») + ملاحظات الكورس («خلّ بالك:»)
-- ---------------------------------------------------------------------
alter table public.lessons add column if not exists pages text;
alter table public.courses add column if not exists notes text;

-- ---------------------------------------------------------------------
--  §18  المرحلة الدراسية للطالب: بتتحدد وقت التسجيل، والطالب بيشوف كورسات
--        مرحلته بس — الفلترة في قاعدة البيانات نفسها مش في الواجهة بس.
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists stage text;

create or replace function public.my_stage()
returns text
language sql stable security definer set search_path = public
as $$
  select nullif(p.stage, '') from public.profiles p where p.id = auth.uid();
$$;
grant execute on function public.my_stage() to anon, authenticated;

-- الكورسات: الزائر يشوف الكل، الطالب يشوف مرحلته، الأدمن يشوف الكل
drop policy if exists "courses: المنشور للجميع" on public.courses;
create policy "courses: المنشور للجميع" on public.courses
  for select to anon, authenticated
  using (
    (is_published or public.has_scope('content'))
    and (
      auth.uid() is null
      or public.has_scope('content')
      or public.my_stage() is null
      or stage is null
      or stage = public.my_stage()
    )
  );

-- الأدمن الكامل يغيّر مرحلة أي طالب
create or replace function public.admin_set_stage(p_user uuid, p_stage text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_full_admin() then raise exception 'not allowed'; end if;
  if p_stage is not null and p_stage <> '' and p_stage not in ('primary','prep','secondary') then
    raise exception 'bad stage';
  end if;
  update public.profiles set stage = nullif(p_stage, '') where id = p_user;
end;
$$;
grant execute on function public.admin_set_stage(uuid, text) to authenticated;
