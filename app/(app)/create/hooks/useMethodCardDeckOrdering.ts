"use client";

import { useMemo } from "react";
import { compactCardIdsWithPicked } from "../../../../lib/create/methodCardDisplayOrder";
import { formatAlternativeReasonLine } from "../../../../lib/create/formatRecommendationWhyLine";
import {
  deriveCompactCards,
  groupAnswersForRecommendations,
  type RecommendationSection,
} from "./useFacetRecommendations";
import { isCatalogMethodCardId } from "../../../../lib/create/customRuleFacets";
import {
  methodCardHasNoWords,
  openMethodCardWorkingCopy,
} from "../../../../lib/create/methodCardWorkingCopy";
import { deckData, templateDeck } from "../../../../lib/create/deckRecommend";
import {
  templateCardIdsForDeck,
  templatePathFromState,
} from "../../../../lib/create/templatePath";
import { useCreateFlow } from "../context/CreateFlowContext";
import { useMessages } from "../../../contexts/MessagesContext";

type MethodEntry = { id: string; label: string; supportText: string };

function orderByIds<T extends { id: string }>(
  methods: readonly T[],
  orderedIds: readonly string[],
): T[] {
  const byId = new Map(methods.map((method) => [method.id, method]));
  const ordered = orderedIds.flatMap((id) => {
    const method = byId.get(id);
    return method ? [method] : [];
  });
  const seen = new Set(ordered.map((method) => method.id));
  return [...ordered, ...methods.filter((method) => !seen.has(method.id))];
}

/**
 * Deck order and the compact stack come from the job rule. Compact shows
 * at most seven recommended cards, and a pick moves none of them.
 * On the template path the engine is not called: template cards first, then
 * the rest of the deck, with no tag and no seven-card cut.
 */
export function useMethodCardDeckOrdering(
  section: RecommendationSection,
  methods: readonly MethodEntry[],
  selectedIds: readonly string[],
) {
  const { state } = useCreateFlow();
  const copy = useMessages().create.customRule.recommendations;
  const templateSlug = templatePathFromState(state)?.slug;
  const engineCompactLimit = deckData(section).config.displayLimit;
  const answers = useMemo(() => groupAnswersForRecommendations(state), [state]);
  const deck = useMemo(() => {
    if (templateSlug) {
      const ordered = templateDeck(
        deckData(section),
        templateCardIdsForDeck(templateSlug, section),
      );
      const orderedIds = [...ordered.first, ...ordered.rest];
      return {
        compactCardIds: orderedIds,
        recommendedIds: new Set<string>(),
        orderedIds,
        recommendedById: new Map(),
      };
    }
    return deriveCompactCards(section, answers, engineCompactLimit);
  }, [answers, engineCompactLimit, section, templateSlug]);

  const rankedMethods = useMemo(
    () => orderByIds(methods, deck.orderedIds),
    [methods, deck.orderedIds],
  );

  const { recommendedIds } = deck;

  const compactCardIds = useMemo(
    () =>
      compactCardIdsWithPicked(
        deck.compactCardIds,
        rankedMethods.map((method) => method.id),
        selectedIds,
      ),
    [rankedMethods, deck.compactCardIds, selectedIds],
  );
  const compactLimit = compactCardIds.length;

  const compactIdSet = useMemo(() => new Set(compactCardIds), [compactCardIds]);

  const sampleCards = useMemo(() => {
    const supportTextFor = (entry: MethodEntry) =>
      !entry.supportText.trim() &&
      !isCatalogMethodCardId(entry.id) &&
      methodCardHasNoWords(openMethodCardWorkingCopy(state, section, entry.id))
        ? copy.nothingWritten
        : entry.supportText;
    return rankedMethods.map((entry) => {
      const recommendation = deck.recommendedById.get(entry.id);
      const alternativeId = recommendation?.alternative;
      const alternativeMethod = alternativeId
        ? (rankedMethods.find((method) => method.id === alternativeId) ??
          methods.find((method) => method.id === alternativeId))
        : undefined;
      return {
        id: entry.id,
        label: entry.label,
        supportText: supportTextFor(entry),
        recommended: recommendedIds.has(entry.id),
        alternative:
          alternativeMethod && compactIdSet.has(entry.id)
            ? {
                id: alternativeMethod.id,
                label: alternativeMethod.label,
                reason: formatAlternativeReasonLine(
                  recommendation?.alternativeAnswer,
                  copy,
                ),
              }
            : undefined,
      };
    });
  }, [
    compactIdSet,
    copy,
    deck.recommendedById,
    methods,
    rankedMethods,
    recommendedIds,
    section,
    state,
  ]);

  const methodById = useMemo(
    () => new Map(rankedMethods.map((entry) => [entry.id, entry])),
    [rankedMethods],
  );

  return {
    rankedMethods,
    displayMethods: rankedMethods,
    compactCardIds,
    recommendedIds,
    sampleCards,
    methodById,
    compactLimit,
    recommendationsReady: true,
  };
}
