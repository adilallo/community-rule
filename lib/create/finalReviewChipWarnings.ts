import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  buildFinalReviewCategoryRowsDetailed,
  type FinalReviewCategoryNames,
} from "./buildFinalReviewCategories";
import { facetBlockHasContent } from "./customMethodCardFieldBlocks";
import {
  methodCardHasNoWords,
  methodCardPartHasWords,
  methodCardPartIds,
  openMethodCardWorkingCopy,
} from "./methodCardWorkingCopy";
import type { TemplateFacetGroupKey } from "./templateReviewMapping";

const LABEL_NAMES: FinalReviewCategoryNames = {
  values: "values",
  communication: "communication",
  membership: "membership",
  decisions: "decisions",
  conflict: "conflict",
};

function valueHasMeaning(
  state: CreateFlowState,
  overrideKey: string,
): boolean {
  const saved = state.coreValueDetailsByChipId?.[overrideKey];
  if ((saved?.meaning ?? "").trim().length > 0) return true;
  const blocks = state.customMethodCardFieldBlocksById?.[overrideKey];
  if (!blocks || blocks.length === 0) return false;
  return blocks.some(
    (block) =>
      block.kind === "text" &&
      block.id !== "facet-signals" &&
      facetBlockHasContent(block),
  );
}

function valueHasSignals(
  state: CreateFlowState,
  overrideKey: string,
): boolean {
  const saved = state.coreValueDetailsByChipId?.[overrideKey];
  if ((saved?.signals ?? "").trim().length > 0) return true;
  const blocks = state.customMethodCardFieldBlocksById?.[overrideKey];
  if (!blocks || blocks.length === 0) return false;
  const signalsBlock = blocks.find(
    (block) => block.kind === "text" && block.id === "facet-signals",
  );
  if (!signalsBlock) return true;
  return facetBlockHasContent(signalsBlock);
}

export type FinalReviewChipWarningKind = "words" | "signals";

/**
 * A review chip shows a warning when its value is missing meaning or signals,
 * or a card has no words at all. One written section is enough for a card.
 * A value that has its meaning but no signals is named for missing signals.
 */
export function finalReviewChipWarningKind(
  state: CreateFlowState,
  groupKey: TemplateFacetGroupKey | null,
  overrideKey: string | null,
): FinalReviewChipWarningKind | null {
  if (!groupKey || !overrideKey) return "words";
  if (groupKey === "coreValues") {
    if (!valueHasMeaning(state, overrideKey)) return "words";
    if (!valueHasSignals(state, overrideKey)) return "signals";
    return null;
  }
  return finalReviewChipBlocksContinue(state, groupKey, overrideKey)
    ? "words"
    : null;
}

export function finalReviewChipHasWarning(
  state: CreateFlowState,
  groupKey: TemplateFacetGroupKey | null,
  overrideKey: string | null,
): boolean {
  return finalReviewChipWarningKind(state, groupKey, overrideKey) != null;
}

/**
 * Continue waits for some words in every picked card and for every picked
 * value's meaning. Empty sections and missing signals do not stop it.
 */
export function finalReviewChipBlocksContinue(
  state: CreateFlowState,
  groupKey: TemplateFacetGroupKey | null,
  overrideKey: string | null,
): boolean {
  if (!groupKey || !overrideKey) return false;
  if (groupKey === "coreValues") {
    return !valueHasMeaning(state, overrideKey);
  }
  return methodCardHasNoWords(
    openMethodCardWorkingCopy(state, groupKey, overrideKey),
  );
}

/** Chip labels that still need words before Continue. */
export function finalReviewMissingWordsLabels(
  state: CreateFlowState,
): string[] {
  const rows = buildFinalReviewCategoryRowsDetailed(state, LABEL_NAMES);
  const labels: string[] = [];
  for (const row of rows) {
    for (const entry of row.entries) {
      if (
        finalReviewChipBlocksContinue(state, entry.groupKey, entry.overrideKey)
      ) {
        labels.push(entry.label);
      }
    }
  }
  return labels;
}

/**
 * How many sections of the picked cards say nothing, and the cards they are in.
 * A card with no words at all is left out: that one does stop Finish.
 */
export function finalReviewEmptySections(state: CreateFlowState): {
  count: number;
  labels: string[];
} {
  let count = 0;
  const labels: string[] = [];
  for (const row of buildFinalReviewCategoryRowsDetailed(state, LABEL_NAMES)) {
    for (const { groupKey, overrideKey, label } of row.entries) {
      if (!groupKey || groupKey === "coreValues" || !overrideKey) continue;
      const card = openMethodCardWorkingCopy(state, groupKey, overrideKey);
      if (methodCardHasNoWords(card)) continue;
      const empty = methodCardPartIds(card).filter(
        (partId) => !methodCardPartHasWords(card, partId),
      );
      if (empty.length === 0) continue;
      count += empty.length;
      labels.push(label);
    }
  }
  return { count, labels };
}
