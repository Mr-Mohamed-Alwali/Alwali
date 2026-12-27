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
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'phone', '')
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
--  بعد التشغيل: خُد الـ URL والـ anon key من Project Settings → API
--  والصقهم في assets/js/config.js
-- =====================================================================
