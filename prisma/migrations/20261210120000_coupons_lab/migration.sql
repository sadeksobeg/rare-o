-- Coupons lab: additive only (new tables + nullable/defaulted RetailRequest columns).
-- AlterTable
ALTER TABLE "RetailRequest" ADD COLUMN     "couponCampaignId" TEXT,
ADD COLUMN     "couponCode" TEXT,
ADD COLUMN     "couponFreeShipping" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "discountAmount" DECIMAL(65,30);

-- CreateTable
CREATE TABLE "CouponCampaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'seasonal',
    "type" TEXT NOT NULL DEFAULT 'percent',
    "value" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "maxDiscount" DECIMAL(65,30),
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "minSubtotal" DECIMAL(65,30),
    "scope" TEXT NOT NULL DEFAULT 'all',
    "scopeIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "excludeSale" BOOLEAN NOT NULL DEFAULT true,
    "eligibility" TEXT NOT NULL DEFAULT 'everyone',
    "usageLimit" INTEGER,
    "perPhoneLimit" INTEGER NOT NULL DEFAULT 1,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'draft',
    "template" TEXT NOT NULL DEFAULT 'ticket',
    "theme" TEXT NOT NULL DEFAULT 'night',
    "headlineAr" TEXT NOT NULL DEFAULT '',
    "headlineEn" TEXT NOT NULL DEFAULT '',
    "sublineAr" TEXT NOT NULL DEFAULT '',
    "sublineEn" TEXT NOT NULL DEFAULT '',
    "internalNote" TEXT NOT NULL DEFAULT '',
    "rejectReason" TEXT NOT NULL DEFAULT '',
    "listed" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CouponCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponCode" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "serial" INTEGER NOT NULL DEFAULT 0,
    "phoneKey" TEXT,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponAssignment" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "phoneKey" TEXT NOT NULL,
    "phoneDisplay" TEXT NOT NULL,
    "customerId" TEXT,
    "codeId" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "note" TEXT NOT NULL DEFAULT '',
    "createdById" TEXT,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponRedemption" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "codeId" TEXT NOT NULL,
    "retailRequestId" TEXT,
    "phoneKey" TEXT NOT NULL,
    "discountAmount" DECIMAL(65,30) NOT NULL,
    "currency" TEXT NOT NULL,
    "allocation" JSONB,
    "status" TEXT NOT NULL DEFAULT 'held',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),
    "releasedAt" TIMESTAMP(3),

    CONSTRAINT "CouponRedemption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponEvent" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "actorAdminId" TEXT,
    "note" TEXT NOT NULL DEFAULT '',
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CouponSettings" (
    "id" TEXT NOT NULL DEFAULT 'house',
    "launched" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CouponSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DropCampaign" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titleAr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "storyAr" TEXT NOT NULL DEFAULT '',
    "storyEn" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DropCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DropPrize" (
    "id" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "rarity" TEXT NOT NULL DEFAULT 'common',
    "labelAr" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 1,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "claimed" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DropPrize_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DropClaim" (
    "id" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "prizeId" TEXT NOT NULL,
    "phoneKey" TEXT NOT NULL,
    "codeId" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DropClaim_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CouponCampaign_status_category_idx" ON "CouponCampaign"("status", "category");

-- CreateIndex
CREATE UNIQUE INDEX "CouponCode_code_key" ON "CouponCode"("code");

-- CreateIndex
CREATE INDEX "CouponCode_campaignId_idx" ON "CouponCode"("campaignId");

-- CreateIndex
CREATE INDEX "CouponCode_phoneKey_idx" ON "CouponCode"("phoneKey");

-- CreateIndex
CREATE INDEX "CouponAssignment_phoneKey_idx" ON "CouponAssignment"("phoneKey");

-- CreateIndex
CREATE UNIQUE INDEX "CouponAssignment_campaignId_phoneKey_key" ON "CouponAssignment"("campaignId", "phoneKey");

-- CreateIndex
CREATE UNIQUE INDEX "CouponRedemption_retailRequestId_key" ON "CouponRedemption"("retailRequestId");

-- CreateIndex
CREATE INDEX "CouponRedemption_campaignId_status_idx" ON "CouponRedemption"("campaignId", "status");

-- CreateIndex
CREATE INDEX "CouponRedemption_phoneKey_idx" ON "CouponRedemption"("phoneKey");

-- CreateIndex
CREATE INDEX "CouponEvent_campaignId_createdAt_idx" ON "CouponEvent"("campaignId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DropCampaign_slug_key" ON "DropCampaign"("slug");

-- CreateIndex
CREATE INDEX "DropPrize_dropId_idx" ON "DropPrize"("dropId");

-- CreateIndex
CREATE INDEX "DropClaim_phoneKey_idx" ON "DropClaim"("phoneKey");

-- CreateIndex
CREATE UNIQUE INDEX "DropClaim_dropId_phoneKey_key" ON "DropClaim"("dropId", "phoneKey");

-- AddForeignKey
ALTER TABLE "CouponCode" ADD CONSTRAINT "CouponCode_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CouponCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponAssignment" ADD CONSTRAINT "CouponAssignment_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CouponCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponRedemption" ADD CONSTRAINT "CouponRedemption_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CouponCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponRedemption" ADD CONSTRAINT "CouponRedemption_codeId_fkey" FOREIGN KEY ("codeId") REFERENCES "CouponCode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CouponEvent" ADD CONSTRAINT "CouponEvent_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CouponCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropPrize" ADD CONSTRAINT "DropPrize_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "DropCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropPrize" ADD CONSTRAINT "DropPrize_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "CouponCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropClaim" ADD CONSTRAINT "DropClaim_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "DropCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropClaim" ADD CONSTRAINT "DropClaim_prizeId_fkey" FOREIGN KEY ("prizeId") REFERENCES "DropPrize"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The lab switch starts closed.
INSERT INTO "CouponSettings" ("id", "launched", "updatedAt") VALUES ('house', false, CURRENT_TIMESTAMP) ON CONFLICT ("id") DO NOTHING;
