-- AlterTable
ALTER TABLE "PublishedRule" ADD COLUMN "deletingSince" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "RuleStakeholder" ADD COLUMN "copyTryAt" TIMESTAMP(3),
ADD COLUMN "copyTries" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "copyRefusedSince" TIMESTAMP(3),
ADD COLUMN "copyFailure" TEXT;

-- CreateTable
CREATE TABLE "DeletedRuleCopy" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "pdf" BYTEA,
    "pdfTryAt" TIMESTAMP(3),
    "pdfTries" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeletedRuleCopy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobLease" (
    "name" TEXT NOT NULL,
    "holder" TEXT NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "hour" TIMESTAMPTZ(3),
    "done" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "JobLease_pkey" PRIMARY KEY ("name")
);

-- CreateIndex
CREATE UNIQUE INDEX "DeletedRuleCopy_ruleId_key" ON "DeletedRuleCopy"("ruleId");

-- CreateIndex
CREATE INDEX "DeletedRuleCopy_expiresAt_idx" ON "DeletedRuleCopy"("expiresAt");

-- CreateIndex
CREATE INDEX "PublishedRule_deletingSince_idx" ON "PublishedRule"("deletingSince");
