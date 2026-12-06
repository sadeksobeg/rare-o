# قائمة بوابات النشر الإلزامية (A–F) — قبل أي رفع ويب

لا تتخطَّ بوابة. واتساب (اتصال / QR / أعلام الإرسال) **خارج** هذا المسار دائماً.

المسار المعتمد بعد عودة SSH: `deploy/release-from-main.sh` → `deploy/apply-web-release.sh <sha>`.

## A — بوابات محلية قبل الدمج / قبل التغليف

على جهاز التطوير أو CI، من فرع نظيف يساوي ما سيُنشر:

- [ ] `npx tsc --noEmit`
- [ ] `npx next lint` (على الملفات الملموسة على الأقل)
- [ ] الاختبارات ذات الصلة خضراء (`test:week3`، `test:returns-policy`، `test:returns-baseline`، `test:retail-identity`، … حسب التغيير)
- [ ] `npm run build` ينجح محلياً أو في CI

**توقف** إن فشل أي بند.

## B — تجربة ترحيل على نسخة dump (dry-run)

- [ ] خذ/`استخدم` dump إنتاج حديث (أو pre-release) على قاعدة scratch منفصلة
- [ ] `prisma migrate deploy` (أو مسار الـ dry-run الموثّق في `scripts/returns-migration-dry-run.md`) على الـ dump **فقط**
- [ ] لا تُشغَّل تجربة الترحيل على قاعدة الإنتاج الحية كـ «اختبار»

**توقف** إن فشل الترحيل أو تلفت البيانات التجريبية.

## C — `pg_dump` قبل النشر الحي

على الـ VPS، قبل بناء/تبديل صورة الويب:

- [ ] `pg_dump` كامل (يفضّل `-Fc`) إلى `/var/lib/rareoud/backups/…`
- [ ] حجم الملف منطقي (≥ عتبة السكربت) و`pg_restore -l` يقرأ الفهرس
- [ ] `apply-web-release.sh` يقوم بهذا تلقائياً — لا تعطّله

## D — نشر من `main` نظيف فقط

- [ ] المصدر = طرف `origin/main` الحالي (لا فرع ميزة، لا شجرة متّسخة)
- [ ] استخدم `bash deploy/release-from-main.sh` (يكتب `/tmp/rareoud-expected-main-sha.txt` ثم يستدعي التطبيق)
- [ ] `apply-web-release.sh` **يرفض** إن `SHA ≠` المتوقع من `main`، أو وُجد `.RO_DIRTY_TREE`، أو شجرة git متّسخة إن وُجد `.git`
- [ ] لا تلمس حاوية عامل واتساب

## E — قائمة الدخان بعد الصحة

بعد `api/ready` أخضر و`DEPLOY_SHA.txt` يطابق الـ SHA:

- [ ] `curl -fsS https://rareoud.com/api/health` — الـ SHA ظاهر
- [ ] الصفحة الرئيسية `/`
- [ ] صفحة منتج / كتالوج
- [ ] `/returns`
- [ ] عند الحاجة: `npm run smoke:prod -- https://rareoud.com` و`npm run smoke:returns -- https://rareoud.com`
- [ ] عامل واتساب: نفس الـ Id/`StartedAt` قبل وبعد (السكربت يتحقق ويرجع للخلف إن تغيّر)

## F — التراجع التلقائي

مدمج في `apply-web-release.sh`:

- [ ] وسم صورة `rare-oud-web:pre-release-…` قبل التبديل
- [ ] فشل البناء → الموقع الحي بلا تغيير
- [ ] فشل الترحيل → إعادة وسم صورة التراجع
- [ ] عدم جاهزية `/api/ready` أو تغيّر العامل → `restore` ثم خروج غير صفري

لا تعطّل مسار التراجع اليدوي: الإبقاء على الـ dump + صورة `pre-release`.

## تذكير سريع بعد عودة SSH

1. أكمل النسخ الخارجي للـ dumps (انظر خيارات النسخ الاحتياطي).
2. ثبّت cron الصحة الساعية (`docs/ops/RETURNS-HOURLY-CRON.md`) إن لم يكن مثبتاً.
3. انشر فقط عبر البوابات A–F أعلاه عندما يأمر المالك.
