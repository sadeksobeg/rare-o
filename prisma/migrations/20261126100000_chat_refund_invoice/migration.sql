-- Additive only.
ALTER TABLE "RetailRequest" ADD COLUMN "refundDueAt" TIMESTAMP(3), ADD COLUMN "refundedAt" TIMESTAMP(3), ADD COLUMN "refundNote" TEXT NOT NULL DEFAULT '';
ALTER TABLE "DealProposal" ADD COLUMN "refundDueAt" TIMESTAMP(3), ADD COLUMN "refundedAt" TIMESTAMP(3), ADD COLUMN "refundNote" TEXT NOT NULL DEFAULT '';
ALTER TABLE "BrokerageRequest" ADD COLUMN "refundDueAt" TIMESTAMP(3), ADD COLUMN "refundedAt" TIMESTAMP(3), ADD COLUMN "refundNote" TEXT NOT NULL DEFAULT '';
ALTER TABLE "WholesaleRequest" ADD COLUMN "refundDueAt" TIMESTAMP(3), ADD COLUMN "refundedAt" TIMESTAMP(3), ADD COLUMN "refundNote" TEXT NOT NULL DEFAULT '';
ALTER TABLE "WholesaleRequest" ADD COLUMN "receivedAt" TIMESTAMP(3);
ALTER TABLE "TraderAccount" ADD COLUMN "contactPreference" TEXT NOT NULL DEFAULT 'auto', ADD COLUMN "phoneSubmitted" TEXT, ADD COLUMN "phoneSubmittedAt" TIMESTAMP(3), ADD COLUMN "phoneRequestedAt" TIMESTAMP(3);
CREATE TABLE "InvoiceDocument" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "recordId" TEXT NOT NULL,
    "draft" JSONB,
    "issued" JSONB,
    "issuedAt" TIMESTAMP(3),
    "revision" INTEGER NOT NULL DEFAULT 0,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "InvoiceDocument_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "InvoiceDocument_kind_recordId_key" ON "InvoiceDocument"("kind", "recordId");
