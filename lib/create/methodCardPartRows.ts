import {
  methodCardConsensusLevel,
  type MethodCardWorkingCopy,
} from "./methodCardWorkingCopy";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import {
  OWN_PART_LABELS,
  printedConsensusLevel,
} from "./ruleSectionsFromMethodSelections";

export type MethodCardPartRowCopy = {
  noNumber: string;
  noFile: string;
  addSection: { kinds: Record<CustomMethodCardFieldBlock["kind"], string> };
};

/** Lazy consensus is the only card where saying nothing counts as a yes. */
export function silenceCountsAsYes(cardId: string): boolean {
  return cardId === "lazy-consensus";
}

/** A section nobody named yet goes by what it holds. */
export function addedPartTitle(
  part: CustomMethodCardFieldBlock,
  { kinds }: Pick<MethodCardPartRowCopy["addSection"], "kinds">,
): string {
  return part.blockTitle.trim() || kinds[part.kind];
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
    return details.selectedApplicableScope.join(", ");
  }
  if (partId === "consensusLevel") {
    const level = methodCardConsensusLevel(copy);
    return (
      (level ? printedConsensusLevel(level, copy.cardId) : "") || words.noNumber
    );
  }
  const value = (details as unknown as Record<string, unknown>)[partId];
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}
