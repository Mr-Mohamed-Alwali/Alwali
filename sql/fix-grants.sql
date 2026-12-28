-- إصلاح سريع: الجداول الجديدة كانت من غير تصاريح فالصفحات بتقول permission denied
grant select on public.bundles to anon, authenticated;
grant insert, update, delete on public.bundles to authenticated;
grant select, insert, update, delete on public.bundle_access to authenticated;
grant select, insert, update, delete on public.lesson_access to authenticated;
grant select on public.lesson_items to authenticated;
grant insert, update, delete on public.lesson_items to authenticated;
grant select on public.student_codes, public.code_devices, public.student_progress to authenticated;
grant insert, update on public.student_progress to authenticated;
grant insert, update, delete on public.student_codes, public.code_devices to authenticated;
