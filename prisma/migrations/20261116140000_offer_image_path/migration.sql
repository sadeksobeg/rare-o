-- Additive: optional cover image for curated public offers
ALTER TABLE "PublicCuratedOffer" ADD COLUMN IF NOT EXISTS "imagePath" TEXT;
