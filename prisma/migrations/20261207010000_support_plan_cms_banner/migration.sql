-- Support plan CMS + admin-wide announcement banner (additive)

CREATE TABLE IF NOT EXISTS "SupportPlanContent" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "pageTitleAr" TEXT NOT NULL DEFAULT '',
    "pageTitleEn" TEXT NOT NULL DEFAULT '',
    "pageLeadAr" TEXT NOT NULL DEFAULT '',
    "pageLeadEn" TEXT NOT NULL DEFAULT '',
    "heroNoteAr" TEXT NOT NULL DEFAULT '',
    "heroNoteEn" TEXT NOT NULL DEFAULT '',
    "coversTitleAr" TEXT NOT NULL DEFAULT '',
    "coversTitleEn" TEXT NOT NULL DEFAULT '',
    "featuresJson" TEXT NOT NULL DEFAULT '[]',
    "showMembershipCard" BOOLEAN NOT NULL DEFAULT true,
    "showMonthStats" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupportPlanContent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AdminAnnouncementBanner" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "textAr" TEXT NOT NULL DEFAULT '',
    "textEn" TEXT NOT NULL DEFAULT '',
    "href" TEXT NOT NULL DEFAULT '',
    "tone" TEXT NOT NULL DEFAULT 'info',
    "speed" TEXT NOT NULL DEFAULT 'normal',
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAnnouncementBanner_pkey" PRIMARY KEY ("id")
);
