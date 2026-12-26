-- AlterTable
ALTER TABLE "PublishedRule" ADD COLUMN "communityPlace" JSONB;

-- CreateTable
CREATE TABLE "Place" (
    "id" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "county" TEXT,
    "state" TEXT,
    "country" TEXT NOT NULL,
    "population" INTEGER NOT NULL,
    "search" TEXT COLLATE "C" NOT NULL,
    "listed" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Place_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Place_search_idx" ON "Place"("search");
