import type { CommunityRuleSection } from "../../app/components/type/CommunityRule/CommunityRule.types";
import sharedTerms from "../../messages/en/create/sharedTerms.json";

/** Fixed at launch. Cards that omit a consensus level read this share. */
export const LAUNCH_SUPERMAJORITY_SHARE = 75;

type SharedTerm = { term: string; meaning: string };

function allSharedTerms(): SharedTerm[] {
  return (sharedTerms as { terms: SharedTerm[] }).terms;
}

function sectionHaystack(sections: readonly CommunityRuleSection[]): string {
  const parts: string[] = [];
  for (const section of sections) {
    if (section.categoryName === sharedTerms.sectionTitle) continue;
    parts.push(section.categoryName);
    for (const entry of section.entries) {
      parts.push(entry.title, entry.body);
      for (const block of entry.blocks ?? []) {
        parts.push(block.label, block.body);
      }
    }
  }
  return parts.join("\n");
}

function termAppearsIn(haystack: string, term: string): boolean {
  if (term.length === 0) return false;
  return haystack.toLowerCase().includes(term.toLowerCase());
}

/**
 * Terms the picked cards use, plus terms those definitions use in turn.
 * A Rule with no matching card text lists none.
 */
export function sharedTermsUsedBySections(
  sections: readonly CommunityRuleSection[],
): SharedTerm[] {
  const terms = allSharedTerms();
  const selected = new Set<string>();
  const haystack = sectionHaystack(sections);
  for (const term of terms) {
    if (termAppearsIn(haystack, term.term)) selected.add(term.term);
  }
  let changed = true;
  while (changed) {
    changed = false;
    const meaningHay = terms
      .filter((term) => selected.has(term.term))
      .map((term) => term.meaning)
      .join("\n");
    for (const term of terms) {
      if (selected.has(term.term)) continue;
      if (termAppearsIn(meaningHay, term.term)) {
        selected.add(term.term);
        changed = true;
      }
    }
  }
  return terms.filter((term) => selected.has(term.term));
}

function sectionFromTerms(terms: readonly SharedTerm[]): CommunityRuleSection {
  return {
    categoryName: sharedTerms.sectionTitle,
    entries: terms.map((term) => ({
      title: term.term,
      body: term.meaning,
    })),
  };
}

/**
 * Every shared term, definitions only. Prefer {@link sharedTermsSectionFor}
 * for a finished Rule so unused legal language does not print.
 */
export function sharedTermsSection(): CommunityRuleSection {
  return sectionFromTerms(allSharedTerms());
}

/** Shared terms used by these sections (cards and values), plus nested uses. */
export function sharedTermsSectionFor(
  sections: readonly CommunityRuleSection[],
): CommunityRuleSection {
  return sectionFromTerms(sharedTermsUsedBySections(sections));
}

export function withSharedTerms(
  sections: CommunityRuleSection[],
): CommunityRuleSection[] {
  const without = sections.filter(
    (section) => section.categoryName !== sharedTerms.sectionTitle,
  );
  const filtered = sharedTermsSectionFor(without);
  if (filtered.entries.length === 0) return without;
  return [...without, filtered];
}
