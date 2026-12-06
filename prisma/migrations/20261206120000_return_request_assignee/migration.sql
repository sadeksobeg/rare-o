-- Additive only: assignee columns for returns admin work queue (Phase A).
-- No DROP / no destructive ALTER. Safe for dry-run then apply.

ALTER TABLE "ReturnRequest" ADD COLUMN IF NOT EXISTS "assigneeAdminId" TEXT;
ALTER TABLE "ReturnRequest" ADD COLUMN IF NOT EXISTS "assigneeName" TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS "ReturnRequest_assigneeAdminId_status_idx"
  ON "ReturnRequest"("assigneeAdminId", "status");
