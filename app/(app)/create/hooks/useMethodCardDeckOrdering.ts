"use client";

import { useCallback, useMemo } from "react";
import { compactCardIdsWithPicked } from "../../../../lib/create/methodCardDisplayOrder";
import {
  isCatalogMethodCardId,
  type MethodFacetApiSectionId,
} from "../../../../lib/create/customRuleFacets";
import { deriveCompactCards } from "../../../../lib/create/deriveCompactCards";
import { groupAnswersFromCreateFlowState } from "../../../../lib/create/groupAnswers";
import {
  methodCardHasNoWords,
  openMethodCardWorkingCopy,
} from "../../../../lib/create/methodCardWorkingCopy";
import { deckData, templateDeck } from "../../../../lib/create/deckRecommend";
import {
  templateCardIdsForDeck,
  templatePathFromState,
} from "../../../../lib/create/templatePath";
import {
  formatAlternativeReasonLine,
  formatRecommendationWhyLine,
} from "../../../../lib/create/formatRecommendationWhyLine";
import type { RecommendedCard } from "../../../../lib/create/deckTypes";
import type { MethodCardAdvice } from "./useMethodCardEditor";
import { useDeckDraft } from "./useDeckDraft";
import { useMessages } from "../../../contexts/MessagesContext";

type MethodEntry = { id: string; label: string; supportText: string };

const TEMPLATE_COMPACT_LIMIT = 5;

/** On a template these two show every card at once, with no See all. */
const DECKS_OPEN_ON_TEMPLATE: readonly MethodFacetApiSectionId[] = [
  "communication",
  "membership",
];

/** The jobs a library card does, in the words a search can match. */
function partsByCardId(section: MethodFacetApiSectionId): Map<string, string> {
  const { engine, config } = deckData(section);
  const labels = new Map<string, string>(
    engine.jobs.map((job) => [job.id, job.label]),
  );
  return new Map(
    Object.entries(engine.cards).map(([id, card]) => [
      id,
      [card.job, ...(config.covers?.[id] ?? [])]
        .flatMap((job) => labels.get(job) ?? [])
        .join(", "),
    ]),
  );
}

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
 * the rest of the deck, with no tag. Compact shows five, or every card on the
 * decks in {@link DECKS_OPEN_ON_TEMPLATE}.
 */
export function useMethodCardDeckOrdering(
  section: MethodFacetApiSectionId,
  methods: readonly MethodEntry[],
  selectedIds: readonly string[],
) {
  const { state, draftRead } = useDeckDraft();
  const copy = useMessages().create.customRule.recommendations;
  const templateSlug = templatePathFromState(state)?.slug;
  const showsEveryCard =
    Boolean(templateSlug) && DECKS_OPEN_ON_TEMPLATE.includes(section);
  const partById = useMemo(() => partsByCardId(section), [section]);
  const engineCompactLimit = deckData(section).config.displayLimit;
  const answers = useMemo(
    () => groupAnswersFromCreateFlowState(state),
    [state],
  );
  const deck = useMemo(() => {
    if (templateSlug) {
      const ordered = templateDeck(
        deckData(section),
        templateCardIdsForDeck(templateSlug, section),
      );
      const orderedIds = [...ordered.first, ...ordered.rest];
      return {
        compactCardIds: showsEveryCard
          ? orderedIds
          : orderedIds.slice(0, TEMPLATE_COMPACT_LIMIT),
        recommendedIds: new Set<string>(),
        recommendedById: new Map<string, RecommendedCard>(),
        orderedIds,
      };
    }
    return deriveCompactCards(section, answers, engineCompactLimit);
  }, [answers, engineCompactLimit, section, showsEveryCard, templateSlug]);

  const rankedMethods = useMemo(
    () => orderByIds(methods, deck.orderedIds),
    [methods, deck.orderedIds],
  );

  const { recommendedIds, recommendedById } = deck;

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

  const sampleCards = useMemo(() => {
    const supportTextFor = (entry: MethodEntry) =>
      !entry.supportText.trim() &&
      !isCatalogMethodCardId(entry.id) &&
      methodCardHasNoWords(openMethodCardWorkingCopy(state, section, entry.id))
        ? copy.nothingWritten
        : entry.supportText;
    return rankedMethods.map((entry) => ({
      id: entry.id,
      label: entry.label,
      part: partById.get(entry.id),
      supportText: supportTextFor(entry),
      recommended: recommendedIds.has(entry.id),
    }));
  }, [copy, partById, rankedMethods, recommendedIds, section, state]);

  const methodById = useMemo(
    () => new Map(rankedMethods.map((entry) => [entry.id, entry])),
    [rankedMethods],
  );

  const adviceFor = useCallback(
    (cardId: string): MethodCardAdvice => {
      const card = recommendedById.get(cardId);
      if (!card) return {};
      const other = card.alternative
        ? methodById.get(card.alternative)
        : undefined;
      return {
        reason:
          card.tag === "recommended"
            ? formatRecommendationWhyLine(card.reason, answers, copy)
            : undefined,
        alternative: other && {
          cardId: other.id,
          label: copy.alternative,
          name: other.label,
          reason: formatAlternativeReasonLine(card.alternativeAnswer, copy),
        },
      };
    },
    [answers, copy, methodById, recommendedById],
  );

  return {
    rankedMethods,
    displayMethods: rankedMethods,
    compactCardIds,
    recommendedIds,
    sampleCards,
    methodById,
    adviceFor,
    compactLimit,
    showsEveryCard,
    recommendationsReady: draftRead,
  };
}
