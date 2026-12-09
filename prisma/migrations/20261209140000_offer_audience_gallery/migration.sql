-- Offer audience, plate flag, and extra frames. No row rewrites:
-- existing offers stay audience "both" with an empty gallery.
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "imagePlate" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "gallery" JSONB NOT NULL DEFAULT '[]';
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "audience" TEXT NOT NULL DEFAULT 'both';
CREATE INDEX IF NOT EXISTS "PublicCuratedOffer_audience_status_idx" ON "PublicCuratedOffer"("audience", "status");
