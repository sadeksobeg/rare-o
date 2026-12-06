-- Additive only: admin roles, staff retainer + payments, internal team channel.
ALTER TABLE "AdminUser" ADD COLUMN IF NOT EXISTS "role" TEXT NOT NULL DEFAULT 'admin';

-- The earliest admin account becomes the owner (no-op if an owner already exists).
UPDATE "AdminUser" SET "role" = 'owner'
WHERE "id" = (SELECT "id" FROM "AdminUser" ORDER BY "createdAt" ASC LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM "AdminUser" WHERE "role" = 'owner');

CREATE TABLE IF NOT EXISTS "StaffSubscription" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "monthlyFee" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "startDate" TIMESTAMP(3) NOT NULL,
    "dueDay" INTEGER NOT NULL DEFAULT 1,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "endedAt" TIMESTAMP(3),
    "note" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "StaffSubscription_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StaffSubscription_adminId_key" ON "StaffSubscription"("adminId");

CREATE TABLE IF NOT EXISTS "StaffPayment" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "periodMonth" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "paidAt" TIMESTAMP(3) NOT NULL,
    "method" TEXT NOT NULL DEFAULT '',
    "reference" TEXT NOT NULL DEFAULT '',
    "note" TEXT NOT NULL DEFAULT '',
    "recordedByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StaffPayment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "StaffPayment_subscriptionId_periodMonth_key" ON "StaffPayment"("subscriptionId", "periodMonth");
CREATE INDEX IF NOT EXISTS "StaffPayment_paidAt_idx" ON "StaffPayment"("paidAt");
DO $$ BEGIN
  ALTER TABLE "StaffPayment" ADD CONSTRAINT "StaffPayment_subscriptionId_fkey"
    FOREIGN KEY ("subscriptionId") REFERENCES "StaffSubscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "StaffMessage" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'note',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StaffMessage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "StaffMessage_createdAt_idx" ON "StaffMessage"("createdAt");

CREATE TABLE IF NOT EXISTS "StaffChannelRead" (
    "adminId" TEXT NOT NULL,
    "lastReadAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StaffChannelRead_pkey" PRIMARY KEY ("adminId")
);
