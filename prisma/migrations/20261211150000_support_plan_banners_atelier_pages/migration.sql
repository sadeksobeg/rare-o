-- Additive only. Existing plan content keeps its look (ink) and default
-- section order; existing atelier pages keep their token, look (night) and
-- get an empty internal label.
ALTER TABLE "SupportPlanContent" ADD COLUMN IF NOT EXISTS "themeKey" TEXT NOT NULL DEFAULT 'ink';
ALTER TABLE "SupportPlanContent" ADD COLUMN IF NOT EXISTS "sectionsJson" TEXT NOT NULL DEFAULT '[]';

CREATE TABLE IF NOT EXISTS "SupportPlanBanner" (
    "id" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "template" TEXT NOT NULL DEFAULT 'aurora',
    "eyebrowAr" TEXT NOT NULL DEFAULT '',
    "eyebrowEn" TEXT NOT NULL DEFAULT '',
    "titleAr" TEXT NOT NULL DEFAULT '',
    "titleEn" TEXT NOT NULL DEFAULT '',
    "bodyAr" TEXT NOT NULL DEFAULT '',
    "bodyEn" TEXT NOT NULL DEFAULT '',
    "ctaAr" TEXT NOT NULL DEFAULT '',
    "ctaEn" TEXT NOT NULL DEFAULT '',
    "href" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SupportPlanBanner_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "SupportPlanBanner_enabled_sortOrder_idx" ON "SupportPlanBanner"("enabled", "sortOrder");

ALTER TABLE "AtelierPresentation" ADD COLUMN IF NOT EXISTS "label" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AtelierPresentation" ADD COLUMN IF NOT EXISTS "themeKey" TEXT NOT NULL DEFAULT 'night';
