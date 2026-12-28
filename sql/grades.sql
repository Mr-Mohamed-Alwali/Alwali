-- =========================================================
--  تحديد الصف للمحتوى القديم (المرحلة ← الصف)
--  شغّله مرة واحدة بعد schema.sql. آمن إنك تشغّله أكتر من مرة.
--  بيحدد الصف بس للحاجات اللي صفها فاضي، ومش بيلمس أي حاجة متحددة.
-- =========================================================

-- 0) التأكد إن عمود الصف موجود (لو الداتابيز قديمة)
alter table public.courses add column if not exists grade text;
alter table public.bundles add column if not exists grade text;
alter table public.exams   add column if not exists grade text;
alter table public.bundles add column if not exists stage text;
alter table public.exams   add column if not exists stage text;

-- 1) الكورسات: الصف بيتاخد من اسم الكورس
update public.courses set
  grade = case
    when title ~ '(الرابع|الرابعة|رابعة|4)' and title ~ 'الابتدائ' then 'p4'
    when title ~ '(الخامس|الخامسة|خامسة|5)' and title ~ 'الابتدائ' then 'p5'
    when title ~ '(السادس|السادسة|سادسة|6)' and title ~ 'الابتدائ' then 'p6'
    when title ~ '(الأول|الاول|الأولى|الاولى|أولى|اولى|1)' and title ~ 'عداد' then 'i1'
    when title ~ '(الثاني|التاني|الثانية|التانية|ثانية|تانية|2)' and title ~ 'عداد' then 'i2'
    when title ~ '(الثالث|التالت|الثالثة|التالتة|ثالثة|تالتة|3)' and title ~ 'عداد' then 'i3'
    when title ~ '(الأول|الاول|الأولى|الاولى|أولى|اولى|1)' and title ~ 'الثانو' then 's1'
    when title ~ '(الثاني|التاني|الثانية|التانية|ثانية|تانية|2)' and title ~ 'الثانو' then 's2'
    when title ~ '(الثالث|التالت|الثالثة|التالتة|ثالثة|تالتة|3)' and title ~ 'الثانو' then 's3'
    else null end
where grade is null;

-- 2) الباقات
update public.bundles set
  grade = case
    when title ~ '(الرابع|الرابعة|رابعة|4)' and title ~ 'الابتدائ' then 'p4'
    when title ~ '(الخامس|الخامسة|خامسة|5)' and title ~ 'الابتدائ' then 'p5'
    when title ~ '(السادس|السادسة|سادسة|6)' and title ~ 'الابتدائ' then 'p6'
    when title ~ '(الأول|الاول|الأولى|الاولى|أولى|اولى|1)' and title ~ 'عداد' then 'i1'
    when title ~ '(الثاني|التاني|الثانية|التانية|ثانية|تانية|2)' and title ~ 'عداد' then 'i2'
    when title ~ '(الثالث|التالت|الثالثة|التالتة|ثالثة|تالتة|3)' and title ~ 'عداد' then 'i3'
    when title ~ '(الأول|الاول|الأولى|الاولى|أولى|اولى|1)' and title ~ 'الثانو' then 's1'
    when title ~ '(الثاني|التاني|الثانية|التانية|ثانية|تانية|2)' and title ~ 'الثانو' then 's2'
    when title ~ '(الثالث|التالت|الثالثة|التالتة|ثالثة|تالتة|3)' and title ~ 'الثانو' then 's3'
    else null end
where grade is null;

-- 3) الامتحانات
update public.exams set
  grade = case
    when title ~ '(الرابع|الرابعة|رابعة|4)' and title ~ 'الابتدائ' then 'p4'
    when title ~ '(الخامس|الخامسة|خامسة|5)' and title ~ 'الابتدائ' then 'p5'
    when title ~ '(السادس|السادسة|سادسة|6)' and title ~ 'الابتدائ' then 'p6'
    when title ~ '(الأول|الاول|الأولى|الاولى|أولى|اولى|1)' and title ~ 'عداد' then 'i1'
    when title ~ '(الثاني|التاني|الثانية|التانية|ثانية|تانية|2)' and title ~ 'عداد' then 'i2'
    when title ~ '(الثالث|التالت|الثالثة|التالتة|ثالثة|تالتة|3)' and title ~ 'عداد' then 'i3'
    when title ~ '(الأول|الاول|الأولى|الاولى|أولى|اولى|1)' and title ~ 'الثانو' then 's1'
    when title ~ '(الثاني|التاني|الثانية|التانية|ثانية|تانية|2)' and title ~ 'الثانو' then 's2'
    when title ~ '(الثالث|التالت|الثالثة|التالتة|ثالثة|تالتة|3)' and title ~ 'الثانو' then 's3'
    else null end
where grade is null;

-- 4) المرحلة بتتظبط من الصف (عشان تفضل متطابقة)
update public.courses set stage = case
    when grade in ('p4','p5','p6') then 'primary'
    when grade in ('i1','i2','i3') then 'prep'
    when grade in ('s1','s2','s3') then 'secondary'
    else stage end
where grade is not null;

update public.bundles set stage = case
    when grade in ('p4','p5','p6') then 'primary'
    when grade in ('i1','i2','i3') then 'prep'
    when grade in ('s1','s2','s3') then 'secondary'
    else stage end
where grade is not null;

update public.exams set stage = case
    when grade in ('p4','p5','p6') then 'primary'
    when grade in ('i1','i2','i3') then 'prep'
    when grade in ('s1','s2','s3') then 'secondary'
    else stage end
where grade is not null;

-- 5) اللي فضل من غير صف — شوفه وظبّطه من لوحة التحكم
select 'course' as kind, id, title, stage from public.courses where grade is null
union all
select 'bundle' as kind, id, title, stage from public.bundles where grade is null
union all
select 'exam'   as kind, id, title, stage from public.exams   where grade is null
order by kind, title;
