-- =====================================================================
--  ترقية v9 — شغّل الملف ده مرة واحدة في Supabase → SQL Editor
-- =====================================================================
--  الترتيب مهم، والأقسام مرقّمة. الملف آمن لو اتنفّذ أكتر من مرة.
--
--   ١) رقم ولي الأمر على حساب الطالب
--   ٢) نوع الامتحان والقفل والمدة
--   ٣) صفحات الأدمن
--   ٤) دعم الطلاب / المحتوى العلمي
--
--  ملاحظة: تخصص «المحتوى العلمي» للأدمن مالوش DDL — الأعمدة موجودة
--  (profiles.admin_scopes نص حر)، بتفعّله من لوحة التحكم → المستخدمين.
-- =====================================================================


-- =====================================================================
--  ١) رقم ولي الأمر
-- =====================================================================

alter table public.profiles add column if not exists parent_phone text;

-- الطالب يقدر يعدّل رقم ولي أمره (العمود ده بس، مع بياناته الأساسية)
grant update (full_name, phone, parent_phone) on public.profiles to authenticated;

-- التسجيل بيكتب الرقم على البروفايل على طول
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, parent_phone, stage)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    nullif(new.raw_user_meta_data->>'phone', ''),
    nullif(regexp_replace(coalesce(new.raw_user_meta_data->>'parent_phone', ''), '\D', '', 'g'), ''),
    nullif(new.raw_user_meta_data->>'stage', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ولي الأمر بيكتب رقمه ويشوف متابعة ابنه — من غير حساب
create or replace function public.parent_summary_by_phone(p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_p      public.profiles%rowtype;
  v_tok    text;
begin
  if v_digits = '' then
    return jsonb_build_object('ok', false, 'reason', 'phone');
  end if;

  select * into v_p
    from public.profiles
   where regexp_replace(coalesce(parent_phone, ''), '\D', '', 'g') = v_digits
   order by created_at desc nulls last
   limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'reason', 'no_student');
  end if;

  v_tok := v_p.parent_token;
  if v_tok is null or v_tok = '' then
    loop
      v_tok := 'p-' || substr(md5(random()::text), 1, 8);
      exit when not exists (select 1 from public.profiles where parent_token = v_tok);
    end loop;
    update public.profiles set parent_token = v_tok where id = v_p.id;
  end if;

  return public.parent_summary(v_tok);
end;
$$;

grant execute on function public.parent_summary_by_phone(text) to anon, authenticated;


-- =====================================================================
--  ٢) نوع الامتحان: حصة / شامل + القفل بعد كام يوم
-- =====================================================================

alter table public.exams add column if not exists kind text not null default 'lesson';
alter table public.exams add column if not exists close_after_days int;
alter table public.exams add column if not exists published_at timestamptz;

alter table public.exams drop constraint if exists exams_kind_chk;
alter table public.exams add constraint exams_kind_chk check (kind in ('lesson','final'));

-- أول ما الامتحان يتنشر بنسجّل وقت النشر (القفل بيتحسب منه)
create or replace function public.exams_touch_published()
returns trigger language plpgsql as $$
begin
  if new.status = 'published' and (old.status is distinct from 'published') and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;

drop trigger if exists exams_published_at on public.exams;
create trigger exams_published_at
  before update on public.exams
  for each row execute function public.exams_touch_published();

-- تاريخ القفل لأي امتحان (null = مفتوح)
create or replace function public.exam_closes_at(p_exam uuid)
returns timestamptz language sql stable security definer set search_path = public as $$
  select case
           when e.kind = 'final' and coalesce(e.close_after_days, 0) > 0 and e.published_at is not null
             then e.published_at + (e.close_after_days || ' days')::interval
           else null
         end
    from public.exams e where e.id = p_exam;
$$;
grant execute on function public.exam_closes_at(uuid) to anon, authenticated;

