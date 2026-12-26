-- AlterTable
ALTER TABLE "Session" ADD COLUMN "inviteFileIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "inviteRuleIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

