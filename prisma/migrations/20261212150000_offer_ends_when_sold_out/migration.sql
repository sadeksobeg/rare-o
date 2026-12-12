-- Additive only: offers keep showing as before (false) until an admin turns this on.
ALTER TABLE "PublicCuratedOffer" ADD COLUMN "endsWhenSoldOut" BOOLEAN NOT NULL DEFAULT false;
