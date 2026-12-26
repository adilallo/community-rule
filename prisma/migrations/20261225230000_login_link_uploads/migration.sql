-- AlterTable
ALTER TABLE "MagicLinkToken" ADD COLUMN "draftUploadIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
