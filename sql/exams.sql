-- =====================================================================
--  الامتحانات — كيان مستقل عن الكورس
--  الأدمن بيعمل امتحان، بيحط أسئلته (وكل سؤال ليه درجته)، والدرجة الكلية
--  بتتحسب أوتوماتيك = مجموع درجات الأسئلة. درجة النجاح بيكتبها الأدمن.
--  الطالب ليه محاولة واحدة بس.
--  التصحيح: الموضوعي أوتوماتيك على السيرفر، والمقالي بيتصحح يدوي من الأدمن
--  (دالة exam_grade). لحد ما كل المقالي تتصحح، الطالب بيشوف «جاري تصحيح الامتحان».
--  التشغيل: شغّل الملف ده مرة واحدة في SQL Editor (آمن لو اتنفّذ أكتر من مرة).
-- =====================================================================

create table if not exists public.exams (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  description      text,
  stage            text,
  grade            text,
  bundle_id        uuid references public.bundles(id) on delete set null,
  duration_minutes int not null default 30,
  total_mark       numeric(6,2) not null default 0,   -- بتتحسب أوتوماتيك من درجات الأسئلة
  pass_mark        numeric(6,2) not null default 0,
  status           text not null default 'draft' check (status in ('draft','published','closed')),
  scope_flags      text[] not null default '{}'::text[],  -- single / month / term
  cover_url        text,                                  -- صورة غلاف الكارت
  price            numeric(10,2) not null default 0,
  sell_alone       boolean not null default false,
  sort             int not null default 100,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.exam_questions (
  id       uuid primary key default gen_random_uuid(),
  exam_id  uuid not null references public.exams(id) on delete cascade,
  kind     text not null default 'mcq' check (kind in ('mcq','tf','essay')),
  body     text not null,
  options  jsonb not null default '[]'::jsonb,
  mark     numeric(6,2) not null default 1,
  sort     int not null default 100
);

-- الإجابة الصح — للأدمن بس
create table if not exists public.exam_keys (
  question_id uuid primary key references public.exam_questions(id) on delete cascade,
  exam_id     uuid not null references public.exams(id) on delete cascade,
  answer      jsonb
);

create table if not exists public.exam_attempts (
  id           uuid primary key default gen_random_uuid(),
  exam_id      uuid not null references public.exams(id) on delete cascade,
  student_id   uuid not null references public.profiles(id) on delete cascade,
  started_at   timestamptz not null default now(),
  expires_at   timestamptz,
  submitted_at timestamptz,
  answers      jsonb not null default '{}'::jsonb,
  auto_mark    numeric(6,2),                              -- درجة الأسئلة الموضوعية
  essay_marks  jsonb not null default '{}'::jsonb,        -- درجة كل سؤال مقالي (question_id -> mark)
  essay_mark   numeric(6,2) not null default 0,           -- مجموع درجات المقالي
  final_mark   numeric(6,2),                              -- الدرجة النهائية بعد التصحيح
  status       text not null default 'in_progress' check (status in ('in_progress','submitted','graded')),
  graded_at    timestamptz,
  graded_by    uuid,
  unique (student_id, exam_id)          -- محاولة واحدة لكل طالب
);

alter table public.exams add column if not exists scope_flags text[] not null default '{}'::text[];
alter table public.exams add column if not exists cover_url text;
alter table public.exams drop constraint if exists exams_scope_flags_chk;
alter table public.exams add constraint exams_scope_flags_chk
  check (scope_flags <@ array['single','month','term']::text[]);

-- ترقية آمنة لو الجداول كانت اتعملت بنسخة أقدم
alter table public.exam_attempts add column if not exists essay_marks jsonb not null default '{}'::jsonb;
alter table public.exam_attempts add column if not exists essay_mark  numeric(6,2) not null default 0;
alter table public.exam_attempts add column if not exists final_mark  numeric(6,2);
alter table public.exam_attempts add column if not exists graded_at   timestamptz;
alter table public.exam_attempts add column if not exists graded_by   uuid;
alter table public.exam_attempts drop constraint if exists exam_attempts_status_check;
alter table public.exam_attempts add constraint exam_attempts_status_check
  check (status in ('in_progress','submitted','graded'));

-- ملكية الطالب للامتحان لما ينزل «منفرد» (بيتفعّل من لوحة التحكم)
create table if not exists public.exam_entitlements (
  student_id   uuid not null references public.profiles(id) on delete cascade,
  exam_id      uuid not null references public.exams(id) on delete cascade,
  status       text not null default 'active' check (status in ('pending','active','revoked')),
  started_at   timestamptz not null default now(),
  activated_at timestamptz,
  expires_at   timestamptz,
  primary key (student_id, exam_id)
);

alter table public.exam_entitlements enable row level security;
drop policy if exists exam_ent_own on public.exam_entitlements;
create policy exam_ent_own on public.exam_entitlements
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('content'));
drop policy if exists exam_ent_self_insert on public.exam_entitlements;
create policy exam_ent_self_insert on public.exam_entitlements
  for insert to authenticated
  with check (student_id = auth.uid() and status = 'pending');
