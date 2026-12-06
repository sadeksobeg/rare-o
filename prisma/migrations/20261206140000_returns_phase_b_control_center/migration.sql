-- Additive only: Phase B returns Control Center (draft/publish + SLA switches + templates + product override).
-- No DROP / no destructive ALTER. Safe for dry-run then apply.

-- Product: optional custom change-of-mind window (null = use price tiers).
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "returnCustomWindowDays" INTEGER;

-- ReturnPolicyConfig: published live columns stay as-is; draft/previous + SLA chrome are new.
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "showOnPdp" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "photosEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "maxPhotos" INTEGER NOT NULL DEFAULT 4;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "inspectSlaDays" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "refundSlaDays" INTEGER NOT NULL DEFAULT 14;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "slaWarnPercent" INTEGER NOT NULL DEFAULT 80;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "alertBadgeEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "alertEmailEnabled" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "draftPayload" JSONB;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "previousPayload" JSONB;
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "draftUpdatedAt" TIMESTAMP(3);
ALTER TABLE "ReturnPolicyConfig" ADD COLUMN IF NOT EXISTS "publishedAt" TIMESTAMP(3);

-- Editable reply template library (seeded in app ensure).
CREATE TABLE IF NOT EXISTS "ReturnReplyTemplate" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "labelAr" TEXT NOT NULL DEFAULT '',
    "labelEn" TEXT NOT NULL DEFAULT '',
    "bodyAr" TEXT NOT NULL DEFAULT '',
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "system" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReturnReplyTemplate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ReturnReplyTemplate_key_key" ON "ReturnReplyTemplate"("key");
CREATE INDEX IF NOT EXISTS "ReturnReplyTemplate_active_sortOrder_idx" ON "ReturnReplyTemplate"("active", "sortOrder");
