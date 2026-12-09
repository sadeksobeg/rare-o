-- How long an unfinished order may keep its pieces.
-- Existing orders stay on the old rule: held until someone cancels them.
CREATE TABLE IF NOT EXISTS "StockPolicy" (
  "id" TEXT NOT NULL DEFAULT 'house',
  "holdHours" INTEGER NOT NULL DEFAULT 24,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockPolicy_pkey" PRIMARY KEY ("id")
);

INSERT INTO "StockPolicy" ("id", "holdHours", "updatedAt")
VALUES ('house', 24, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

ALTER TABLE "RetailRequest" ADD COLUMN IF NOT EXISTS "stockHoldUntil" TIMESTAMP(3);
ALTER TABLE "RetailRequest" ADD COLUMN IF NOT EXISTS "stockReleasedAt" TIMESTAMP(3);
ALTER TABLE "WholesaleRequest" ADD COLUMN IF NOT EXISTS "stockHoldUntil" TIMESTAMP(3);
ALTER TABLE "WholesaleRequest" ADD COLUMN IF NOT EXISTS "stockReleasedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "RetailRequest_stockHoldUntil_idx" ON "RetailRequest"("stockHoldUntil");
CREATE INDEX IF NOT EXISTS "WholesaleRequest_stockHoldUntil_idx" ON "WholesaleRequest"("stockHoldUntil");
