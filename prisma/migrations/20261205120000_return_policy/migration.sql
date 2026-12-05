-- Additive return-policy tables + product/order snapshot columns.
-- CREATE TABLE / indexes / ADD COLUMN only — no DROP, no destructive ALTER.

-- Product: special / made-to-order exclusion from change-of-mind
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "returnsExcluded" BOOLEAN NOT NULL DEFAULT false;

-- Retail order: immutable policy snapshot at purchase
ALTER TABLE "RetailRequest" ADD COLUMN IF NOT EXISTS "returnPolicySnapshot" JSONB;

CREATE TABLE IF NOT EXISTS "ReturnPolicyConfig" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "introAr" TEXT NOT NULL DEFAULT 'مدة «تغيير الرأي» تعتمد على قيمة القطعة بالدولار. التالف أو غير المطابق للوصف يُقبل دائماً ضمن شروط الفحص.',
    "introEn" TEXT NOT NULL DEFAULT 'The change-of-mind window depends on the piece’s USD price. Damage or items not as described are always considered under inspection terms.',
    "defectCoverAr" TEXT NOT NULL DEFAULT 'القطعة التالفة عند الاستلام أو غير المطابقة للوصف تُقبل دائماً بعد الفحص — بغض النظر عن السعر.',
    "defectCoverEn" TEXT NOT NULL DEFAULT 'A piece damaged on delivery or not as described is always considered after inspection — regardless of price.',
    "changeOfMindAr" TEXT NOT NULL DEFAULT 'نافذة «تغيير الرأي» اختيارية وتتدرّج حسب السعر المدفوع؛ تحت 100$ لا تتوفر هذه النافذة.',
    "changeOfMindEn" TEXT NOT NULL DEFAULT 'The optional change-of-mind window follows the paid USD amount; under $100 that window is not offered.',
    "remedyAr" TEXT NOT NULL DEFAULT 'عند ثبوت الحق نستبدل القطعة بقطعة بديلة مطابقة — دون استرداد إلكتروني عبر البوابة.',
    "remedyEn" TEXT NOT NULL DEFAULT 'When a right is confirmed, we replace the piece with a matching alternative — no electronic gateway refund.',
    "misuseAr" TEXT NOT NULL DEFAULT 'لا يشمل سوء الاستخدام أو سوء الحفظ، مثل التعرض لحرارة مباشرة أو رطوبة عالية.',
    "misuseEn" TEXT NOT NULL DEFAULT 'Misuse or poor storage is not covered — for example direct heat or high humidity.',
    "expertAr" TEXT NOT NULL DEFAULT 'في حال الشك يعود القرار لخبرائنا بعد فحص القطعة.',
    "expertEn" TEXT NOT NULL DEFAULT 'If there is doubt, our experts decide after inspecting the piece.',
    "forceMajeureAr" TEXT NOT NULL DEFAULT 'لا تغطي السياسة الكوارث والأحداث الطبيعية والحروب.',
    "forceMajeureEn" TEXT NOT NULL DEFAULT 'Disasters, natural events, and wars are not covered.',
    "conditionAr" TEXT NOT NULL DEFAULT 'لتغيير الرأي: يُشترط الحالة الأصلية دون استعمال ظاهر، مع فحص عند الاستلام. أي تلف ناتج عن الاستعمال قد يُرفض أو يُخصم من قيمة الاستبدال.',
    "conditionEn" TEXT NOT NULL DEFAULT 'For change-of-mind: original unused condition is required, with inspection on receipt. Use damage may be refused or deducted from the replacement value.',
    "packagingAr" TEXT NOT NULL DEFAULT 'يُفضَّل التغليف الأصلي أو تغليف آمن مماثل يحمي آلة هشة، مع تأمين شحن مناسب.',
    "packagingEn" TEXT NOT NULL DEFAULT 'Original or equivalent safe packing for a fragile instrument is required, with adequate shipping insurance.',
    "accessoriesAr" TEXT NOT NULL DEFAULT 'يجب إرجاع كل الملحقات المرفقة مع القطعة.',
    "accessoriesEn" TEXT NOT NULL DEFAULT 'All accessories supplied with the piece must be returned.',
    "returnShippingPayer" TEXT NOT NULL DEFAULT 'customer',
    "returnShippingAr" TEXT NOT NULL DEFAULT 'يتحمل المشتري شحن الإرجاع مع تأمين كافٍ ما لم يتّفق خلاف ذلك كتابةً.',
    "returnShippingEn" TEXT NOT NULL DEFAULT 'The buyer bears return shipping with adequate insurance unless otherwise agreed in writing.',
    "responseSlaDays" INTEGER NOT NULL DEFAULT 3,
    "responseSlaAr" TEXT NOT NULL DEFAULT 'نرد على طلب الإرجاع خلال مهلة العمل المذكورة في السياسة.',
    "responseSlaEn" TEXT NOT NULL DEFAULT 'We respond to return requests within the stated business-day SLA.',
    "noteAr" TEXT NOT NULL DEFAULT 'تُحسب نافذة تغيير الرأي من تاريخ تأكيد التسليم. يلزم رقم طلب التجزئة مع رقم الهاتف المسجّل.',
    "noteEn" TEXT NOT NULL DEFAULT 'The change-of-mind window starts on confirmed delivery. A retail order number and the registered phone are required.',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReturnPolicyConfig_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ReturnPolicyTier" (
    "id" TEXT NOT NULL,
    "minUsd" DECIMAL(12,2) NOT NULL,
    "maxUsd" DECIMAL(12,2),
    "windowDays" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "labelAr" TEXT NOT NULL DEFAULT '',
    "labelEn" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReturnPolicyTier_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ReturnPolicyTier_active_sortOrder_idx" ON "ReturnPolicyTier"("active", "sortOrder");

