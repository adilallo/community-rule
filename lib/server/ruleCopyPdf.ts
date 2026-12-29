import type { PrismaClient } from "@prisma/client";
import {
  buildStoredRulePdfBytes,
  exportPdfFilename,
} from "../create/ruleExport";
import { onePdfAtATime } from "./onePdfAtATime";
import { readPdfFont } from "./pdfFonts";
import { readPdfLogo } from "./pdfLogo";

const RULE_TO_DELETE_SELECT = {
  id: true,
  title: true,
  summary: true,
  document: true,
  createdAt: true,
  updatedAt: true,
  agreementRecordedAt: true,
  agreementDate: true,
  agreementHow: true,
  agreementChanged: true,
} as const;

export type RuleCopy = {
  ruleId: string;
  /** The version in the PDF. */
  updatedAt: Date;
  title: string;
  filename: string;
  /** `null` when it is still to be made, just before the first mail. */
  pdf: Uint8Array<ArrayBuffer> | null;
};

/**
 * `null` when the Rule is gone, or when `mayStart` says no once it is this PDF's
 * turn. Throws when it cannot be made.
 */
export function makeRuleCopy(
  db: PrismaClient,
  ruleId: string,
  origin: string,
  mayStart?: () => Promise<boolean>,
): Promise<(RuleCopy & { pdf: Uint8Array<ArrayBuffer> }) | null> {
  return onePdfAtATime(db, async () => {
    if (mayStart && !(await mayStart())) return null;
    const rule = await db.publishedRule.findUnique({
      where: { id: ruleId },
      select: RULE_TO_DELETE_SELECT,
    });
    if (!rule) return null;
    const { document } = rule;
    if (!document || typeof document !== "object" || Array.isArray(document)) {
      throw new Error("The Rule has no content to export");
    }
    const bytes = await buildStoredRulePdfBytes(
      {
        id: rule.id,
        title: rule.title,
        summary: rule.summary,
        document: document as Record<string, unknown>,
        finishedAt: rule.createdAt,
        agreementRecorded: rule.agreementRecordedAt != null,
        agreementDate: rule.agreementDate,
        agreementHow: rule.agreementHow,
        agreementChanged: rule.agreementChanged,
      },
      origin,
      readPdfFont,
      (url) => readPdfLogo(rule.id, url),
    );
    return {
      ruleId,
      updatedAt: rule.updatedAt,
      title: rule.title,
      filename: exportPdfFilename(rule.title),
      pdf: new Uint8Array(bytes),
    };
  });
}
