import type { MethodFacetApiSectionId } from "./customRuleFacets";
import { deckData } from "./deckData";
import { recommendDeck } from "./deckRecommend";
import type {
  DeckRecommendation,
  GroupAnswers,
  RecommendedCard,
} from "./deckTypes";

/**
 * One card per job, then the display rule for the top `limit` cards.
 * Cards marked every-rule carry no Recommended tag. With no facets, the
 * first `limit` cards in deck order show and nothing is tagged.
 */
export function deriveCompactCards(
  section: MethodFacetApiSectionId,
  answers: GroupAnswers,
  limit: number,
): {
  compactCardIds: string[];
  recommendedIds: Set<string>;
  orderedIds: string[];
  fallback: boolean;
  recommendedById: Map<string, RecommendedCard>;
  against: DeckRecommendation["against"];
} {
  const recommendation = recommendDeck(deckData(section), answers, { limit });
  const recommendedById = new Map(
    recommendation.recommended.map((card) => [card.id, card]),
  );
  const orderedIds = recommendation.fallback
    ? recommendation.seeAll
    : [
        ...recommendation.shown.map((card) => card.id),
        ...recommendation.seeAll,
      ];
  if (recommendation.fallback) {
    return {
      compactCardIds: orderedIds.slice(0, limit),
      recommendedIds: new Set<string>(),
      orderedIds,
      fallback: true,
      recommendedById,
      against: recommendation.against,
    };
  }
  return {
    compactCardIds: recommendation.shown.map((card) => card.id),
    recommendedIds: new Set(
      recommendation.recommended
        .filter((card) => card.tag === "recommended")
        .map((card) => card.id),
    ),
    orderedIds,
    fallback: false,
    recommendedById,
    against: recommendation.against,
  };
}
