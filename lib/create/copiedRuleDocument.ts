import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import { parsePublishedDocumentForCommunityRuleDisplay } from "./publishedDocumentToDisplaySections";

const IDENTITY_KEYS = [
  "communityAvatarUrl",
  "communityAvatarFileName",
  "surfaceColor",
  "communityContext",
  "communityLocation",
  "orgType",
  "communitySaveEmail",
  "title",
] as const;

export type CopiedNameHit = {
  categoryName: string;
  entryTitle: string;
};

/** The most characters a Rule's name may have. A longer one cannot be saved. */
const RULE_NAME_MAX = 48;
const COPY_ENDING = " (Copy)";

/** The name of a duplicate, cut on a whole character when it would be too long. */
export function duplicateRuleTitle(title: string): string {
  const name = title.trim();
  if (name.length + COPY_ENDING.length <= RULE_NAME_MAX) {
    return `${name}${COPY_ENDING}`;
  }
  const original = name.endsWith(COPY_ENDING)
    ? name.slice(0, -COPY_ENDING.length)
    : name;
  let kept = "";
  for (const { segment } of new Intl.Segmenter().segment(original)) {
    if (kept.length + segment.length + COPY_ENDING.length > RULE_NAME_MAX) break;
    kept += segment;
  }
  return `${kept.trimEnd()}${COPY_ENDING}`;
}

/** Copy cards and text; drop name, description, photo, color, and save-email. */
export function stripCopiedRuleDocument(
  document: unknown,
): Record<string, unknown> {
  if (!document || typeof document !== "object" || Array.isArray(document)) {
    return {};
  }
  const copy = structuredClone(document) as Record<string, unknown>;
  for (const key of IDENTITY_KEYS) {
    delete copy[key];
  }
  return copy;
}

function entryHaystack(entry: CommunityRuleSection["entries"][number]): string {
  const blockText = (entry.blocks ?? [])
    .map((block) => `${block.label} ${block.body}`)
    .join("\n");
  return `${entry.title}\n${entry.body}\n${blockText}`;
}

/** First line that still names the original community after a copy. */
export function findCopiedNameHit(
  document: unknown,
  originalName: string,
): CopiedNameHit | null {
  const name = originalName.trim();
  if (name.length < 2) return null;
  const needle = name.toLowerCase();
  const sections = parsePublishedDocumentForCommunityRuleDisplay(document);
  for (const section of sections) {
    for (const entry of section.entries) {
      if (entryHaystack(entry).toLowerCase().includes(needle)) {
        return {
          categoryName: section.categoryName,
          entryTitle: entry.title,
        };
      }
    }
  }
  return null;
}
