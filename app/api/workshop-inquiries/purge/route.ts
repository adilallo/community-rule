import { NextRequest } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { dbUnavailable, notFound, unauthorized } from "../../../../lib/server/responses";
import { bearerTokenMatches } from "../../../../lib/server/hash";
import { workshopInquiryPurgeToken } from "../../../../lib/server/workshopInquiryAdmin";
import {
  purgeExpiredWorkshopInquiries,
  retryPendingWorkshopInquiryMail,
} from "../../../../lib/server/workshopSignup";

export const POST = apiRoute("workshop-inquiries.purge", async (request: NextRequest) => {
  const token = workshopInquiryPurgeToken();
  if (!token) return notFound();

  if (!bearerTokenMatches(request.headers.get("authorization"), token)) {
    return unauthorized();
  }
  if (!isDatabaseConfigured()) return dbUnavailable();

  const retried = await retryPendingWorkshopInquiryMail();
  const deleted = await purgeExpiredWorkshopInquiries();

  return NextResponse.json({ ok: true, retried, deleted });
});
