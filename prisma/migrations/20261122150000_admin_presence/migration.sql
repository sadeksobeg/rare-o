-- Additive only: admin presence (online / last seen) and its event timeline.
ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastSeenAt" TIMESTAMP(3);
ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastSeenPath" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastSeenIp" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastUserAgent" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "AdminPresenceEvent" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "path" TEXT NOT NULL DEFAULT '',
    "ip" TEXT NOT NULL DEFAULT '',
    "userAgent" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminPresenceEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AdminPresenceEvent_createdAt_idx" ON "AdminPresenceEvent"("createdAt");
CREATE INDEX IF NOT EXISTS "AdminPresenceEvent_adminId_createdAt_idx" ON "AdminPresenceEvent"("adminId", "createdAt");