-- معلومات الامتحان للطالب — بقت بترجّع النوع والقفل
create or replace function public.exam_info(p_exam uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select to_jsonb(x) from (
    select e.id, e.title, e.description, e.stage, e.grade, e.bundle_id, e.duration_minutes,
           e.total_mark, e.pass_mark, e.status, e.price, e.sell_alone, e.scope_flags,
           e.kind, e.close_after_days, e.published_at,
           public.exam_closes_at(e.id) as closes_at,
           (public.exam_closes_at(e.id) is not null and now() > public.exam_closes_at(e.id)) as is_closed,
           (select count(*) from public.exam_questions q where q.exam_id = e.id) as qcount,
           (select coalesce(sum(q.mark),0) from public.exam_questions q where q.exam_id = e.id) as marks_sum,
           (select count(*) from public.exam_questions q where q.exam_id = e.id and q.kind = 'essay') as essay_count,
           public.exam_can_see(e.id) as can_open
    from public.exams e where e.id = p_exam
  ) x;
$$;

-- بدء محاولة — بترفض الدخول بعد القفل
create or replace function public.exam_start(p_exam uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_exam public.exams; v_att public.exam_attempts; v_qs jsonb;
begin
  if auth.uid() is null then raise exception 'سجّل دخول الأول'; end if;
  select * into v_exam from public.exams where id = p_exam;
  if not found then raise exception 'الامتحان مش موجود'; end if;
  if v_exam.status <> 'published' and not public.has_scope('content') then
    raise exception 'الامتحان مش مفتوح دلوقتي';
  end if;
  if not public.exam_can_see(p_exam) then
    raise exception 'الامتحان ده مش متاح على حسابك';
  end if;

  select * into v_att from public.exam_attempts where exam_id = p_exam and student_id = auth.uid();
  if found and v_att.status <> 'in_progress' then
    raise exception 'سلّمت الامتحان قبل كده';
  end if;

  /* القفل: لو الامتحان شامل وعدّى تاريخ القفل ومفيش محاولة — ممنوع الدخول */
  if not found and public.exam_closes_at(p_exam) is not null and now() > public.exam_closes_at(p_exam) then
    raise exception 'الامتحان قفل';
  end if;

  if not found then
    insert into public.exam_attempts (exam_id, student_id, expires_at)
    values (p_exam, auth.uid(), now() + (v_exam.duration_minutes || ' minutes')::interval)
    returning * into v_att;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', q.id, 'kind', q.kind, 'body', q.body, 'options', q.options, 'mark', q.mark, 'sort', q.sort
         ) order by q.sort, q.id), '[]'::jsonb)
    into v_qs
  from public.exam_questions q where q.exam_id = p_exam;

  return jsonb_build_object('attempt', to_jsonb(v_att), 'questions', v_qs);
end;
$$;


-- =====================================================================
--  ٣) صفحات الأدمن
-- =====================================================================

create table if not exists public.site_pages (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  title        text not null,
  subtitle     text,
  body_html    text not null default '',
  in_nav       boolean not null default true,
  is_published boolean not null default true,
  sort         int not null default 100,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.site_pages enable row level security;

grant select on public.site_pages to anon, authenticated;
grant insert, update, delete on public.site_pages to authenticated;

drop policy if exists "pages: قراءة المنشور للكل" on public.site_pages;
create policy "pages: قراءة المنشور للكل" on public.site_pages
  for select using (is_published = true or public.is_admin());

drop policy if exists "pages: الأدمن بس يعدّل" on public.site_pages;
create policy "pages: الأدمن بس يعدّل" on public.site_pages
  for all to authenticated
  using (public.has_scope('content') or public.is_admin())
  with check (public.has_scope('content') or public.is_admin());


-- =====================================================================
--  ٤) دعم الطلاب / المحتوى العلمي
-- =====================================================================

