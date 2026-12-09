-- Additive flag. Existing rows stay NULL so their stored specs, prices, and images are untouched.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "showOudAnatomy" BOOLEAN;
