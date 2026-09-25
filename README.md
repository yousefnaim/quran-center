# نظام إدارة مركز تعليم القرآن الكريم

لوحة تحكم لإدارة الطلاب والمحفّظين والحلقات في مركز تعليم القرآن الكريم — مسجد الشيخ زايد، الكتيبة.

## المزايا

- **المدير**: لوحة إحصائيات، إدارة الحلقات (مع أكثر من محفّظ للحلقة)، حسابات المحفّظين
  (رقم الهوية + كلمة مرور، إيقاف، إعادة تعيين كلمة المرور)، إدارة الطلاب مع البحث والفلاتر،
  اعتماد أو رفض تسجيلات الطلاب الجدد، وتصدير Excel لكل الطلاب أو لطلاب حلقة أو لجدول الحلقات.
- **المحفّظ**: يرى حلقاته وطلابه فقط، ويضيف ويعدّل طلاب حلقاته.
- **الطالب**: يدخل برقم هويته فقط ويرى رسالة ترحيب. إن لم يكن رقمه مسجلاً يعبّئ بياناته
  وتذهب للمدير للاعتماد.

## التقنيات

Next.js 16 (App Router, Server Actions) · Supabase (Postgres, Auth, RLS) · Tailwind CSS v4 ·
shadcn/ui · Zod · TanStack Table · ExcelJS · Vitest · pgTAP.

## الإعداد (Supabase سحابي — بدون Docker)

المتطلبات: Node.js 20.9+ ومشروع مجاني على [supabase.com](https://supabase.com).

1. انسخ `.env.example` إلى `.env.local` وعبّئ القيم من لوحة Supabase:
   - **Project URL** و**Publishable key** و**Secret key** من Project Settings.
   - **SUPABASE_DB_URL** من زر **Connect → Session pooler** (مع كلمة سر قاعدة البيانات).
   - `AUTH_SECRET`: قيمة عشوائية طويلة، و`ADMIN_*` لحساب المدير الأول.
2. من Authentication → Sign In / Providers: عطّل **Allow new users to sign up** و**Confirm email**.
3. طبّق قاعدة البيانات وأنشئ المدير:

```bash
npm install
npm run db:push           # يطبّق supabase/migrations على المشروع
npm run test:db           # اختبارات صلاحيات RLS (داخل transaction تُلغى تلقائياً)
npm run seed:admin        # ينشئ حساب المدير
npm run seed:demo         # (اختياري) حلقات ومحفّظون وطلاب تجريبيون
npm run dev               # http://localhost:3000
```

حسابات التجربة من `seed:demo`: المحفّظ `400000001` بكلمة المرور `teacher123`، والطالب `420000000`.

> بديل محلي اختياري: `npm run db:local` يشغّل Supabase على Docker.

## الأوامر

| الأمر               | الوصف                                    |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | خادم التطوير                             |
| `npm run build`     | بناء الإنتاج                             |
| `npm run lint`      | ESLint                                   |
| `npm run typecheck` | فحص الأنواع                              |
| `npm test`          | اختبارات الوحدات (Vitest)                |
| `npm run db:push`   | تطبيق الـ migrations على Supabase        |
| `npm run test:db`   | اختبارات صلاحيات قاعدة البيانات (pgTAP)  |
| `npm run db:types`  | توليد أنواع TypeScript من قاعدة البيانات |

## النشر على Vercel

1. ارفع المشروع على GitHub واستورده في Vercel (يكتشف Next.js تلقائياً).
2. أضف متغيرات البيئة: `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   و`SUPABASE_SECRET_KEY` و`AUTH_SECRET` (نفس قيمة `.env.local`). لا حاجة لـ `SUPABASE_DB_URL` أو `ADMIN_*`.
3. في Supabase → Authentication → URL Configuration ضع رابط Vercel كـ Site URL.

## ملاحظات أمنية

- الطالب يدخل برقم الهوية فقط (حسب المتطلبات): من يعرف رقم هوية طالب يرى اسمه ورسالة الترحيب فقط.
  يمكن لاحقاً إضافة تاريخ الميلاد كعامل تحقق ثانٍ.
- كل الصلاحيات مفروضة في قاعدة البيانات عبر RLS إضافةً لفحوص الخادم.
- مفتاح `SUPABASE_SECRET_KEY` و`AUTH_SECRET` للخادم فقط ولا يُرسلان للمتصفح.
