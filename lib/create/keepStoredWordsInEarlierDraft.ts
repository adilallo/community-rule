import type { CreateFlowState } from "../../app/(app)/create/types";
import { CUSTOM_RULE_FACETS } from "./customRuleFacets";
import { hasLibraryDecisionSteps } from "./finishedCardWording";
import { isLibrarySummary } from "./isLibrarySummary";
import type { StoredLastPublishedRule } from "./lastPublishedRule";
import {
  hasMethodCardChanged,
  openMethodCardWorkingCopy,
} from "./methodCardWorkingCopy";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "./publishedDocumentToCreateFlowState";
import type { MethodFacetGroupKey } from "./removeMethodCardFromFacetSelection";

function openedCard(
  state: CreateFlowState,
  group: MethodFacetGroupKey,
  id: string,
) {
  const card = openMethodCardWorkingCopy(state, group, id);
  // The draft can hold the summary the library had on the day it was opened.
  return isLibrarySummary(group, id, card.summary)
    ? { ...card, summary: "" }
    : card;
}

/**
 * Edit put the library's whole steps of that day in place of the printed ones.
 * The library can have reworded them since, and the person changed nothing.
 */
function openedSteps(
  id: string,
  draft: CreateFlowState,
  before: CreateFlowState,
  now: CreateFlowState,
): CreateFlowState {
  const [held, given, stored] = [draft, before, now].map(
    (state) => state.decisionApproachDetailsById?.[id],
  );
  if (
    !held ||
    !given ||
    given.stepByStepInstructions === stored?.stepByStepInstructions ||
    !hasLibraryDecisionSteps(id, held)
  ) {
    return draft;
  }
  const { stepByStepInstructions } = given;
  return {
    ...draft,
    decisionApproachDetailsById: {
      ...draft.decisionApproachDetailsById,
      [id]: { ...held, stepByStepInstructions },
    },
  };
}

/**
 * A draft that was opened on Edit before finished Rules kept their printed
 * words holds today's library words instead, and saving it would put those
 * under the day people agreed. Gives every card nobody changed since the
 * Rule's own words back.
 *
 * TODO(legacy): remove, with `createFlowStateOpenedWithTodaysWords`, once no
 * browser can hold such a draft: 6 months after the release that adds this.
 */
export function keepStoredWordsInEarlierDraft(
  draft: CreateFlowState,
  rule: StoredLastPublishedRule,
): Partial<CreateFlowState> {
  const before = createFlowStateOpenedWithTodaysWords(rule) as CreateFlowState;
  const now = createFlowStateFromPublishedRule(rule) as CreateFlowState;
  const keeping: Record<string, boolean> = {};
  let state = draft;
  for (const row of CUSTOM_RULE_FACETS) {
    if (row.kind !== "method") continue;
    const group = row.facetGroupKey as MethodFacetGroupKey;
    const key = row.detailOverridesStateKey;
    const wordsOf = (from: CreateFlowState, id: string) => ({
      details: (from[key] as Record<string, unknown> | undefined)?.[id],
      meta: from.customMethodCardMetaById?.[id],
      parts: from.customMethodCardFieldBlocksById?.[id],
    });
    const stored = row.selectionIds(now);
    for (const id of row.selectionIds(draft)) {
      if (
        !stored.includes(id) ||
        hasMethodCardChanged(
          openedCard(before, group, id),
          openedCard(openedSteps(id, draft, before, now), group, id),
        )
      ) {
        continue;
      }
      if (now.cardsKeepingStoredWords?.[id]) keeping[id] = true;
      const words = wordsOf(now, id);
      if (JSON.stringify(words) === JSON.stringify(wordsOf(before, id))) {
        continue;
      }
      state = {
        ...state,
        [key]: { ...(state[key] as object | undefined), [id]: words.details },
        ...(words.meta
          ? {
              customMethodCardMetaById: {
                ...state.customMethodCardMetaById,
                [id]: words.meta,
              },
            }
          : {}),
        ...(words.parts
          ? {
              customMethodCardFieldBlocksById: {
                ...state.customMethodCardFieldBlocksById,
                [id]: words.parts,
              },
            }
          : {}),
      };
    }
  }
  return {
    communicationMethodDetailsById: state.communicationMethodDetailsById,
    membershipMethodDetailsById: state.membershipMethodDetailsById,
    decisionApproachDetailsById: state.decisionApproachDetailsById,
    conflictManagementDetailsById: state.conflictManagementDetailsById,
    customMethodCardMetaById: state.customMethodCardMetaById,
    customMethodCardFieldBlocksById: state.customMethodCardFieldBlocksById,
    cardsKeepingStoredWords: keeping,
  };
}
