-- Admin announcement banner studio fields (additive)

ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "titleAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "titleEn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "ctaAr" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "ctaEn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "template" TEXT NOT NULL DEFAULT 'plum';
ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "mode" TEXT NOT NULL DEFAULT 'marquee';
ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "startsAt" TIMESTAMP(3);
ALTER TABLE "AdminAnnouncementBanner" ADD COLUMN IF NOT EXISTS "endsAt" TIMESTAMP(3);
