-- Remember which pile a wholesale line reserved.
-- Existing rows were taken from retail, so they return there on cancel.
ALTER TABLE "WholesaleRequestLine" ADD COLUMN IF NOT EXISTS "stockPool" TEXT NOT NULL DEFAULT 'retail';
