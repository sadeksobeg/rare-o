# دليل اختبار الإرجاع التركيبي (TEST) — محلي / بعد العودة لـ SSH

لغة بسيطة للمالك والتشغيل. **لا تستخدم أرقام زبائن حقيقية.** الهاتف التركيبي ثابت: `963900000099`. كل مرجع طلب يبدأ بـ `RO-TEST-`.

## المتطلبات

- قاعدة بيانات محلية (أو حاوية) بمخطط Prisma الحالي (`RetailRequest` + `Shipment` + `ReturnRequest`).
- سياسة الإرجاع مفعّلة في البيئة التي تختبر فيها (أو مفعّلة مؤقتاً للاختبار فقط).
- سكربت: `scripts/returns-create-test-order.ts`

## إنشاء طلب تجزئة TEST (مسار إيجابي — مُسلَّم)

```bash
npx tsx scripts/returns-create-test-order.ts
```

 downstream JSON فيه `reference` مثل `RO-TEST-XXXXXX`، و`deliveredAt` منذ يومين، وحالة الشحنة `DELIVERED`. احفظ الـ `reference`.

## إنشاء طلب إرجاع من الواجهة

1. افتح `/ar/returns` (أو مسار نموذج الإرجاع في المتجر).
2. أدخل: رقم الطلب `RO-TEST-…` + الهاتف `963900000099` + الاسم `TEST Returns Customer`.
3. اختر سبب تغيير رأي (أو عيب) وارفع **صورة واحدة على الأقل**.
4. أرسل — المتوقع: طلب بحالة **PENDING** في `/admin/returns`.

## تعديل التسليم يدوياً (سبب إلزامي)

على صفحة طلب الإرجاع في الإدارة:

1. عيّن `deliveredAt` يدوياً مع **سبب** واضح (مثلاً: «اختبار تركيبي — تجاوز تسليم»).
2. احفظ — يُسجَّل حدث `DELIVERY_OVERRIDE` في السجل.

## استرداد ثم إغلاق

1. سجّل استرداداً يدوياً (مبلغ + ملاحظة «TEST»).
2. غيّر الحالة إلى `COMPLETED` (أو المسار المعتمد للإغلاق بعد الاسترداد).
3. تأكد أن الأحداث تظهر في الجدول الزمني للطلب.

## حالة غير مُسلَّم (undelivered)

```bash
npx tsx scripts/returns-create-test-order.ts --undelivered
```

- الشحنة `IN_TRANSIT` وبدون `deliveredAt`.
- محاولة إرجاع «تغيير رأي» يجب أن تُرفض بـ `DELIVERY_PENDING` حتى يُعلَّم التسليم يدوياً أو تُحدَّث الشحنة.
- مسار العيب قد يختلف حسب السياسة — وثّق النتيجة ثم نظّف.

## التنظيف الإلزامي بعد الاختبار

```bash
npx tsx scripts/returns-create-test-order.ts --cleanup --ref=RO-TEST-XXXXXX
```

يحذف بالترتيب الآمن: أحداث الإرجاع → طلبات الإرجاع → أحداث الشحنة → الشحنات → بنود الطلب → طلب التجزئة.

للعثور على صفوف TEST المتبقية:

```bash
npx tsx scripts/returns-create-test-order.ts --list
```

أو SQL (قراءة فقط):

```sql
SELECT reference, "customerPhone", status FROM "RetailRequest" WHERE reference LIKE 'RO-TEST-%';
SELECT reference, "orderReference", status FROM "ReturnRequest" WHERE "orderReference" LIKE 'RO-TEST-%';
```

## التقارير والشارات — فجوة معروفة

حتى تاريخ هذا الدليل:

- `listReturnRequests` و`countReturnRequestsByStatus` **لا يستثنيان** صفوف `RO-TEST-` / الهاتف التركيبي.
- شارة الإدارة لطلبات PENDING قد تعدّ صفوف TEST إن بقيت في قاعدة الإنتاج.

**القاعدة التشغيلية:** نظّف دائماً بـ `--cleanup` بعد الاختبار. لا تترك صفوف TEST على الإنتاج. استثناء التقارير من الكود **فجوة معلّقة** — لا تُنفَّذ هنا دون موافقة مالك منفصلة.

## ممنوع

- أرقام هواتف زبائن حقيقيين.
- تفعيل واتساب / مسح QR من أجل هذا الاختبار.
- حذف نسخ احتياطية أو جداول حقيقية.
