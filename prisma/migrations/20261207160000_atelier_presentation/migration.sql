-- Private workshop commission presentation (additive).
CREATE TABLE "AtelierPresentation" (
    "id" TEXT NOT NULL,
    "publicToken" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "clientName" TEXT NOT NULL DEFAULT '',
    "modelNameAr" TEXT NOT NULL DEFAULT '',
    "modelNameEn" TEXT NOT NULL DEFAULT '',
    "modelNumber" TEXT NOT NULL DEFAULT '',
    "headlineAr" TEXT NOT NULL DEFAULT '',
    "headlineEn" TEXT NOT NULL DEFAULT '',
    "leadAr" TEXT NOT NULL DEFAULT '',
    "leadEn" TEXT NOT NULL DEFAULT '',
    "workshopNoteAr" TEXT NOT NULL DEFAULT '',
    "workshopNoteEn" TEXT NOT NULL DEFAULT '',
    "priceUsd" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "oudSpecs" JSONB,
    "heroImagePath" TEXT NOT NULL DEFAULT '',
    "sideImagePath" TEXT NOT NULL DEFAULT '',
    "whatsappE164" TEXT NOT NULL DEFAULT '',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AtelierPresentation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AtelierPresentation_publicToken_key" ON "AtelierPresentation"("publicToken");
CREATE INDEX "AtelierPresentation_status_idx" ON "AtelierPresentation"("status");