create table if not exists public.science_questions (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.profiles(id) on delete cascade,
  student_name  text,
  course_id     uuid references public.courses(id) on delete set null,
  course_title  text,
  item_kind     text not null default 'lesson' check (item_kind in ('lesson','homework','exam')),
  item_title    text,
  body          text,
  image_url     text,
  voice_url     text,
  status        text not null default 'waiting' check (status in ('waiting','answered')),
  forwarded     boolean not null default false,
  created_at    timestamptz not null default now(),
  answered_at   timestamptz
);
create index if not exists science_q_student_idx on public.science_questions(student_id);
create index if not exists science_q_status_idx  on public.science_questions(status, created_at);

create table if not exists public.science_messages (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.science_questions(id) on delete cascade,
  author_id   uuid,
  author_role text not null default 'student' check (author_role in ('student','team','teacher')),
  author_name text,
  body        text,
  image_url   text,
  voice_url   text,
  created_at  timestamptz not null default now()
);
create index if not exists science_m_q_idx on public.science_messages(question_id, created_at);

create table if not exists public.science_faq (
  id            uuid primary key default gen_random_uuid(),
  question_id   uuid references public.science_questions(id) on delete set null,
  question_text text not null,
  answer_text   text not null,
  published     boolean not null default true,
  sort          int not null default 100,
  created_at    timestamptz not null default now()
);

alter table public.science_questions enable row level security;
alter table public.science_messages  enable row level security;
alter table public.science_faq       enable row level security;

grant select, insert, update on public.science_questions to authenticated;
grant select, insert, update on public.science_messages  to authenticated;
grant select on public.science_faq to anon, authenticated;
grant insert, update, delete on public.science_faq to authenticated;

-- السؤال: صاحبه أو فريق المحتوى العلمي بس
drop policy if exists "science q: صاحبه أو الفريق" on public.science_questions;
create policy "science q: صاحبه أو الفريق" on public.science_questions
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('science'));

drop policy if exists "science q: الطالب يسأل" on public.science_questions;
create policy "science q: الطالب يسأل" on public.science_questions
  for insert to authenticated
  with check (student_id = auth.uid());

drop policy if exists "science q: الفريق يعدّل" on public.science_questions;
create policy "science q: الفريق يعدّل" on public.science_questions
  for update to authenticated
  using (public.has_scope('science'))
  with check (public.has_scope('science'));

-- الرسائل: طرفي المحادثة بس
drop policy if exists "science m: طرفي المحادثة" on public.science_messages;
create policy "science m: طرفي المحادثة" on public.science_messages
  for select to authenticated
  using (
    public.has_scope('science')
    or exists (select 1 from public.science_questions q where q.id = question_id and q.student_id = auth.uid())
  );

drop policy if exists "science m: الطالب يكتب" on public.science_messages;
create policy "science m: الطالب يكتب" on public.science_messages
  for insert to authenticated
  with check (
    public.has_scope('science')
    or (author_role = 'student' and exists (
      select 1 from public.science_questions q where q.id = question_id and q.student_id = auth.uid()))
  );

-- الأسئلة الشائعة: الكل يقرا المنشور، والفريق بس يكتب
drop policy if exists "science faq: قراءة" on public.science_faq;
create policy "science faq: قراءة" on public.science_faq
  for select using (published = true or public.has_scope('science'));

drop policy if exists "science faq: الفريق" on public.science_faq;
create policy "science faq: الفريق" on public.science_faq
  for all to authenticated
  using (public.has_scope('science'))
  with check (public.has_scope('science'));

-- رفع الصور والرسائل الصوتية بتاعة الأسئلة (باكِت media)
drop policy if exists "media: رفع أسئلة علمية" on storage.objects;
create policy "media: رفع أسئلة علمية" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = 'science');

drop policy if exists "media: قراءة أسئلة علمية" on storage.objects;
create policy "media: قراءة أسئلة علمية" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = 'science');


-- =====================================================================
--  خلص — مفيش خطوة تانية غير إنك تفتح لوحة التحكم → المستخدمين
--  وتدّي حساب فريق المحتوى العلمي تخصص «المحتوى العلمي».
-- =====================================================================
