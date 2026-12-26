-- AlterTable
ALTER TABLE "PublishedRule" ADD COLUMN "awaitsFirstInvite" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "WeeklyCount" (
    "weekStart" DATE NOT NULL,
    "started" INTEGER NOT NULL DEFAULT 0,
    "saveLinks" INTEGER NOT NULL DEFAULT 0,
    "finished" INTEGER NOT NULL DEFAULT 0,
    "firstInvited" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WeeklyCount_pkey" PRIMARY KEY ("weekStart")
);
