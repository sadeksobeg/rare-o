-- Additive only: the promo band becomes a carousel slide for the store and/or the traders.
ALTER TABLE "PromoBand"
  ADD COLUMN "audience" TEXT NOT NULL DEFAULT 'public',
  ADD COLUMN "theme" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "layout" TEXT NOT NULL DEFAULT 'split',
  ADD COLUMN "eyebrowAr" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "eyebrowEn" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "countdown" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "PromoBand_audience_status_idx" ON "PromoBand"("audience", "status");
