-- Additive: model name + number engraved on the oud and shown on catalog cards.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "modelNameAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "modelNameEn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "modelNumber" TEXT NOT NULL DEFAULT '';
