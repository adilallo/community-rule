import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../../../lib/server/apiRoute";
import { attachmentDisposition } from "../../../../../../lib/server/attachmentDisposition";
import { prisma } from "../../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../../lib/server/env";
import { onePdfAtATime } from "../../../../../../lib/server/onePdfAtATime";
import { getPublicOrigin } from "../../../../../../lib/server/publicOrigin";
import {
  dbUnavailable,
  notFound,
  unauthorized,
} from "../../../../../../lib/server/responses";
import {
  RULE_READER_SELECT,
  logPrivilegedRuleRead,
  refuseRuleRequest,
  ruleReadAccess,
} from "../../../../../../lib/server/ruleAccess";
import { ruleExportTokenMatches } from "../../../../../../lib/server/ruleExportToken";
import { pdfLogoPath } from "../../../../../../lib/server/ruleLogoPath";
import { makeRulePdfInOwnProcess } from "../../../../../../lib/server/rulePdfProcess";
import { getSessionUser } from "../../../../../../lib/server/session";
import {
  RULE_MD_FILENAME,
  exportPdfFilename,
  exportStoredRuleAsMarkdown,
} from "../../../../../../lib/create/ruleExport";

type RouteContext = { params: Promise<{ id: string; format: string }> };

function documentRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** Refuses the request, or gives the Rule as it is now. */
async function readRuleToExport(request: NextRequest, id: string) {
  const row = await prisma.publishedRule.findUnique({
    where: { id },
    select: {
      ...RULE_READER_SELECT,
      title: true,
      summary: true,
      document: true,
      createdAt: true,
      exportTokenVersion: true,
      agreementRecordedAt: true,
      agreementDate: true,
      agreementHow: true,
      agreementChanged: true,
    },
  });
  // Read the session first so an admin's export is logged even when the
  // address also carries a mailed token.
  const user = await getSessionUser();
  if (!row) return { refused: user ? notFound() : unauthorized() };

  const token = request.nextUrl.searchParams.get("t") ?? "";
  let tokenOk = false;
  if (token.length > 0) {
    try {
      tokenOk = ruleExportTokenMatches(
        row.id,
        token,
        getSessionPepper(),
        row.exportTokenVersion,
      );
    } catch {
      tokenOk = false;
    }
  }

  const access = await ruleReadAccess(row, user);
  if (!tokenOk) {
    if (!user) return { refused: unauthorized() };
    if (row.userId !== user.id && !access.isAdmin) {
      return {
        refused: await refuseRuleRequest(
          row,
          user,
          "You do not have permission to export this rule",
        ),
      };
    }
  }

  const document = documentRecord(row.document);
  if (!document) return { refused: notFound() };
  return { row, document, access, tokenOk };
}

/** Only the refusal, so a waiting download does not keep the Rule in memory. */
async function refuseExport(
  request: NextRequest,
  id: string,
): Promise<NextResponse | undefined> {
  return (await readRuleToExport(request, id)).refused;
}

async function exportRule(
  request: NextRequest,
  id: string,
  format: "pdf" | "md",
): Promise<NextResponse> {
  const found = await readRuleToExport(request, id);
  if (found.refused) return found.refused;
  const { row, document, access, tokenOk } = found;
  await logPrivilegedRuleRead(
    row.id,
    access,
    request.nextUrl.pathname,
    !tokenOk,
  );

  const origin = getPublicOrigin(request);
  const source = {
    id: row.id,
    title: row.title,
    summary: row.summary,
    document,
    finishedAt: row.createdAt,
    agreementRecorded: row.agreementRecordedAt != null,
    agreementDate: row.agreementDate,
    agreementHow: row.agreementHow,
    agreementChanged: row.agreementChanged,
  };

  if (format === "pdf") {
    const logoPath = await pdfLogoPath(source);
    const pdf = await makeRulePdfInOwnProcess(
      { rule: source, origin, logoPath },
      request.signal,
    );
    return new NextResponse(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": attachmentDisposition(
          exportPdfFilename(row.title),
        ),
        "Cache-Control": "private, no-store",
      },
    });
  }

  const markdown = exportStoredRuleAsMarkdown(source, origin);
  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": attachmentDisposition(RULE_MD_FILENAME),
      "Cache-Control": "private, no-store",
    },
  });
}

export const GET = apiRoute<RouteContext>(
  "rules.export",
  async (request: NextRequest, context) => {
    if (!isDatabaseConfigured()) return dbUnavailable();

    const { id, format } = await context.params;
    if (format === "md") return exportRule(request, id, format);
    if (format !== "pdf") return notFound();

    const refused = await refuseExport(request, id);
    if (refused) return refused;
    const browserHasGone = () => request.signal.aborted;
    // Nobody reads this answer.
    const noAnswer = () => new NextResponse(null, { status: 499 });
    return onePdfAtATime(
      prisma,
      async () => {
        if (browserHasGone()) return noAnswer();
        try {
          return await exportRule(request, id, format);
        } catch (err) {
          if (browserHasGone()) return noAnswer();
          throw err;
        }
      },
      browserHasGone,
    );
  },
);
