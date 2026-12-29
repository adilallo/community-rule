import { NextRequest, NextResponse } from "next/server";
import copy from "../../../../messages/en/deletedRuleCopy.json";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { attachmentDisposition } from "../../../../lib/server/attachmentDisposition";
import { prisma } from "../../../../lib/server/db";
import { deletedRuleCopyTokenMatches } from "../../../../lib/server/deletedRuleCopyToken";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../lib/server/env";
import { dbUnavailable } from "../../../../lib/server/responses";

type RouteContext = { params: Promise<{ id: string }> };

/** Plain text: people open this link from a mail, so JSON would face them. */
function noLongerHere(): NextResponse {
  return new NextResponse(copy.noLongerHere, {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}

export const GET = apiRoute<RouteContext>(
  "deletedRules.copy",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) return dbUnavailable();

    const { id } = await context.params;
    const { searchParams } = request.nextUrl;
    const endsAt = Number(searchParams.get("until"));
    const token = searchParams.get("t") ?? "";
    if (
      !deletedRuleCopyTokenMatches(id, endsAt, token, getSessionPepper()) ||
      endsAt <= Date.now()
    ) {
      return noLongerHere();
    }

    const stored = await prisma.deletedRuleCopy.findUnique({
      where: { id },
      select: { filename: true, pdf: true },
    });
    if (!stored?.pdf) return noLongerHere();

    return new NextResponse(Buffer.from(stored.pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": attachmentDisposition(stored.filename),
        "Cache-Control": "private, no-store",
      },
    });
  },
);
