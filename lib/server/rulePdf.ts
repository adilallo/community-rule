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

export type MakeRulePdf = (
  _input: RulePdfInput,
) => Promise<Uint8Array<ArrayBuffer>>;

/**
 * Makes the PDF in this process, which then keeps much of the memory it took.
 * The app uses `makeRulePdfInOwnProcess`.
 */
export const makeRulePdf: MakeRulePdf = async ({ rule, origin, logoPath }) =>
  new Uint8Array(
    await buildStoredRulePdfBytes(rule, origin, readPdfFont, async () =>
      logoPath ? readPdfLogo(logoPath) : null,
    ),
  );
