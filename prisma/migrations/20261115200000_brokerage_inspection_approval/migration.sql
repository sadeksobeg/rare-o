-- Additive: the trader approves the inspection result before the purchase.
ALTER TABLE "BrokerageRequest" ADD COLUMN "inspectionApprovedAt" TIMESTAMP(3);
ALTER TABLE "BrokerageRequest" ADD COLUMN "inspectionApprovedVia" TEXT;
-- Requests already past the inspection step are treated as approved so they do not stall.
UPDATE "BrokerageRequest" SET "inspectionApprovedAt" = COALESCE("purchasedAt","updatedAt") WHERE "status" IN ('PURCHASED','AWAITING_PAYMENT','PAYMENT_CONFIRMED','SHIPPED','DELIVERED','CLOSED') AND "inspectionApprovedAt" IS NULL;
