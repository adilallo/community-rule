import { isDocumentEntry } from "../create/documentEntryGuards";
import { isDocumentSection } from "../create/documentSections";

/**
 * Summary line under tag rows: prefer API description; else first entry bodies (short).
 */
export function templateSummaryFromBody(
  description: string | null | undefined,
  body: unknown,
): string {
  const d = typeof description === "string" ? description.trim() : "";
  if (d.length > 0) return d;

  if (!body || typeof body !== "object") return "";
  const sections = (body as Record<string, unknown>).sections;
  if (!Array.isArray(sections)) return "";
  for (const s of sections) {
    if (!isDocumentSection(s)) continue;
    const first = s.entries[0];
    if (isDocumentEntry(first)) {
      const main = first.body.trim();
      if (main.length > 0) return main;
      const fromBlock = first.blocks?.[0]?.body?.trim();
      if (fromBlock && fromBlock.length > 0) return fromBlock;
    }
  }
  return "";
}
