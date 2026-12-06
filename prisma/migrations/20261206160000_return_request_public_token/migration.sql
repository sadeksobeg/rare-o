-- Additive only: secret customer track token for ReturnRequest (WA-first Phase 1).
-- No DROP / no destructive ALTER.

ALTER TABLE "ReturnRequest" ADD COLUMN IF NOT EXISTS "publicToken" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "ReturnRequest_publicToken_key" ON "ReturnRequest"("publicToken");
CREATE INDEX IF NOT EXISTS "ReturnRequest_publicToken_idx" ON "ReturnRequest"("publicToken");
