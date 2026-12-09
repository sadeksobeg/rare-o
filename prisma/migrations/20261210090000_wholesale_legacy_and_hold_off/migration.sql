-- Additive only. Keeps live behaviour unchanged after the pile split.
-- 1) Existing products keep sending wholesale orders to the retail pile until the
--    admin saves a wholesale-offer quantity for them.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "wholesaleFromOffer" BOOLEAN NOT NULL DEFAULT false;

-- 2) The hold timer starts off (0 = held until completed or cancelled by hand, as before).
--    On production the row is created by the previous migration in this same release,
--    so the 24 here is the seed value, not an hour the admin chose.
ALTER TABLE "StockPolicy" ALTER COLUMN "holdHours" SET DEFAULT 0;
UPDATE "StockPolicy" SET "holdHours" = 0 WHERE "id" = 'house' AND "holdHours" = 24;
