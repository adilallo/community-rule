import jobsFile from "../../data/create/customRule/_jobs.json";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import type { DecisionApproachDetailEntry } from "../../app/(app)/create/types";
import type { CardEngineEntry, JobsFile } from "./deckTypes";

type FinishedVariant = "noMethod" | "vote" | "noVote" | "either";

type CardWithFinishedSteps = {
  id: string;
  sections: { stepByStepInstructions: string };
  finishedSections?: {
    stepByStepInstructions: Record<FinishedVariant, string>;
  };
};

const decisionCards: Record<string, CardEngineEntry> = (
  jobsFile as unknown as JobsFile
).decks.decisionApproaches.cards;

/** How the picked cards settle a decision of the whole group. */
function finishedVariantFor(cardIds: readonly string[]): FinishedVariant {
  const endings = cardIds.flatMap((id) => {
    const card = decisionCards[id];
    // A card the community wrote may be its method for big decisions.
    if (!card) return ["fallback" as const];
    return card.endsInVote ? [card.endsInVote] : [];
  });
  if (endings.length === 0) return "noMethod";
  const deciding = endings.filter((ending) => ending !== "alone");
  if (deciding.length === 0) return "vote";
  if (deciding.every((ending) => ending === "always")) return "vote";
  if (deciding.every((ending) => ending === "never")) return "noVote";
  return "either";
}

/**
 * Prints the branch of a card's library text that the picked cards settle.
 * Text the community changed by even one character is theirs and stays as is.
 * Every branch is recognized, so a published Rule that is edited to use
 * another method gets the matching branch when it is published again.
 */
export function withFinishedDecisionWording(
  cardId: string,
  sections: DecisionApproachDetailEntry,
  pickedCardIds: readonly string[],
): DecisionApproachDetailEntry {
  const card = (
    decisionApproachesMessages.methods as CardWithFinishedSteps[]
  ).find((method) => method.id === cardId);
  const variants = card?.finishedSections?.stepByStepInstructions;
  if (!card || !variants) return sections;
  const text = sections.stepByStepInstructions.trim();
  const isLibraryText =
    text === card.sections.stepByStepInstructions ||
    Object.values(variants).includes(text);
  if (!isLibraryText) return sections;
  return {
    ...sections,
    stepByStepInstructions: variants[finishedVariantFor(pickedCardIds)],
  };
}
