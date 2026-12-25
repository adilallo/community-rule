import {
  facetBlockHasContent,
  type CustomMethodCardFieldBlock,
} from "./customMethodCardFieldBlocks";

const COPY_PREFIX = "facet-";
export const COPIED_CONSENSUS_LEVEL_ID = `${COPY_PREFIX}consensusLevel`;

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function scopeFromCopy(
  details: Record<string, unknown>,
  written: string[],
): Record<string, unknown> {
  const before = strings(details.applicableScope);
  const ticked = strings(details.selectedApplicableScope);
  const shown = before.length > 0 ? before : ticked;
  if (written.join(", ") === shown.join(", ")) return {};
  return {
    applicableScope: written,
    selectedApplicableScope:
      ticked.length === 0
        ? []
        : [
            ...ticked.filter(
              (scope) => written.includes(scope) || !before.includes(scope),
            ),
            ...written.filter(
              (scope) => !before.includes(scope) && !ticked.includes(scope),
            ),
          ],
  };
}

function clearPart(details: Record<string, unknown>, key: string): void {
  if (key === "applicableScope") {
    details.applicableScope = [];
    details.selectedApplicableScope = [];
  } else if (key === "consensusLevel") {
    delete details.consensusLevel;
  } else {
    details[key] = "";
  }
}

/**
 * The old Customize steps saved a second copy of a card's own parts among the
 * parts the community added, and later edits went to that copy alone. Printing
 * both repeats every part, and printing only the card loses the newer words.
 * This puts the copies back into the card and returns the parts that were
 * really added. A copy the community gave another name stays an added part.
 */
export function foldCopiedOwnParts<TDetails extends object>(
  labelByKey: Readonly<Record<string, string>>,
  details: TDetails,
  blocks: readonly CustomMethodCardFieldBlock[] | undefined,
): { details: TDetails; addedParts: CustomMethodCardFieldBlock[] } {
  const own = { ...details } as Record<string, unknown>;
  const addedParts: CustomMethodCardFieldBlock[] = [];
  for (const block of blocks ?? []) {
    const key = block.id.startsWith(COPY_PREFIX)
      ? block.id.slice(COPY_PREFIX.length)
      : "";
    if (!(key in labelByKey)) {
      addedParts.push(block);
      continue;
    }
    const isWritten = facetBlockHasContent(block);
    if (block.blockTitle.trim() !== labelByKey[key]) {
      // A new id, so the next fold does not clear words written in the part since.
      addedParts.push({ ...block, id: `added-${key}` });
      if (isWritten) clearPart(own, key);
      continue;
    }
    if (!isWritten) continue;
    if (key === "applicableScope") {
      Object.assign(
        own,
        scopeFromCopy(
          own,
          block.kind === "badges"
            ? block.options
            : block.kind === "text"
              ? [block.placeholderText]
              : [],
        ),
      );
    } else if (block.kind === "proportion") {
      // The old slider could not hold 0 ("No set share") and saved it as 1.
      own[key] = block.defaultPercent === 1 ? 0 : block.defaultPercent;
    } else if (block.kind === "text") {
      own[key] = block.placeholderText;
    }
  }
  return { details: own as TDetails, addedParts };
}
