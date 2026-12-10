-- Additive only. Existing offers keep their look (edition), have no window
-- (always shown while published) and no ribbon, points or alt text.
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "template" TEXT NOT NULL DEFAULT 'edition';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "startsAt" TIMESTAMP(3);
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "endsAt" TIMESTAMP(3);
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "badgeAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "badgeEn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "highlightsAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "highlightsEn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "imageAltAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "imageAltEn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "countdown" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "PublicCuratedOffer_status_startsAt_endsAt_idx" ON "PublicCuratedOffer"("status", "startsAt", "endsAt");
