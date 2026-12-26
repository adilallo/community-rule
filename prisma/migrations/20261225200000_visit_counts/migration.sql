-- CreateTable
CREATE TABLE "PageVisitCount" (
    "day" DATE NOT NULL,
    "page" TEXT NOT NULL,
    "visits" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PageVisitCount_pkey" PRIMARY KEY ("day","page")
);

-- CreateTable
CREATE TABLE "OutsideSiteCount" (
    "weekStart" DATE NOT NULL,
    "site" TEXT NOT NULL,
    "visits" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "OutsideSiteCount_pkey" PRIMARY KEY ("weekStart","site")
);
