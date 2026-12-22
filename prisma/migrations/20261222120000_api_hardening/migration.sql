-- AlterTable
ALTER TABLE "Session" ADD COLUMN "kind" TEXT NOT NULL DEFAULT 'login',
ADD COLUMN "pendingGuestClaimHashes" JSONB;

-- AlterTable
ALTER TABLE "MagicLinkToken" ADD COLUMN "guestClaimHashes" JSONB;
