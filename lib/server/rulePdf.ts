import { buildStoredRulePdfBytes } from "../create/ruleExport";
import type { RuleExportSource } from "../create/ruleExportModel";
import { readPdfFont } from "./pdfFonts";
import { readPdfLogo } from "./pdfLogo";

/** All a PDF is made from, so that nothing here asks the database. */
export type RulePdfInput = {
  rule: RuleExportSource;
  origin: string;
  logoPath: string | null;
};

/**
 * Makes the PDF in this process, which then keeps much of the memory it took.
 * The app and the hourly job use `makeRulePdfInOwnProcess`.
 */
export async function makeRulePdf({
  rule,
  origin,
  logoPath,
}: RulePdfInput): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(
    await buildStoredRulePdfBytes(rule, origin, readPdfFont, async () =>
      logoPath ? readPdfLogo(logoPath) : null,
    ),
  );
}
