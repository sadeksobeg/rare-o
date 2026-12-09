-- Split house stock into offer and held pools. Retail stays stockQuantity.
-- Existing rows gain zeros; their sellable quantity is not rewritten.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "stockOffer" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "stockHeld" INTEGER NOT NULL DEFAULT 0;
