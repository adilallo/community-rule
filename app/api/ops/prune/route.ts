import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { prisma } from "../../../../lib/server/db";
import { getOpsPruneToken, isDatabaseConfigured } from "../../../../lib/server/env";
import { pruneExpiredRecords } from "../../../../lib/server/pruneExpiredRecords";
import { dbUnavailable, notFound, unauthorized } from "../../../../lib/server/responses";
import { retryPendingWorkshopInquiryMail } from "../../../../lib/server/workshopSignup";

export const POST = apiRoute("ops.prune", async (request: NextRequest) => {
  const token = getOpsPruneToken();
  if (!token) return notFound();

  const header = request.headers.get("authorization") ?? "";
  if (header !== `Bearer ${token}`) return unauthorized();
  if (!isDatabaseConfigured()) return dbUnavailable();

  const retried = await retryPendingWorkshopInquiryMail();
  const pruned = await pruneExpiredRecords(prisma);

  return NextResponse.json({ ok: true, retried, ...pruned });
});