drop policy if exists exam_ent_admin on public.exam_entitlements;
create policy exam_ent_admin on public.exam_entitlements
  for all to authenticated
  using (public.has_scope('content')) with check (public.has_scope('content'));
grant select on public.exam_entitlements to authenticated;
grant insert, update, delete on public.exam_entitlements to authenticated;

create index if not exists exams_stage_idx on public.exams (stage, status);
create index if not exists exam_q_exam_idx on public.exam_questions (exam_id, sort);
create index if not exists exam_att_exam_idx on public.exam_attempts (exam_id, status);

-- ---------- الحماية ----------
alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_keys enable row level security;
alter table public.exam_attempts enable row level security;

drop policy if exists exams_read on public.exams;
create policy exams_read on public.exams
  for select to anon, authenticated
  using (status = 'published' or public.has_scope('content'));

drop policy if exists exams_admin_write on public.exams;
create policy exams_admin_write on public.exams
  for all to authenticated
  using (public.has_scope('content')) with check (public.has_scope('content'));

drop policy if exists exam_q_read on public.exam_questions;
create policy exam_q_read on public.exam_questions
  for select to anon, authenticated
  using (public.has_scope('content')
         or exists (select 1 from public.exams e where e.id = exam_id and e.status = 'published'));

drop policy if exists exam_q_admin_write on public.exam_questions;
create policy exam_q_admin_write on public.exam_questions
  for all to authenticated
  using (public.has_scope('content')) with check (public.has_scope('content'));

drop policy if exists exam_keys_admin on public.exam_keys;
create policy exam_keys_admin on public.exam_keys
  for all to authenticated
  using (public.has_scope('content')) with check (public.has_scope('content'));

drop policy if exists exam_attempts_own on public.exam_attempts;
create policy exam_attempts_own on public.exam_attempts
  for select to authenticated
  using (student_id = auth.uid() or public.has_scope('content'));

drop policy if exists exam_attempts_insert_own on public.exam_attempts;
create policy exam_attempts_insert_own on public.exam_attempts
  for insert to authenticated
  with check (student_id = auth.uid() or public.has_scope('content'));

drop policy if exists exam_attempts_update_own on public.exam_attempts;
create policy exam_attempts_update_own on public.exam_attempts
  for update to authenticated
  using (student_id = auth.uid() or public.has_scope('content'))
  with check (student_id = auth.uid() or public.has_scope('content'));

grant select on public.exams to anon, authenticated;
grant insert, update, delete on public.exams to authenticated;
grant select on public.exam_questions to anon, authenticated;
grant insert, update, delete on public.exam_questions to authenticated;
grant select on public.exam_keys to authenticated;
grant insert, update, delete on public.exam_keys to authenticated;
grant select, insert, update on public.exam_attempts to authenticated;

-- ---------- الدرجة الكلية = مجموع درجات الأسئلة (تلقائي) ----------
create or replace function public.exam_sync_total()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_exam uuid;
begin
  v_exam := coalesce(new.exam_id, old.exam_id);
  update public.exams e
     set total_mark = coalesce((select sum(q.mark) from public.exam_questions q where q.exam_id = v_exam), 0),
         updated_at = now()
   where e.id = v_exam;
  return null;
end $$;

