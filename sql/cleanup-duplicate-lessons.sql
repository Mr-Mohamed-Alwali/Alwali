-- تنظيف الدروس المكررة: كل درس اتحفظ مرتين في نفس الكورس.
-- بيسيب نسخة واحدة من كل (كورس + اسم درس) ويشيل الباقي.
-- أول حاجة: شوف المكرر قبل الحذف
select course_id, title, count(*) as copies
  from public.lessons
 group by course_id, title
having count(*) > 1
 order by copies desc;

-- لو النتيجة زي ما تتوقع، شغّل الحذف ده
delete from public.lessons a
 using public.lessons b
 where a.ctid > b.ctid
   and a.course_id is not distinct from b.course_id
   and a.title = b.title;

-- تأكيد بعد الحذف
select course_id, count(*) as lessons
  from public.lessons
 group by course_id
 order by lessons desc;
