-- Additive only: an optional wholesale price for traders on an offer.
ALTER TABLE "PublicCuratedOffer" ADD COLUMN "traderPrice" DECIMAL(65,30);
ALTER TABLE "PublicCuratedOffer" ADD COLUMN "traderCurrency" TEXT;
