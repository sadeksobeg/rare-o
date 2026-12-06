-- Additive: per-image cover focal point for framed previews (cards / thumbs / stage).
ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "focalX" DOUBLE PRECISION NOT NULL DEFAULT 50;
ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "focalY" DOUBLE PRECISION NOT NULL DEFAULT 50;
