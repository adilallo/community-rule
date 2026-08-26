-- AlterTable
ALTER TABLE "PublishedRule" ADD COLUMN "claimTokenHash" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "PublishedRule_claimTokenHash_key" ON "PublishedRule"("claimTokenHash");