CREATE TABLE IF NOT EXISTS "ReturnRequest" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "retailRequestId" TEXT,
    "orderReference" TEXT NOT NULL DEFAULT '',
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL DEFAULT '',
    "claimKind" TEXT NOT NULL DEFAULT 'CHANGE_OF_MIND',
    "reason" TEXT NOT NULL DEFAULT '',
    "detail" TEXT NOT NULL DEFAULT '',
    "photoPaths" JSONB NOT NULL DEFAULT '[]',
    "catalogPriceUsd" DECIMAL(12,2) NOT NULL,
    "paidUsd" DECIMAL(12,2) NOT NULL,
    "priceUsd" DECIMAL(12,2) NOT NULL,
    "windowDays" INTEGER NOT NULL,
    "tierId" TEXT,
    "policySnapshot" JSONB,
    "windowStartsAt" TIMESTAMP(3),
    "windowEndsAt" TIMESTAMP(3),
    "deliveryStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "conditionOk" BOOLEAN NOT NULL DEFAULT false,
    "packagingOk" BOOLEAN NOT NULL DEFAULT false,
    "accessoriesOk" BOOLEAN NOT NULL DEFAULT false,
    "refundAmount" DECIMAL(12,2),
    "refundedAt" TIMESTAMP(3),
    "refundedByAdminId" TEXT,
    "refundedByName" TEXT NOT NULL DEFAULT '',
    "refundNote" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "adminNote" TEXT NOT NULL DEFAULT '',
    "locale" TEXT NOT NULL DEFAULT 'ar',
    "handoffMessageText" TEXT,
    "whatsAppDeepLink" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReturnRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ReturnRequestEvent" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "actorAdminId" TEXT,
    "actorLabel" TEXT NOT NULL DEFAULT '',
    "payload" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReturnRequestEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ReturnRequestEvent_requestId_createdAt_idx"
  ON "ReturnRequestEvent"("requestId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "ReturnRequestEvent" ADD CONSTRAINT "ReturnRequestEvent_requestId_fkey"
    FOREIGN KEY ("requestId") REFERENCES "ReturnRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "ReturnRequest_reference_key" ON "ReturnRequest"("reference");
CREATE INDEX IF NOT EXISTS "ReturnRequest_status_createdAt_idx" ON "ReturnRequest"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ReturnRequest_productId_idx" ON "ReturnRequest"("productId");
CREATE INDEX IF NOT EXISTS "ReturnRequest_customerPhone_idx" ON "ReturnRequest"("customerPhone");
CREATE INDEX IF NOT EXISTS "ReturnRequest_orderReference_idx" ON "ReturnRequest"("orderReference");

DO $$ BEGIN
  ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "ReturnRequest" ADD CONSTRAINT "ReturnRequest_retailRequestId_fkey"
    FOREIGN KEY ("retailRequestId") REFERENCES "RetailRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Seed singleton (disabled) + default USD change-of-mind tiers (idempotent).
INSERT INTO "ReturnPolicyConfig" ("id", "enabled", "updatedAt")
VALUES ('default', false, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "ReturnPolicyTier" ("id", "minUsd", "maxUsd", "windowDays", "sortOrder", "active", "labelAr", "labelEn", "updatedAt")
SELECT v.id, v."minUsd", v."maxUsd", v."windowDays", v."sortOrder", true, v."labelAr", v."labelEn", CURRENT_TIMESTAMP
FROM (VALUES
  ('rpt_under_100', 0::decimal, 99.99::decimal, 0, 10, 'أقل من 100$', 'Under $100'),
  ('rpt_100_150', 100::decimal, 150::decimal, 4, 20, '100–150$', '$100–150'),
  ('rpt_151_210', 151::decimal, 210::decimal, 7, 30, '151–210$', '$151–210'),
  ('rpt_211_400', 211::decimal, 400::decimal, 15, 40, '211–400$', '$211–400'),
  ('rpt_401_700', 401::decimal, 700::decimal, 20, 50, '401–700$', '$401–700'),
  ('rpt_701_plus', 701::decimal, NULL::decimal, 14, 60, '701$ فأكثر', '$701+')
) AS v(id, "minUsd", "maxUsd", "windowDays", "sortOrder", "labelAr", "labelEn")
WHERE NOT EXISTS (SELECT 1 FROM "ReturnPolicyTier" LIMIT 1);
