import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  withAgreementsKeptApart,
  type AgreementKeptApart,
} from "./agreementsKeptApart";
import { CUSTOM_RULE_FACETS } from "./customRuleFacets";
import { hasLibraryDecisionSteps } from "./finishedCardWording";
import { migrateSavedDeckIds } from "./idAliases";
import { isLibrarySummary } from "./isLibrarySummary";
import type { StoredLastPublishedRule } from "./lastPublishedRule";
import {
  hasMethodCardChanged,
  openMethodCardWorkingCopy,
} from "./methodCardWorkingCopy";
import { normalizePublishedDocumentForEdit } from "./normalizePublishedDocumentForEdit";
import {
  createFlowStateFromPublishedRule,
  createFlowStateOpenedWithTodaysWords,
} from "./publishedDocumentToCreateFlowState";
import type { MethodFacetGroupKey } from "./removeMethodCardFromFacetSelection";
import { withoutExtraSections } from "./withoutExtraSections";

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

function facetOf(deck: AgreementKeptApart["deck"]) {
  return CUSTOM_RULE_FACETS.find(
    ({ facetGroupKey }) => facetGroupKey === (deck ?? "coreValues"),
  )!;
}

type ById = Record<string, unknown>;
type CardRef = Pick<AgreementKeptApart, "deck" | "id">;

/** Everything a draft stores by card or value id, except the pick itself. */
function recordKeys(deck: AgreementKeptApart["deck"]) {
  return [
    facetOf(deck).detailOverridesStateKey,
    "customMethodCardMetaById",
    "customMethodCardFieldBlocksById",
  ] as const;
}

function wordsOf(state: CreateFlowState, { deck, id }: CardRef) {
  return recordKeys(deck).map(
    (key) => (state[key] as ById | undefined)?.[id] ?? null,
  );
}

function withWordsFrom(
  source: CreateFlowState,
  state: CreateFlowState,
  card: CardRef,
): CreateFlowState {
  const next: Record<string, unknown> = { ...state };
  const words = wordsOf(source, card);
  recordKeys(card.deck).forEach((key, index) => {
    const record = state[key] as ById | undefined;
    if (words[index] !== null) {
      next[key] = { ...record, [card.id]: words[index] };
    } else if (record && card.id in record) {
      const { [card.id]: _others, ...rest } = record;
      next[key] = rest;
    }
  });
  return next as CreateFlowState;
}

function inOrderOf(ids: readonly string[], order: readonly string[]): string[] {
  return [...new Set([...order.filter((id) => ids.includes(id)), ...ids])];
}

function withCardFrom(
  now: CreateFlowState,
  state: CreateFlowState,
  card: CardRef,
): CreateFlowState {
  const { selectedIdsStateKey, selectionIds } = facetOf(card.deck);
  const order = selectionIds(now);
  const next: CreateFlowState = {
    ...withWordsFrom(now, state, card),
    [selectedIdsStateKey]: inOrderOf([...selectionIds(state), card.id], order),
  };
  if (card.deck !== null) return next;
  const rowById = new Map(
    [
      ...(state.coreValuesChipsSnapshot ?? []),
      ...(now.coreValuesChipsSnapshot ?? []).filter(({ id }) => id === card.id),
    ].map((row) => [row.id, row]),
  );
  return {
    ...next,
    coreValuesChipsSnapshot: inOrderOf([...rowById.keys()], order).map(
      (id) => rowById.get(id)!,
    ),
  };
}

function withoutCard(state: CreateFlowState, card: CardRef): CreateFlowState {
  const { selectedIdsStateKey, selectionIds } = facetOf(card.deck);
  return {
    ...withWordsFrom({}, state, card),
    [selectedIdsStateKey]: selectionIds(state).filter((id) => id !== card.id),
  };
}

/** Its name as well: two values that became one could swap words and names. */
function isSameValue(a: CreateFlowState, b: CreateFlowState, id: string) {
  const [first, second] = [a, b].map((state) =>
    JSON.stringify([
      state.coreValuesChipsSnapshot?.find((row) => row.id === id)?.label,
      ...wordsOf(state, { deck: null, id }),
    ]),
  );
  return first === second;
}

/**
 * Edit used to drop an agreement whose card became one with another, and to
 * show a moved one as the card in its new deck. The draft never said so: what
 * is missing was not taken out by the person, unless they were shown it.
 */
function putBackAgreementsKeptApart(
  draft: CreateFlowState,
  before: CreateFlowState,
  now: CreateFlowState,
  keptApart: readonly AgreementKeptApart[],
): CreateFlowState {
  let state = draft;
  for (const agreement of keptApart) {
    const { shownAs } = agreement;
    if (shownAs) {
      if (!facetOf(shownAs.deck).selectionIds(draft).includes(shownAs.id)) {
        continue;
      }
      const isUnchanged = !hasMethodCardChanged(
        openedCard(before, shownAs.deck, shownAs.id),
        openedCard(draft, shownAs.deck, shownAs.id),
      );
      if (isUnchanged) state = withoutCard(state, shownAs);
    }
    state = withCardFrom(now, state, agreement);
  }
  if (state === draft) return draft;
  if (keptApart.some(({ deck }) => deck === null)) {
    for (const id of now.selectedCoreValueIds ?? []) {
      if (
        draft.selectedCoreValueIds?.includes(id) &&
        isSameValue(before, draft, id)
      ) {
        state = withCardFrom(now, state, { deck: null, id });
      }
    }
  }
  return {
    ...state,
    storedCardIds: [
      ...new Set([
        ...(now.storedCardIds ?? []),
        ...(draft.storedCardIds ?? []),
      ]),
    ],
  };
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
 * Rule's own words back, and the agreements Edit dropped.
 *
 * TODO(legacy): remove, with `createFlowStateOpenedWithTodaysWords`, once no
 * browser can hold such a draft: 6 months after the release that adds this.
 */
export function keepStoredWordsInEarlierDraft(
  draft: CreateFlowState,
  rule: StoredLastPublishedRule,
): Partial<CreateFlowState> {
  // A draft loses the old ids when it is loaded, a Rule without agreements
  // keeps them.
  const before = migrateSavedDeckIds(
    createFlowStateOpenedWithTodaysWords(rule) as CreateFlowState,
  );
  const now = createFlowStateFromPublishedRule(rule) as CreateFlowState;
  const { keptApart } = withAgreementsKeptApart(
    withoutExtraSections(normalizePublishedDocumentForEdit(rule.document)),
  );
  const keeping: Record<string, boolean> = {};
  const whole = putBackAgreementsKeptApart(draft, before, now, keptApart);
  let state = whole;
  for (const row of CUSTOM_RULE_FACETS) {
    if (row.kind !== "method") continue;
    const group = row.facetGroupKey as MethodFacetGroupKey;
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
      state = withWordsFrom(now, state, { deck: group, id });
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
    ...(whole === draft
      ? {}
      : {
          storedCardIds: whole.storedCardIds,
          selectedCoreValueIds: whole.selectedCoreValueIds,
          coreValuesChipsSnapshot: whole.coreValuesChipsSnapshot,
          coreValueDetailsByChipId: whole.coreValueDetailsByChipId,
          selectedCommunicationMethodIds: whole.selectedCommunicationMethodIds,
          selectedMembershipMethodIds: whole.selectedMembershipMethodIds,
          selectedDecisionApproachIds: whole.selectedDecisionApproachIds,
          selectedConflictManagementIds: whole.selectedConflictManagementIds,
        }),
  };
}