drop trigger if exists exam_q_total_sync on public.exam_questions;
create trigger exam_q_total_sync
  after insert or update or delete on public.exam_questions
  for each row execute function public.exam_sync_total();

-- ---------- مين يشوف الامتحان ----------
-- منفرد = الطالب مالك الامتحان لوحده · شهري = عنده باقة شهر · ترم = عنده باقة ترم
-- + فلتر المرحلة. الأدمن بيشوف كل حاجة.
create or replace function public.exam_can_see(p_exam uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v public.exams; v_ok boolean := false;
begin
  select * into v from public.exams where id = p_exam;
  if not found then return false; end if;
  if public.has_scope('content') then return true; end if;
  if v.status <> 'published' then return false; end if;
  if auth.uid() is null then return false; end if;

  if v.stage is not null then
    if not exists (select 1 from public.profiles p
                    where p.id = auth.uid() and (p.stage is null or p.stage = v.stage)) then
      return false;
    end if;
  end if;

  if 'single' = any(v.scope_flags) then
    if exists (select 1 from public.exam_entitlements e
                where e.exam_id = p_exam and e.student_id = auth.uid() and e.status = 'active'
                  and (e.expires_at is null or e.expires_at > now())) then
      v_ok := true;
    end if;
  end if;

  if not v_ok and 'month' = any(v.scope_flags) then
    if exists (select 1 from public.bundle_access ba
                 join public.bundles b on b.id = ba.bundle_id
                where ba.student_id = auth.uid() and ba.status = 'active' and b.kind = 'month'
                  and (ba.expires_at is null or ba.expires_at > now())
                  and (v.stage is null or b.stage = v.stage)) then
      v_ok := true;
    end if;
  end if;

  if not v_ok and 'term' = any(v.scope_flags) then
    if exists (select 1 from public.bundle_access ba
                 join public.bundles b on b.id = ba.bundle_id
                where ba.student_id = auth.uid() and ba.status = 'active' and b.kind = 'term'
                  and (ba.expires_at is null or ba.expires_at > now())
                  and (v.stage is null or b.stage = v.stage)) then
      v_ok := true;
    end if;
  end if;

  return v_ok;
end $$;

-- قائمة الامتحانات اللي الطالب بيشوفها:
--   منفرد  → بتظهر لكل طلبة المرحلة بسعرها (يقدر يشتريها)، وبتفتح لو مالكها
--   شهري/ترم → بتظهر بس لو الطالب عنده الباقة
--   الأدمن بيشوف الكل. can_open = يقدر يفتحها دلوقتي.
create or replace function public.exams_visible(p_stage text default null)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', e.id, 'title', e.title, 'description', e.description, 'stage', e.stage, 'grade', e.grade,
           'duration_minutes', e.duration_minutes, 'pass_mark', e.pass_mark, 'status', e.status,
           'scope_flags', e.scope_flags, 'price', e.price, 'sell_alone', e.sell_alone, 'cover_url', e.cover_url,
           'can_open', public.exam_can_see(e.id),
           'total_mark', (select coalesce(sum(q.mark),0) from public.exam_questions q where q.exam_id = e.id),
           'qcount', (select count(*) from public.exam_questions q where q.exam_id = e.id)
         ) order by e.sort, e.id), '[]'::jsonb)
  from public.exams e
  where (p_stage is null or e.stage = p_stage)
    and (
      public.has_scope('content')
      or (
        e.status = 'published'
        and (e.stage is null or exists (
              select 1 from public.profiles p
               where p.id = auth.uid() and (p.stage is null or p.stage = e.stage)))
        and ('single' = any(e.scope_flags) or public.exam_can_see(e.id))
      )
    );
$$;

