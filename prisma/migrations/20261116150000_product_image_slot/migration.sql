-- Additive: named media slots for the product studio
ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "slot" TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS "ProductImage_productId_slot_idx" ON "ProductImage"("productId", "slot");
