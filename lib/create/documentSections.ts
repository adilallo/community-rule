import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import { isDocumentEntry } from "./documentEntryGuards";
import { RULE_SECTION_CATEGORY } from "./ruleSectionCategory";

export const PUBLISH_FALLBACK_OVERVIEW_CATEGORY = "Overview";

/** No Rule prints this section; older stored documents may still hold it. */
const RETIRED_SHARED_TERMS_CATEGORY = "Shared terms";

export function isDocumentSection(x: unknown): x is CommunityRuleSection {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (typeof o.categoryName !== "string") return false;
  if (!Array.isArray(o.entries)) return false;
  return o.entries.every(isDocumentEntry);
}

/** Read `document.sections` from a stored published payload for display. */
export function parseDocumentSectionsForDisplay(
  document: unknown,
): CommunityRuleSection[] {
  if (!document || typeof document !== "object") return [];
  const sections = (document as Record<string, unknown>).sections;
  if (!Array.isArray(sections)) return [];
  return sections.filter(isDocumentSection).map((section) => ({
    ...section,
    entries: section.entries.map((entry) => ({
      ...entry,
      body: typeof entry.body === "string" ? entry.body : "",
    })),
  }));
}

/**
 * Those of `document.sections` that a Rule prints. The stored core values take
 * the place of a Values section.
 */
export function printedDocumentSections(
  document: Record<string, unknown>,
): CommunityRuleSection[] {
  const hasPublishedCoreValues =
    Array.isArray(document.coreValues) && document.coreValues.length > 0;
  return parseDocumentSectionsForDisplay(document).filter(
    (s) =>
      s.categoryName !== PUBLISH_FALLBACK_OVERVIEW_CATEGORY &&
      s.categoryName !== RETIRED_SHARED_TERMS_CATEGORY &&
      !(
        hasPublishedCoreValues &&
        s.categoryName === RULE_SECTION_CATEGORY.values
      ),
  );
}
