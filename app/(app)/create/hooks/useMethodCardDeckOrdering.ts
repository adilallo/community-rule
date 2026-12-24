"use client";

import { useMemo } from "react";
import { compactCardIdsWithPicked } from "../../../../lib/create/methodCardDisplayOrder";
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

const TEMPLATE_COMPACT_LIMIT = 5;

/** On a template these two show every card at once, with no See all. */
const DECKS_OPEN_ON_TEMPLATE: readonly RecommendationSection[] = [
  "communication",
  "membership",
];

/** The jobs a library card does, in the words a search can match. */
function partsByCardId(section: RecommendationSection): Map<string, string> {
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
  section: RecommendationSection,
  methods: readonly MethodEntry[],
  selectedIds: readonly string[],
) {
  const { state } = useCreateFlow();
  const copy = useMessages().create.customRule.recommendations;
  const templateSlug = templatePathFromState(state)?.slug;
  const showsEveryCard =
    Boolean(templateSlug) && DECKS_OPEN_ON_TEMPLATE.includes(section);
  const partById = useMemo(() => partsByCardId(section), [section]);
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
        compactCardIds: showsEveryCard
          ? orderedIds
          : orderedIds.slice(0, TEMPLATE_COMPACT_LIMIT),
        recommendedIds: new Set<string>(),
        orderedIds,
      };
    }
    return deriveCompactCards(section, answers, engineCompactLimit);
  }, [answers, engineCompactLimit, section, showsEveryCard, templateSlug]);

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

  return {
    rankedMethods,
    displayMethods: rankedMethods,
    compactCardIds,
    recommendedIds,
    sampleCards,
    methodById,
    compactLimit,
    showsEveryCard,
    recommendationsReady: true,
  };
}
