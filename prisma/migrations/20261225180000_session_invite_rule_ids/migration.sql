-- AlterTable
ALTER TABLE "Session" ADD COLUMN "inviteRuleIds" TEXT[] DEFAULT ARRAY[]::TEXT[];

