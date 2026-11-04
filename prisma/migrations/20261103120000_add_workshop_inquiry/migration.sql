-- CreateTable
CREATE TABLE "WorkshopInquiry" (
    "id" TEXT NOT NULL,
    "challenges" TEXT[],
    "challengeOther" TEXT,
    "unspokenQuestion" TEXT,
    "organizationName" TEXT NOT NULL,
    "organizationKind" TEXT NOT NULL,
    "memberCount" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT,
    "sourcePage" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "routeSuggestion" TEXT NOT NULL,
    "largeOrganization" BOOLEAN NOT NULL,
    "inboxNotifiedAt" TIMESTAMP(3),
    "confirmationSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkshopInquiry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WorkshopInquiry_email_idx" ON "WorkshopInquiry"("email");

-- CreateIndex
CREATE INDEX "WorkshopInquiry_createdAt_idx" ON "WorkshopInquiry"("createdAt");
