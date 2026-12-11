-- Additive: a change stamp live team-channel clients sync on.
ALTER TABLE "StaffMessage" ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX "StaffMessage_updatedAt_idx" ON "StaffMessage"("updatedAt");
