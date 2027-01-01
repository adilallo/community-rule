import type { PublishedMethodSelections } from "./buildPublishPayload";
import { printedDocumentSections } from "./documentSections";
import { RULE_SECTION_CATEGORY } from "./ruleSectionCategory";

const CATEGORY_OF_METHOD: Record<keyof PublishedMethodSelections, string> = {
  communication: RULE_SECTION_CATEGORY.communication,
  membership: RULE_SECTION_CATEGORY.membership,
  decisionApproaches: RULE_SECTION_CATEGORY.decisionMaking,
  conflictManagement: RULE_SECTION_CATEGORY.conflictManagement,
};

const hasLabel = (row: { label?: unknown } | null) =>
  typeof row?.label === "string" && row.label.trim().length > 0;

/**
 * How many values and other cards a published Rule prints. Must give the same
 * numbers as `parsePublishedDocumentForCommunityRuleDisplay`, which brings the
 * texts of the whole card library into every page that asks.
 */
export function ruleEntryCounts(document: unknown): {
  values: number;
  cards: number;
} {
  if (!document || typeof document !== "object") return { values: 0, cards: 0 };
  const doc = document as Record<string, unknown>;

  let sections = printedDocumentSections(doc).map(
    ({ categoryName, entries }) => ({ categoryName, count: entries.length }),
  );
  if (Array.isArray(doc.coreValues)) {
    sections.push({
      categoryName: RULE_SECTION_CATEGORY.values,
      count: doc.coreValues.filter(hasLabel).length,
    });
  }
  const methods = doc.methodSelections as
    | PublishedMethodSelections
    | null
    | undefined;
  for (const [group, categoryName] of Object.entries(CATEGORY_OF_METHOD)) {
    const picked = methods?.[group as keyof PublishedMethodSelections];
    if (!picked?.length) continue;
    sections = sections.filter((s) => s.categoryName !== categoryName);
    sections.push({ categoryName, count: picked.length });
  }

  let values = 0;
  let cards = 0;
  for (const { categoryName, count } of sections) {
    if (categoryName === RULE_SECTION_CATEGORY.values) values += count;
    else cards += count;
  }
  return { values, cards };
}
