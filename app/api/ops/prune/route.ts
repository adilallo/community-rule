import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { prisma } from "../../../../lib/server/db";
import { getOpsPruneToken, isDatabaseConfigured } from "../../../../lib/server/env";
import { bearerTokenMatches } from "../../../../lib/server/hash";
import { pruneExpiredRecords } from "../../../../lib/server/pruneExpiredRecords";
import {
  dbUnavailable,
  notFound,
  serverMisconfigured,
  unauthorized,
} from "../../../../lib/server/responses";
import { deleteDiskFilesForUploadIds } from "../../../../lib/server/uploads/deleteUploadedFiles";
import { getUploadRootFromEnv } from "../../../../lib/server/uploads/uploadRoot";
import { retryPendingWorkshopInquiryMail } from "../../../../lib/server/workshopSignup";

export const POST = apiRoute("ops.prune", async (request: NextRequest) => {
  const token = getOpsPruneToken();
  if (!token) return notFound();

  if (!bearerTokenMatches(request.headers.get("authorization"), token)) {
    return unauthorized();
  }
  if (!isDatabaseConfigured()) return dbUnavailable();
  if (!getUploadRootFromEnv()) return serverMisconfigured();

  const retried = await retryPendingWorkshopInquiryMail();
  const pruned = await pruneExpiredRecords(prisma, new Date(), {
    deleteUploadFiles: deleteDiskFilesForUploadIds,
  });

  return NextResponse.json({ ok: true, retried, ...pruned });
});
