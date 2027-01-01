-- CreateTable
CREATE TABLE "ArchivedRule" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "modules" JSONB NOT NULL,
    "removedAt" TIMESTAMP(3),

    CONSTRAINT "ArchivedRule_pkey" PRIMARY KEY ("id")
);
