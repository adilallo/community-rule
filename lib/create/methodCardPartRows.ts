import conflictManagement from "../../messages/en/create/customRule/conflictManagement.json";
import decisionApproaches from "../../messages/en/create/customRule/decisionApproaches.json";
import { SENTENCE } from "./consensusShare";
import { joinNames } from "./missingParts";
import {
  methodCardConsensusLevel,
  methodCardPartHasWords,
  methodCardPartIds,
  type MethodCardWorkingCopy,
} from "./methodCardWorkingCopy";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import {
  OWN_PART_LABELS,
  printedConsensusLevel,
  silenceCountsAsYes,
} from "./ruleSectionsFromMethodSelections";

export type MethodCardPartRowCopy = {
  /** Before the last scope. */
  scopeAnd: string;
  /** Holds `{share}`. */
  mustSayYes: string;
  noNumber: string;
  noFile: string;
  addSection: { kinds: Record<CustomMethodCardFieldBlock["kind"], string> };
};

/** A section nobody named yet goes by what it holds. */
export function addedPartTitle(
  part: CustomMethodCardFieldBlock,
  { kinds }: Pick<MethodCardPartRowCopy["addSection"], "kinds">,
): string {
  return part.blockTitle.trim() || kinds[part.kind];
}

/** The title over an open section. Choices keep theirs once they have a name. */
export function openPartTitle(
  part: CustomMethodCardFieldBlock,
  words: Pick<MethodCardPartRowCopy["addSection"], "kinds">,
): string {
  return part.kind === "badges"
    ? words.kinds.badges
    : addedPartTitle(part, words);
}

export function methodCardPartTitle(
  copy: MethodCardWorkingCopy,
  partId: string,
  words: MethodCardPartRowCopy,
): string {
  const added = copy.addedParts.find((part) => part.id === partId);
  if (added) return addedPartTitle(added, words.addSection);
  return (OWN_PART_LABELS[copy.group] as Record<string, string>)[partId] ?? "";
}

/** The start of what an added section says, on one line. */
export function addedPartLine(
  part: CustomMethodCardFieldBlock,
  words: MethodCardPartRowCopy,
): string {
  switch (part.kind) {
    case "text":
      return part.placeholderText.replace(/\s+/g, " ").trim();
    case "badges":
      return part.options.join(", ");
    case "upload":
      return part.fileName?.trim() || (part.assetUrl ? "" : words.noFile);
    case "proportion":
      return `${part.defaultPercent}%`;
  }
}

const LIBRARY_SCOPES: ReadonlySet<string> = new Set([
  ...decisionApproaches.defaultScopeChips,
  ...[...decisionApproaches.methods, ...conflictManagement.methods].flatMap(
    (method) => method.sections.applicableScope,
  ),
]);

/**
 * Only the library's own words lose their capital inside the phrase. A scope
 * the community typed can start with a name.
 */
function scopePhrase(scopes: readonly string[], and: string): string {
  return joinNames(
    scopes.map((scope, index) =>
      index > 0 && LIBRARY_SCOPES.has(scope)
        ? scope.charAt(0).toLowerCase() + scope.slice(1)
        : scope,
    ),
    and,
  );
}

function consensusLine(
  copy: MethodCardWorkingCopy,
  words: MethodCardPartRowCopy,
): string {
  const level = methodCardConsensusLevel(copy);
  if (level === undefined) return words.noNumber;
  const share = printedConsensusLevel(level, copy.cardId) ?? "";
  // An old Rule can hold half or less, which prints as a bare percentage.
  return level > 50 && !silenceCountsAsYes(copy.cardId)
    ? words.mustSayYes.replace("{share}", share)
    : share;
}

/** The start of what a section says, on one line. Empty when nothing is written. */
export function methodCardPartLine(
  copy: MethodCardWorkingCopy,
  partId: string,
  words: MethodCardPartRowCopy,
): string {
  const added = copy.addedParts.find((part) => part.id === partId);
  if (added) return addedPartLine(added, words);

  const { details } = copy;
  if (partId === "applicableScope" && "selectedApplicableScope" in details) {
    return scopePhrase(details.selectedApplicableScope, words.scopeAnd);
  }
  if (partId === "consensusLevel") return consensusLine(copy, words);
  const value = (details as unknown as Record<string, unknown>)[partId];
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

/** What stands under the name of an agreement nobody summed up. Empty when nothing is written. */
export function methodCardFirstSentence(
  copy: MethodCardWorkingCopy,
  words: MethodCardPartRowCopy,
): string {
  const partId = methodCardPartIds(copy).find((id) =>
    methodCardPartHasWords(copy, id),
  );
  if (!partId) return "";
  const added = copy.addedParts.find((part) => part.id === partId);
  const own = (copy.details as unknown as Record<string, unknown>)[partId];
  const text = added?.kind === "text" ? added.placeholderText : own;
  return typeof text === "string"
    ? (text.match(SENTENCE)?.[0] ?? "")
    : methodCardPartLine(copy, partId, words);
}
