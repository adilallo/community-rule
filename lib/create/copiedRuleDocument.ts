import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import { parsePublishedDocumentForCommunityRuleDisplay } from "./publishedDocumentToDisplaySections";
import { withoutExtraSections } from "./withoutExtraSections";

const IDENTITY_KEYS = [
  "communityAvatarUrl",
  "communityAvatarFileName",
  "surfaceColor",
  "communityContext",
  "communityLocation",
  "communityPlace",
  "orgType",
  "communitySaveEmail",
  "howToSuggestChanges",
  "title",
] as const;

export type CopiedNameHit = {
  categoryName: string;
  entryTitle: string;
};

/**
 * Copy cards and text; drop name, description, photo, color, save-email, and
 * sections of what is not in the Rule.
 */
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
  return withoutExtraSections(copy);
}

function entryHaystack(entry: CommunityRuleSection["entries"][number]): string {
  const blockText = (entry.blocks ?? [])
    .map((block) => `${block.label} ${block.body}`)
    .join("\n");
  return `${entry.title}\n${entry.body}\n${blockText}`;
}

/** A whole word with its own capitals: "Fern" is not in "Ferndale" or "a fern". */
function nameAsWholeWord(name: string): RegExp {
  const literal = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, "u");
}

/** First line that still names the original community after a copy. */
export function findCopiedNameHit(
  document: unknown,
  originalName: string,
  originalShortName = "",
): CopiedNameHit | null {
  const name = originalName.trim().toLowerCase();
  const shortName = originalShortName.trim();
  const shortNamePattern =
    shortName.length < 2 ? null : nameAsWholeWord(shortName);
  if (name.length < 2 && !shortNamePattern) return null;
  const sections = parsePublishedDocumentForCommunityRuleDisplay(document);
  for (const section of sections) {
    for (const entry of section.entries) {
      const words = entryHaystack(entry);
      if (
        (name.length >= 2 && words.toLowerCase().includes(name)) ||
        shortNamePattern?.test(words)
      ) {
        return {
          categoryName: section.categoryName,
          entryTitle: entry.title,
        };
      }
    }
  }
  return null;
}
