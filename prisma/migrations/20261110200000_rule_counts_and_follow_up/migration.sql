-- AlterTable
ALTER TABLE "PublishedRule" ADD COLUMN "communityLocation" TEXT;
ALTER TABLE "PublishedRule" ADD COLUMN "orgType" TEXT;
ALTER TABLE "PublishedRule" ADD COLUMN "followUpEmailSentAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "PublishedRule_orgType_communityLocation_idx" ON "PublishedRule"("orgType", "communityLocation");

-- CreateIndex
CREATE INDEX "PublishedRule_followUpEmailSentAt_createdAt_idx" ON "PublishedRule"("followUpEmailSentAt", "createdAt");
