-- Additive: optional brand-stage derivative path (cutout on house backdrop).
ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "stagePath" TEXT;
