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

function cardWithFinishedSteps(
  cardId: string,
): Required<CardWithFinishedSteps> | undefined {
  const card = (
    decisionApproachesMessages.methods as CardWithFinishedSteps[]
  ).find((method) => method.id === cardId);
  return card?.finishedSections
    ? (card as Required<CardWithFinishedSteps>)
    : undefined;
}

/**
 * The same text as drafts and Rules saved it before the share and the turnout
 * were spelled out. Without it their library steps would count as the
 * community's own words and print the note about having no method.
 */
function earlierWording(text: string): string {
  return text.replace(
    /at least three quarters (of the active members who vote\.).*?keeps it\./,
    "at least our supermajority share $1",
  );
}

/**
 * Document key listing the decision cards whose steps were printed from
 * library text. A writer can reach the same words by deleting sentences, so
 * the words alone never say whose they are.
 */
const LIBRARY_WORDING_KEY = "decisionCardsWithLibrarySteps";

/** True only for the whole library text. One changed character makes it theirs. */
export function hasLibraryDecisionSteps(
  cardId: string,
  sections: DecisionApproachDetailEntry | undefined,
): boolean {
  const library =
    cardWithFinishedSteps(cardId)?.sections.stepByStepInstructions;
  // A Rule stored only as text reopens with one part and no steps.
  const steps = sections?.stepByStepInstructions?.trim();
  return (
    library !== undefined &&
    (steps === library || steps === earlierWording(library))
  );
}

/** The texts {@link withFinishedDecisionWording} can print for a card. */
export function finishedDecisionSteps(cardId: string): string[] {
  const card = cardWithFinishedSteps(cardId);
  return card
    ? Object.values(card.finishedSections.stepByStepInstructions)
    : [];
}

/** Prints the branch of a card's library text that the picked cards settle. */
export function withFinishedDecisionWording(
  cardId: string,
  sections: DecisionApproachDetailEntry,
  pickedCardIds: readonly string[],
): DecisionApproachDetailEntry {
  const card = cardWithFinishedSteps(cardId);
  if (!card || !hasLibraryDecisionSteps(cardId, sections)) return sections;
  return {
    ...sections,
    stepByStepInstructions:
      card.finishedSections.stepByStepInstructions[
        finishedVariantFor(pickedCardIds)
      ],
  };
}

/** Records which cards {@link withFinishedDecisionWording} printed. */
export function libraryWordingRecord(
  cardIds: readonly string[],
): Record<string, unknown> {
  return cardIds.length > 0 ? { [LIBRARY_WORDING_KEY]: [...cardIds] } : {};
}

/**
 * Gives a published card its whole library text back for editing, so the next
 * publish prints the branch for the methods picked by then. A card with no
 * record keeps its published words.
 */
export function withLibraryDecisionSteps(
  cardId: string,
  sections: DecisionApproachDetailEntry,
  document: Record<string, unknown>,
): DecisionApproachDetailEntry {
  const recorded = document[LIBRARY_WORDING_KEY];
  const card = cardWithFinishedSteps(cardId);
  if (!card || !Array.isArray(recorded) || !recorded.includes(cardId)) {
    return sections;
  }
  const printed = finishedDecisionSteps(cardId).flatMap((text) => [
    text,
    earlierWording(text),
  ]);
  if (!printed.includes(sections.stepByStepInstructions)) return sections;
  return {
    ...sections,
    stepByStepInstructions: card.sections.stepByStepInstructions,
  };
}

/** The document as anyone but its owner may receive it. */
export function withoutLibraryWordingRecord<T>(document: T): T {
  if (
    !document ||
    typeof document !== "object" ||
    !(LIBRARY_WORDING_KEY in document)
  ) {
    return document;
  }
  const copy = { ...document } as Record<string, unknown>;
  delete copy[LIBRARY_WORDING_KEY];
  return copy as T;
}
