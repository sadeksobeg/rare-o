-- Additive: support can disable an admin account without deleting anything.
ALTER TABLE "AdminUser" ADD COLUMN "disabledAt" TIMESTAMP(3);
ALTER TABLE "AdminUser" ADD COLUMN "disabledReason" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminUser" ADD COLUMN "disabledById" TEXT;
