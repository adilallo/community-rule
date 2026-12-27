import jobsFile from "../../data/create/customRule/_jobs.json";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import type {
  CreateFlowState,
  DecisionApproachDetailEntry,
} from "../../app/(app)/create/types";
import type { CardEngineEntry, JobsFile } from "./deckTypes";
import {
  EARLIER_CHANGING_THIS_RULE_STEPS,
  type DecisionStepsTexts,
  type FinishedVariant,
} from "./earlierChangingThisRuleSteps";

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

function earlierSteps(cardId: string): readonly DecisionStepsTexts[] {
  return cardId === "changing-this-rule"
    ? EARLIER_CHANGING_THIS_RULE_STEPS
    : [];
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
    (steps === library ||
      earlierSteps(cardId).some((earlier) => steps === earlier.library))
  );
}

/** The texts {@link withFinishedDecisionWording} can print for a card. */
export function finishedDecisionSteps(cardId: string): string[] {
  const card = cardWithFinishedSteps(cardId);
  return card
    ? Object.values(card.finishedSections.stepByStepInstructions)
    : [];
}

/** The newest texts these steps were printed from, when they are not today's. */
function earlierTextsPrinted(
  cardId: string,
  sections: DecisionApproachDetailEntry | undefined,
): DecisionStepsTexts | undefined {
  const steps = sections?.stepByStepInstructions;
  if (!steps || finishedDecisionSteps(cardId).includes(steps)) return undefined;
  return earlierSteps(cardId).find(({ finished }) =>
    Object.values(finished).includes(steps),
  );
}

/** True for a branch in words the library has changed since. */
export function hasEarlierPrintedSteps(
  cardId: string,
  sections: DecisionApproachDetailEntry | undefined,
): boolean {
  return earlierTextsPrinted(cardId, sections) !== undefined;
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

/**
 * The same for a card that keeps the words it was finished with: a branch in
 * earlier words gives way only to another branch, in those same words.
 * Changing a card's `endsInVote` would so reword Rules nobody touched.
 */
export function withKeptDecisionWording(
  cardId: string,
  sections: DecisionApproachDetailEntry,
  pickedCardIds: readonly string[],
): DecisionApproachDetailEntry {
  const earlier = earlierTextsPrinted(cardId, sections);
  if (!earlier) return sections;
  return {
    ...sections,
    stepByStepInstructions: earlier.finished[finishedVariantFor(pickedCardIds)],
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
 * record, or with a branch in earlier words, keeps its published words.
 */
export function withLibraryDecisionSteps(
  cardId: string,
  sections: DecisionApproachDetailEntry,
  document: Record<string, unknown>,
  replacesEarlierWords = false,
): DecisionApproachDetailEntry {
  const recorded = document[LIBRARY_WORDING_KEY];
  const card = cardWithFinishedSteps(cardId);
  if (!card || !Array.isArray(recorded) || !recorded.includes(cardId)) {
    return sections;
  }
  const isToday = finishedDecisionSteps(cardId).includes(
    sections.stepByStepInstructions,
  );
  if (
    !isToday &&
    !(replacesEarlierWords && hasEarlierPrintedSteps(cardId, sections))
  ) {
    return sections;
  }
  return {
    ...sections,
    stepByStepInstructions: card.sections.stepByStepInstructions,
  };
}

/**
 * Cards of an opened Rule that printed words the next save would replace: a
 * whole library text no record names, or a recorded branch in earlier words.
 * Replacing them would put other words under the day people agreed.
 */
export function cardsKeepingPrintedWords(
  opened: CreateFlowState,
  document: Record<string, unknown>,
): Record<string, boolean> {
  const recorded = document[LIBRARY_WORDING_KEY];
  const kept = (opened.selectedDecisionApproachIds ?? []).filter((id) =>
    (Array.isArray(recorded) && recorded.includes(id)
      ? hasEarlierPrintedSteps
      : hasLibraryDecisionSteps)(id, opened.decisionApproachDetailsById?.[id]),
  );
  return Object.fromEntries(kept.map((id) => [id, true]));
}

/** Only the owner's editor needs the record. */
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