-- ---------- الدوال ----------
-- بيانات الامتحان + عدد الأسئلة ومجموع الدرجات (من غير أي إجابات)
create or replace function public.exam_info(p_exam uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select to_jsonb(x) from (
    select e.id, e.title, e.description, e.stage, e.grade, e.bundle_id, e.duration_minutes,
           e.total_mark, e.pass_mark, e.status, e.price, e.sell_alone, e.scope_flags,
           (select count(*) from public.exam_questions q where q.exam_id = e.id) as qcount,
           (select coalesce(sum(q.mark),0) from public.exam_questions q where q.exam_id = e.id) as marks_sum,
           (select count(*) from public.exam_questions q where q.exam_id = e.id and q.kind = 'essay') as essay_count,
           public.exam_can_see(e.id) as can_open
    from public.exams e where e.id = p_exam
  ) x;
$$;

-- بدء محاولة: بيرجّع الأسئلة من غير الإجابات + المحاولة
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
end $$;

-- التسليم + التصحيح التلقائي للموضوعي
-- لو فيه أسئلة مقالية: المحاولة بتفضل «جاري التصحيح» والطالب ما بياخدش أي درجة.
-- لو مفيش: بتتقفل على طول وترجع النتيجة كاملة.
create or replace function public.exam_submit(p_attempt uuid, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_att public.exam_attempts; v_exam public.exams;
  v_rows jsonb; v_obj numeric := 0; v_essays int := 0; v_correct int := 0; v_wrong int := 0;
begin
  if auth.uid() is null then raise exception 'سجّل دخول الأول'; end if;
  select * into v_att from public.exam_attempts where id = p_attempt;
  if not found then raise exception 'المحاولة مش موجودة'; end if;
  if v_att.student_id <> auth.uid() and not public.has_scope('content') then raise exception 'مش محاولتك'; end if;
  if v_att.status <> 'in_progress' then raise exception 'سلّمت الامتحان قبل كده'; end if;

  select * into v_exam from public.exams where id = v_att.exam_id;

  select coalesce(jsonb_agg(x order by x_ord), '[]'::jsonb),
         coalesce(sum(case when x_ok then x_mark else 0 end), 0),
         count(*) filter (where x_kind = 'essay'),
         count(*) filter (where x_kind <> 'essay' and x_ok),
         count(*) filter (where x_kind <> 'essay' and not x_ok)
    into v_rows, v_obj, v_essays, v_correct, v_wrong
  from (
    select jsonb_build_object(
             'id', q.id, 'kind', q.kind, 'body', q.body, 'options', q.options, 'mark', q.mark,
             'given', coalesce(p_answers -> q.id::text, 'null'::jsonb),
             'correct', case when q.kind = 'essay' then null else k.answer end,
             'ok', case when q.kind = 'essay' then null
                        when k.answer is null then false
                        else (p_answers -> q.id::text) = k.answer end
           ) as x,
           q.sort as x_ord, q.kind as x_kind, q.mark as x_mark,
           (q.kind <> 'essay' and k.answer is not null and (p_answers -> q.id::text) = k.answer) as x_ok
    from public.exam_questions q
    left join public.exam_keys k on k.question_id = q.id
    where q.exam_id = v_att.exam_id
  ) t;

  if v_essays > 0 then
    update public.exam_attempts
       set answers = coalesce(p_answers, '{}'::jsonb), submitted_at = now(),
           status = 'submitted', auto_mark = v_obj, essay_marks = '{}'::jsonb,
           essay_mark = 0, final_mark = null
     where id = p_attempt;
    return jsonb_build_object(
      'status', 'submitted', 'pending', true,
      'qcount', jsonb_array_length(v_rows),
      'total_mark', v_exam.total_mark,
      'submitted_at', now()
    );
  end if;

  update public.exam_attempts
     set answers = coalesce(p_answers, '{}'::jsonb), submitted_at = now(),
         status = 'graded', auto_mark = v_obj, essay_marks = '{}'::jsonb,
         essay_mark = 0, final_mark = v_obj, graded_at = now()
   where id = p_attempt;

  return jsonb_build_object(
    'status', 'graded', 'pending', false,
    'mark', v_obj, 'total_mark', v_exam.total_mark, 'pass_mark', v_exam.pass_mark,
    'passed', (v_obj >= v_exam.pass_mark),
    'correct', v_correct, 'wrong', v_wrong, 'qcount', jsonb_array_length(v_rows),
    'submitted_at', now(), 'questions', v_rows
  );
end $$;

-- مراجعة الطالب لمحاولته
-- «جاري التصحيح» = مفيش أي درجة ولا إجابات صح بتترجع للطالب.
create or replace function public.exam_review(p_exam uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_att public.exam_attempts; v_exam public.exams; v_rows jsonb;
  v_correct int := 0; v_wrong int := 0; v_total int := 0;
begin
  if auth.uid() is null then raise exception 'سجّل دخول الأول'; end if;
  select * into v_att from public.exam_attempts where exam_id = p_exam and student_id = auth.uid();
  if not found then return null; end if;
  if v_att.status = 'in_progress' then return jsonb_build_object('status', 'in_progress'); end if;
  if v_att.status = 'submitted' then return jsonb_build_object('status', 'submitted', 'submitted_at', v_att.submitted_at); end if;

  select * into v_exam from public.exams where id = p_exam;

  select coalesce(jsonb_agg(x order by x_ord), '[]'::jsonb),
         count(*) filter (where x_kind <> 'essay' and x_ok),
         count(*) filter (where x_kind <> 'essay' and not x_ok),
         count(*)
    into v_rows, v_correct, v_wrong, v_total
  from (
    select jsonb_build_object(
             'id', q.id, 'kind', q.kind, 'body', q.body, 'options', q.options, 'mark', q.mark,
             'given', coalesce(v_att.answers -> q.id::text, 'null'::jsonb),
             'correct', case when q.kind = 'essay' then null else k.answer end,
             'ok', case when q.kind = 'essay' then null
                        when k.answer is null then false
                        else (v_att.answers -> q.id::text) = k.answer end,
             'essay_mark', case when q.kind = 'essay'
                                then nullif(v_att.essay_marks ->> q.id::text, '')::numeric else null end
           ) as x, q.sort as x_ord, q.kind as x_kind,
           (q.kind <> 'essay' and k.answer is not null and (v_att.answers -> q.id::text) = k.answer) as x_ok
    from public.exam_questions q
    left join public.exam_keys k on k.question_id = q.id
    where q.exam_id = p_exam
  ) t;

  return jsonb_build_object(
    'status', 'graded',
    'mark', coalesce(v_att.final_mark, 0),
    'total_mark', v_exam.total_mark, 'pass_mark', v_exam.pass_mark,
    'passed', coalesce(v_att.final_mark, 0) >= v_exam.pass_mark,
    'correct', v_correct, 'wrong', v_wrong, 'qcount', v_total,
    'submitted_at', v_att.submitted_at, 'graded_at', v_att.graded_at,
    'questions', v_rows
  );
end $$;

-- تصحيح الأسئلة المقالية (أدمن): بيتبعت {question_id: mark}
-- لحد ما كل المقالي ليها درجة، المحاولة بتفضل «جاري التصحيح».
create or replace function public.exam_grade(p_attempt uuid, p_marks jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_att public.exam_attempts; v_essays int := 0; v_have int := 0;
  v_sum numeric := 0; v_bad text;
begin
  if not public.has_scope('content') then raise exception 'مش من حقك تصحح'; end if;
  select * into v_att from public.exam_attempts where id = p_attempt;
  if not found then raise exception 'المحاولة مش موجودة'; end if;
  if v_att.status = 'in_progress' then raise exception 'الطالب لسه ما سلّمتش'; end if;

  -- تحقق: كل درجة لازم تكون لسؤال مقالي ومساوية أو أقل من درجة السؤال
  select q.body into v_bad
    from jsonb_each(p_marks) j
    join public.exam_questions q on q.id::text = j.key
   where q.exam_id = v_att.exam_id
     and q.kind = 'essay'
     and (j.value #>> '{}')::numeric > q.mark
   limit 1;
  if v_bad is not null then raise exception 'الدرجة أكبر من درجة السؤال: %', v_bad; end if;

  update public.exam_attempts
     set essay_marks = coalesce(essay_marks, '{}'::jsonb) || coalesce(p_marks, '{}'::jsonb)
   where id = p_attempt;

  select count(*) into v_essays
    from public.exam_questions q where q.exam_id = v_att.exam_id and q.kind = 'essay';

  select count(*), coalesce(sum((a.essay_marks ->> q.id::text)::numeric), 0)
    into v_have, v_sum
    from public.exam_questions q
    join public.exam_attempts a on a.id = p_attempt
   where q.exam_id = a.exam_id and q.kind = 'essay' and a.essay_marks ? q.id::text;

  if v_have >= v_essays then
    update public.exam_attempts
       set essay_mark = v_sum,
           final_mark = coalesce(auto_mark, 0) + v_sum,
           status = 'graded', graded_at = now(), graded_by = auth.uid()
     where id = p_attempt;
  else
    update public.exam_attempts set essay_mark = v_sum where id = p_attempt;
  end if;

  select * into v_att from public.exam_attempts where id = p_attempt;
  return jsonb_build_object(
    'status', v_att.status, 'essay_mark', v_att.essay_mark,
    'final_mark', v_att.final_mark, 'auto_mark', v_att.auto_mark,
    'graded', (v_att.status = 'graded'),
    'remaining', greatest(v_essays - v_have, 0)
  );
end $$;

-- محاولات الطلاب لامتحان معين (أدمن) — مع إجابات المقالي
create or replace function public.exam_attempts_admin(p_exam uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_out jsonb;
begin
  if not public.has_scope('content') then raise exception 'مش من حقك'; end if;
  select coalesce(jsonb_agg(x order by x_submitted desc nulls last), '[]'::jsonb) into v_out from (
    select jsonb_build_object(
             'id', a.id, 'status', a.status,
             'student', coalesce(p.full_name, p.email), 'email', p.email, 'phone', p.phone,
             'submitted_at', a.submitted_at, 'auto_mark', a.auto_mark,
             'essay_mark', a.essay_mark, 'final_mark', a.final_mark,
             'essay_marks', a.essay_marks,
             'essays', (select coalesce(jsonb_agg(jsonb_build_object(
                                    'id', q.id, 'body', q.body, 'mark', q.mark,
                                    'given', a.answers -> q.id::text) order by q.sort), '[]'::jsonb)
                          from public.exam_questions q
                         where q.exam_id = a.exam_id and q.kind = 'essay')
           ) as x,
           a.submitted_at as x_submitted
      from public.exam_attempts a
      join public.profiles p on p.id = a.student_id
     where a.exam_id = p_exam and a.status <> 'in_progress'
  ) t;
  return v_out;
end $$;

-- نشر/إغلاق الامتحان مع التحقق (النشر: أسئلة + درجة كلية + درجة نجاح ≤ الكلية)
create or replace function public.exam_set_status(p_exam uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_exam public.exams; v_total numeric; v_qcount int;
begin
  if not public.has_scope('content') then raise exception 'مش من حقك'; end if;
  select * into v_exam from public.exams where id = p_exam;
  if not found then raise exception 'الامتحان مش موجود'; end if;
  if p_status not in ('draft','published','closed') then raise exception 'حالة غير معروفة'; end if;

  if p_status = 'published' then
    select coalesce(sum(mark),0), count(*) into v_total, v_qcount
      from public.exam_questions where exam_id = p_exam;
    if v_qcount = 0 then raise exception 'ضيف أسئلة الأول قبل النشر'; end if;
    if v_total <= 0 then raise exception 'مجموع درجات الأسئلة لازم يكون أكبر من صفر'; end if;
    if v_exam.pass_mark <= 0 then raise exception 'حدد درجة النجاح قبل النشر'; end if;
    if v_exam.pass_mark > v_total then raise exception 'درجة النجاح أكبر من الدرجة الكلية (%)', v_total; end if;
    if coalesce(array_length(v_exam.scope_flags, 1), 0) = 0 then
      raise exception 'حدد الامتحان ده ينزل فين (منفرد / شهري / ترم) قبل النشر';
    end if;
  end if;

  update public.exams set status = p_status, updated_at = now() where id = p_exam;
  return jsonb_build_object('id', p_exam, 'status', p_status);
end $$;

grant execute on function public.exam_info(uuid) to anon, authenticated;
grant execute on function public.exam_start(uuid) to authenticated;
grant execute on function public.exam_submit(uuid, jsonb) to authenticated;
grant execute on function public.exam_review(uuid) to authenticated;
grant execute on function public.exam_grade(uuid, jsonb) to authenticated;
grant execute on function public.exam_attempts_admin(uuid) to authenticated;
grant execute on function public.exam_set_status(uuid, text) to authenticated;
grant execute on function public.exam_can_see(uuid) to authenticated;
grant execute on function public.exams_visible(text) to authenticated;
