-- Area inside a governorate, and the country a deal ships to.
ALTER TABLE "RetailRequest" ADD COLUMN "destinationArea" TEXT;
ALTER TABLE "WholesaleRequest" ADD COLUMN "destinationArea" TEXT;
ALTER TABLE "DealProposal" ADD COLUMN "destinationCountry" TEXT;
