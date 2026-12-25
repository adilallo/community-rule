-- AlterTable
ALTER TABLE "PublishedRule" ADD COLUMN "deletingSince" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "RuleStakeholder" ADD COLUMN "copyTryAt" TIMESTAMP(3),
ADD COLUMN "copyRefusals" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "DeletedRuleCopy" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "pdf" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeletedRuleCopy_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DeletedRuleCopy_ruleId_key" ON "DeletedRuleCopy"("ruleId");

-- CreateIndex
CREATE INDEX "DeletedRuleCopy_expiresAt_idx" ON "DeletedRuleCopy"("expiresAt");

-- CreateIndex
CREATE INDEX "PublishedRule_deletingSince_idx" ON "PublishedRule"("deletingSince");
