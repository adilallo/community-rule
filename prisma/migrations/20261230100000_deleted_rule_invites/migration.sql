-- CreateTable
CREATE TABLE "DeletedRuleInvite" (
    "tokenHash" TEXT NOT NULL,
    "deletedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeletedRuleInvite_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateIndex
CREATE INDEX "DeletedRuleInvite_deletedAt_idx" ON "DeletedRuleInvite"("deletedAt");
