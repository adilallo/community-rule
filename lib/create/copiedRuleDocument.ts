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

/** Where a copy still names the community, or the people, it was copied from. */
export type CopiedNameHit = {
  categoryName: string;
  /** The first value or agreement that does. */
  entryTitle: string;
  /** Lines in the whole Rule. A copy stored before they were counted has none. */
  lines?: number;
  isOneEntry?: boolean;
  /** The part of the name the lines use, when none of them uses all of it. */
  name?: string;
  namesPeople?: boolean;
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

type RuleEntry = CommunityRuleSection["entries"][number];

/** The title, every label and every sentence. */
function linesOf(entry: RuleEntry): string[] {
  const texts = [
    entry.body,
    ...(entry.blocks ?? []).flatMap((block) => [block.label, block.body]),
  ];
  return [
    entry.title,
    ...texts.flatMap((text) => text.split(/\n+|(?<=[.!?])\s+/)),
  ].filter((line) => line.trim().length > 0);
}

/** A whole word with its own capitals: "Fern" is not in "Ferndale" or "a fern". */
function nameAsWholeWord(name: string): RegExp {
  const literal = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, "u");
}

const ARTICLE = /^(?:a|an|the)$/i;

/**
 * Two or more words of the name in a row, longest first. Each begins and ends
 * with a capital, or "of the" would name Friends of the Library.
 */
function partsOfName(name: string): string[] {
  const words = name.split(/\s+/);
  const isCapital = (word: string) => /^[\p{Lu}\p{N}]/u.test(word);
  const parts: string[] = [];
  for (let length = words.length - 1; length >= 2; length -= 1) {
    for (let start = 0; start + length <= words.length; start += 1) {
      const part = words.slice(start, start + length);
      if (
        isCapital(part[0]) &&
        isCapital(part[length - 1]) &&
        !ARTICLE.test(part[0])
      ) {
        parts.push(part.join(" "));
      }
    }
  }
  return parts;
}

function findLines(
  sections: CommunityRuleSection[],
  isHit: (_line: string) => boolean,
): CopiedNameHit | null {
  const hits = sections.flatMap(({ categoryName, entries }) =>
    entries.map((entry) => ({
      categoryName,
      entryTitle: entry.title,
      lines: linesOf(entry).filter(isHit).length,
    })),
  );
  const found = hits.filter(({ lines }) => lines > 0);
  if (found.length === 0) return null;
  return {
    ...found[0],
    lines: found.reduce((sum, { lines }) => sum + lines, 0),
    isOneEntry: found.length === 1,
  };
}

/**
 * The lines that still name the original community after a copy: by its whole
 * name or its short one, or else by a part of its name.
 */
export function findCopiedNameHit(
  document: unknown,
  originalName: string,
  originalShortName = "",
): CopiedNameHit | null {
  const name = originalName.trim();
  const lowerCaseName = name.toLowerCase();
  const shortName = originalShortName.trim();
  const shortNamePattern =
    shortName.length < 2 ? null : nameAsWholeWord(shortName);
  const sections = parsePublishedDocumentForCommunityRuleDisplay(document);

  const whole = findLines(
    sections,
    (line) =>
      (name.length >= 2 && line.toLowerCase().includes(lowerCaseName)) ||
      Boolean(shortNamePattern?.test(line)),
  );
  if (whole) return whole;

  for (const part of partsOfName(name)) {
    const pattern = nameAsWholeWord(part);
    const hit = findLines(sections, (line) => pattern.test(line));
    if (hit) return { ...hit, name: part };
  }
  return null;
}

const WHO_DOES_WHAT = "Who does what";

/**
 * The team's Rule says in one entry which person does which job. Each of its
 * sentences names somebody.
 */
export function findTeamPeopleHit(document: unknown): CopiedNameHit | null {
  for (const {
    categoryName,
    entries,
  } of parsePublishedDocumentForCommunityRuleDisplay(document)) {
    const entry = entries.find(({ title }) => title === WHO_DOES_WHAT);
    if (!entry) continue;
    const lines = linesOf({ ...entry, title: "" }).length;
    if (lines === 0) return null;
    return {
      categoryName,
      entryTitle: entry.title,
      lines,
      isOneEntry: true,
      namesPeople: true,
    };
  }
  return null;
}
