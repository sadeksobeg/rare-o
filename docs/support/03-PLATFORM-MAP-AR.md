# خريطة المنصّة

## البنية في سطور

- **التطبيق:** Next.js 15 (App Router) مع React 19 و Tailwind 4، في حاوية `web`.
- **قاعدة البيانات:** PostgreSQL 16 في حاوية `postgres`. المخطط في `prisma/schema.prisma`، والترحيلات في `prisma/migrations/` (كلها إضافية فقط).
- **الوكيل:** Caddy، ويتولى HTTPS وتجديد الشهادات تلقائياً.
- **النسخ الاحتياطي:** حاوية `backup` يومية، ثم `backup:offsite` إلى الموقع الخارجي.
- **واتساب:** عامل منفصل (`worker`). **مطفأ حالياً** بالقيمتين `WHATSAPP_CONNECT_ON_START=false` و `WHATSAPP_OUTBOUND_ENABLED=false`. كل طلب يُحوَّل إلى واتساب برابط `wa.me` جاهز، يفتحه العميل بنفسه.
- **الصور المرفوعة:** `public/uploads` على وحدة تخزين (volume) تشملها النسخة الاحتياطية.
- **المراجع:** `docs/handover/ARCHITECTURE.md` للتفاصيل، و `docs/handover/ENV-REFERENCE.md` لمتغيرات البيئة.

## 1. المتجر العام (عربي أولاً، `/en` للإنجليزية)

| الصفحة | المسار | ملاحظات |
|---|---|---|
| الرئيسية | `/` | تجربة قصصية بالصوت والحركة. الصوت معطّل إلى أن يشغّله الزائر. تحترم «تقليل الحركة» |
| الكتالوج | `/catalog` | فلاتر حسب الفئة والسعر والتوفر. تبويبات للمسارات الثلاثة |
| المنتج | `/product/<slug>` | صور، سعر، إضافة لقائمة الطلب، JSON-LD للبحث |
| العروض | `/offers` و `/offers/<slug>` | إصدارات مختارة |
| الشحن | `/shipping` | حاسبة شحن تقديرية |
| تواصل | `/contact` | |
| السلة والطلب | `/cart` و `/request` | لا دفع إلكتروني. ينتهي الطلب بتحويل إلى واتساب. هاتان الصفحتان محجوبتان عن محركات البحث |
| قانوني | `/privacy` و `/terms` و `/cookies` | الخصوصية مكتملة. الشروط والكوكيز تنتظران نصاً قانونياً، وهذا قرار العميل |
| تقني | `/sitemap.xml` و `/robots.txt` و `/api/health` و `/api/ready` | |

## 2. لوحة الإدارة `/admin` (دخول عبر الرابط المخفي فقط)

| القسم | المسار | ماذا تفعل فيه |
|---|---|---|
| لوحة التحكم | `/admin` | الملخص، المؤشرات، المخططات |
| صندوق واتساب | `/admin/inbox` | المحادثات (القراءة تعمل، والإرسال الحقيقي مطفأ) |
| طلبات التجزئة | `/admin/requests` | متابعة طلبات الأفراد |
| الصفقات | `/admin/deals` | تفاوض مع التجّار |
| الجملة | `/admin/wholesale` | طلبات الجملة وعروض الأسعار |
| الوساطة | `/admin/brokerage` | شراء قطعة نيابة عن عميل، مع فحص وصور |
| المنتجات والفئات والعروض | `/admin/products` و `/admin/categories` و `/admin/offers` | الكتالوج |
| العملاء | `/admin/customers` | السجل والتعديل |
| التجّار | `/admin/traders` | إنشاء حساب، تعطيله، كلمة مرور مؤقتة |
| الفريق | `/admin/team` | الأعضاء والأدوار (إنشاء الحسابات وتغيير الأدوار للدعم وحده)، و«سجل الأمان» في تبويب منفصل |
| قناة الفريق | `/admin/channel` | التواصل بين العميل والدعم |
| خطة الدعم | `/admin/support-plan` | الدعم يُدير، والعميل يطّلع |
| لوحة الدعم الفني | `/admin/support` | للدعم وحده: الحضور، الصحة، الأمان، التشغيل، البحث |
| الشحن | `/admin/shipping` | المناطق، الأسعار، الشحنات |
| الإشعارات والإعدادات | `/admin/notifications` و `/admin/settings` | ومنها الأمان والتحقق بخطوتين |

## 3. بوابة التاجر `/trader`

يرى التاجر صفقاته وطلبات الجملة والوساطة ورسائله. **جلسة التاجر منفصلة تماماً عن جلسة الإدارة**، ولا يرى التاجر إلا بياناته (فحص الملكية مطبّق على كل طلب). الدليل: `docs/handover/TRADER-GUIDE-AR.md`.

## 4. المسارات التجارية الثلاثة (لا تُدمج أبداً)

**التجزئة (أفراد):**
`draft` ← `ready_for_handoff` ← `handoff_opened` ← `in_follow_up` ← `completed` (أو `cancelled`)

**صفقات التجّار:**
`proposed` ← `negotiating` ← `accepted` ← `awaiting_payment` ← `payment_confirmed` ← `closed` (أو `rejected`)
- الشارة في الشريط الجانبي تظهر حين يكون الدور على الإدارة.
- «تأكيد الدفع» يعني أن المبلغ وصل فعلاً خارج المنصّة.

**الجملة:**
`submitted` ← `under_review` ← `quote_provided` ← `confirmed` ← `completed` (أو `cancelled`)

**الوساطة:**
`SUBMITTED` ← (`NEEDS_INFO`) ← `AWAITING_PAYMENT` ← `PAYMENT_CONFIRMED` ← `ACCEPTED` ← `INSPECTION_SCHEDULED` ← `INSPECTED` ← `PURCHASED` ← `SHIPPED` ← `DELIVERED` ← `CLOSED`
- وتنتهي أيضاً بـ `DECLINED` أو `REJECTED` أو `CANCELLED`.
- `QUOTE_SENT` و `APPROVED` حالتان قديمتان، تظهران في السجلات التاريخية فقط.

**الشحنات:**
`CONFIRMED` ← `PACKED` ← `HANDED_OVER` ← `IN_TRANSIT` ← `ARRIVED` ← `DELIVERED`
- ومن أي مرحلة قد تنتهي بـ `FAILED` أو `RETURNED` أو `CANCELLED`.

## 5. الأمان المطبّق (لا يُعطَّل أبداً)

- التحقق بخطوتين لحسابات الإدارة، مع رموز استرداد.
- **تغيير كلمة المرور يُبطل الجلسات القديمة** على كل الأجهزة.
- تحديد عدد المحاولات على الدخول والنماذج.
- إدارة الحسابات والأدوار وخطة الدعم محصورة في دور «دعم فني» ومفروضة في الخادم.
- تشفير الأسرار المخزّنة (TOTP وغيرها) بمفتاح `AUTH_SECRET`.
- رؤوس CSP (`docs/security/CSP.md`).
- سجل تدقيق لا يُعدَّل (append-only).

## 6. الاختبارات التي يجب أن تبقى خضراء قبل أي نشر

```
npx tsc --noEmit
npx next lint
npm run test:week3
npm run test:wholesale-security
npm run test:security-storage
npm run test:d1-axe          # يحتاج خادم تطوير يعمل
npm run test:d2-restore
npm run test:staff
```
