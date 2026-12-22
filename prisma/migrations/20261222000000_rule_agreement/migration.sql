-- AlterTable
ALTER TABLE "PublishedRule" ADD COLUMN "agreementRecordedAt" TIMESTAMP(3),
ADD COLUMN "agreementDate" TEXT,
ADD COLUMN "agreementHow" TEXT;
