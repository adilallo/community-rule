import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  CUSTOM_RULE_FACET_BY_GROUP,
  type MethodFacetApiSectionId,
} from "./customRuleFacets";
import { deckData, templateDeck } from "./deckRecommend";
import { templateCardIdsForDeck, templatePathFromState } from "./templatePath";

/**
 * The one order cards are listed in. A template's cards lead in the template's
 * own order, as its deck shows them, then the library in deck order. Cards the
 * community wrote have no place in the deck, so they follow as given.
 */
export function orderCardIdsLikeDeck(
  section: MethodFacetApiSectionId,
  cardIds: readonly string[],
  templateSlug?: string,
): string[] {
  const { first, rest } = templateDeck(
    deckData(section),
    templateSlug ? templateCardIdsForDeck(templateSlug, section) : [],
  );
  const place = new Map([...first, ...rest].map((id, index) => [id, index]));
  const placeOf = (id: string) => place.get(id) ?? place.size;
  return [...cardIds].sort((a, b) => placeOf(a) - placeOf(b));
}

/**
 * A section's picked cards in the order to list them. The saved ids stay in
 * pick order, so read them through here wherever cards are shown or printed.
 * A finished Rule opened for editing keeps its order, and new cards follow.
 */
export function pickedCardIdsInDeckOrder(
  state: CreateFlowState,
  section: MethodFacetApiSectionId,
): string[] {
  const { selectedIdsStateKey } = CUSTOM_RULE_FACET_BY_GROUP.get(section)!;
  const inDeckOrder = orderCardIdsLikeDeck(
    section,
    (state[selectedIdsStateKey] as string[] | undefined) ?? [],
    templatePathFromState(state)?.slug,
  );
  const stored = (state.storedCardIds ?? []).filter((id) =>
    inDeckOrder.includes(id),
  );
  return [...new Set([...stored, ...inDeckOrder])];
}

/**
 * The recommended cards keep their places. A picked card from outside them
 * joins at the end, so it can be seen without See all and moves nothing.
 */
export function compactCardIdsWithPicked(
  compactCardIds: readonly string[],
  orderedIds: readonly string[],
  selectedIds: readonly string[],
): string[] {
  const shown = new Set(compactCardIds);
  const picked = new Set(selectedIds);
  return [
    ...compactCardIds,
    ...orderedIds.filter((id) => picked.has(id) && !shown.has(id)),
  ];
}
