# خطة «المستخدمين» + صلاحيات الأدمن المتعددة (لسه متنفذتش)

الحالة: جزء قاعدة البيانات اتعمل (sql/schema.sql قسم ١٢: العمود admin_scopes + has_scope + is_full_admin + admin_users + admin_set_scopes). لسه: تحويل سياسات RLS على has_scope، وتاب «المستخدمين» في اللوحة، وDB.can().

## التخزين
- `alter table public.profiles add column if not exists admin_scopes text[] not null default '{}'`
- `role` يفضل زي ما هو ('student' | 'admin'). الأدمن = role='admin' وعنده مجموعة صلاحيات.
- القيم المسموحة: `full` (كل حاجة) · `content` · `students` · `codes` · `grading`.
- ترحيل: `update profiles set admin_scopes='{full}' where role='admin' and (admin_scopes is null or admin_scopes='{}')`.
- «أدمن كامل» = عنده `full`، وسلوكه مطابق للأدمن الحالي بالحرف.

## الدوال في قاعدة البيانات
- `has_scope(perm text)` → true لو role='admin' و('full' = any(admin_scopes) or perm = any(admin_scopes)).
- `is_admin()` تفضل زي ما هي (توافق خلفي).
- `admin_users(q text)` security definer: ترجع id/email/full_name/role/admin_scopes — للـfull admin بس.
- `admin_set_scopes(uid uuid, scopes text[])`: تتحقق إن اللي بينادي full admin، تمنع سحب آخر full admin.

## توزيع الـRLS على الصلاحيات (الملف sql/schema.sql)
- content: courses, lessons, lesson_media, lesson_items, bundles, bundle_courses, site_content, storage media
- students: profiles, subscriptions, payments, student_progress, bundle_access, lesson_access
- codes: student_codes, code_devices, access_codes, code_redemptions
- grading: exam attempts / homework submissions (لما يتعملوا)
- السياسات اللي للطالب نفسه (اشتراكي، بتاعتي، progress_own_*) ماتتلمسش.

## الواجهة (admin.html)
- تاب «المستخدمين»: بحث بالاسم/الإيميل/الموبايل، زرار «خلّيه أدمن»، شيبس للصلاحيات تتضاف وتتشال لوحدها، وزرار «رجّعه طالب».
- إخفاء تابات اللوحة حسب الصلاحيات (تحسين شكلي فوق المنع الحقيقي في RLS).
- `DB.can(scope)` في db.js.

## اختبار مطلوب قبل التسليم
1. أدمن كامل يعمل كل حاجة زي الأول.
2. أدمن `content` يحاول يعدّل اشتراك → يترفض من القاعدة مش من الواجهة بس.
3. أدمن `codes` يشوف الأكواد ومايشوفش المدفوعات.
4. سحب الصلاحية → أول طلب بعده يترفض.
