-- Additive: team channel replies, priority, record links, edits, soft delete,
-- read receipts and attachments. No existing column changes.
ALTER TABLE "StaffMessage" ADD COLUMN "parentId" TEXT;
ALTER TABLE "StaffMessage" ADD COLUMN "priority" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StaffMessage" ADD COLUMN "refType" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StaffMessage" ADD COLUMN "refId" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StaffMessage" ADD COLUMN "refLabel" TEXT NOT NULL DEFAULT '';
ALTER TABLE "StaffMessage" ADD COLUMN "resolvedById" TEXT;
ALTER TABLE "StaffMessage" ADD COLUMN "resolvedAt" TIMESTAMP(3);
ALTER TABLE "StaffMessage" ADD COLUMN "editedAt" TIMESTAMP(3);
ALTER TABLE "StaffMessage" ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TABLE "StaffMessage" ADD COLUMN "deletedById" TEXT;

CREATE INDEX "StaffMessage_parentId_idx" ON "StaffMessage"("parentId");
CREATE INDEX "StaffMessage_refType_refId_idx" ON "StaffMessage"("refType", "refId");

CREATE TABLE "StaffMessageRead" (
    "messageId" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffMessageRead_pkey" PRIMARY KEY ("messageId","adminId")
);
CREATE INDEX "StaffMessageRead_adminId_readAt_idx" ON "StaffMessageRead"("adminId", "readAt");

CREATE TABLE "StaffMessageAttachment" (
    "id" TEXT NOT NULL,
    "messageId" TEXT,
    "uploaderId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffMessageAttachment_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StaffMessageAttachment_storageKey_key" ON "StaffMessageAttachment"("storageKey");
CREATE INDEX "StaffMessageAttachment_messageId_idx" ON "StaffMessageAttachment"("messageId");
ALTER TABLE "StaffMessageAttachment" ADD CONSTRAINT "StaffMessageAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "StaffMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
