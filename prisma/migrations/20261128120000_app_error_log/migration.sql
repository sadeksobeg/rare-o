-- Additive only: errors seen by the app (server and browser), grouped by fingerprint, for the support console.
CREATE TABLE "AppErrorLog" (
    "id" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "digest" TEXT NOT NULL DEFAULT '',
    "path" TEXT NOT NULL DEFAULT '',
    "detail" TEXT NOT NULL DEFAULT '',
    "userAgent" TEXT NOT NULL DEFAULT '',
    "count" INTEGER NOT NULL DEFAULT 1,
    "firstAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    CONSTRAINT "AppErrorLog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AppErrorLog_fingerprint_key" ON "AppErrorLog"("fingerprint");
CREATE INDEX "AppErrorLog_resolvedAt_lastAt_idx" ON "AppErrorLog"("resolvedAt", "lastAt");
