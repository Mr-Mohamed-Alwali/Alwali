-- =====================================================================
--  الامتحان الشامل للباقة (باقة الترم وباقة الشهر)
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
