import jobsFile from "../../data/create/customRule/_jobs.json";
import decisionApproachesMessages from "../../messages/en/create/customRule/decisionApproaches.json";
import membershipMessages from "../../messages/en/create/customRule/membership.json";
import type {
  CreateFlowState,
  DecisionApproachDetailEntry,
  MembershipMethodDetailEntry,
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

/** The same record for membership agreements, by {@link withFinishedMembershipWording}. */
const LIBRARY_SENTENCES_KEY = "membershipCardsWithLibrarySentences";

function isRecorded(
  document: Record<string, unknown>,
  key: string,
  cardId: string,
): boolean {
  const recorded = document[key];
  return Array.isArray(recorded) && recorded.includes(cardId);
}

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

type MembershipPart = keyof MembershipMethodDetailEntry;

/** A sentence that asks what else the Rule holds, and what a finished Rule prints. */
type OpenSentence = {
  sentence: string;
  ruleHas: string[];
  finished: string;
  otherwise: string;
};

type MembershipCard = {
  id: string;
  sections: MembershipMethodDetailEntry;
  finishedSentences?: Partial<Record<MembershipPart, OpenSentence[]>>;
};

type PartWithOpenSentences = {
  part: MembershipPart;
  libraryText: string;
  sentences: OpenSentence[];
};

function partsWithOpenSentences(cardId: string): PartWithOpenSentences[] {
  const card = (membershipMessages.methods as MembershipCard[]).find(
    ({ id }) => id === cardId,
  );
  return Object.entries(card?.finishedSentences ?? {}).map(
    ([key, sentences]) => {
      const part = key as MembershipPart;
      return { part, libraryText: card!.sections[part], sentences };
    },
  );
}

function withSentence(
  text: string,
  { sentence, finished, otherwise }: OpenSentence,
  ruleHasIt: boolean,
): string {
  const printed = ruleHasIt ? finished : otherwise;
  return text.replace(` ${sentence}`, () => (printed ? ` ${printed}` : ""));
}

/** True only for a whole library text. One changed character makes it theirs. */
export function hasLibraryMembershipSentences(
  cardId: string,
  sections: MembershipMethodDetailEntry | undefined,
): boolean {
  return partsWithOpenSentences(cardId).some(
    ({ part, libraryText }) => sections?.[part] === libraryText,
  );
}

/** Settles a membership card's open sentences by the other cards in the Rule. */
export function withFinishedMembershipWording(
  cardId: string,
  sections: MembershipMethodDetailEntry,
  pickedCardIds: readonly string[],
): MembershipMethodDetailEntry {
  const settled = { ...sections };
  for (const { part, libraryText, sentences } of partsWithOpenSentences(
    cardId,
  )) {
    if (sections[part] !== libraryText) continue;
    settled[part] = sentences.reduce(
      (text, sentence) =>
        withSentence(
          text,
          sentence,
          sentence.ruleHas.some((id) => pickedCardIds.includes(id)),
        ),
      libraryText,
    );
  }
  return settled;
}

/**
 * Records which cards {@link withFinishedDecisionWording} and
 * {@link withFinishedMembershipWording} printed.
 */
export function libraryWordingRecord(cardIds: {
  decisionApproaches: readonly string[];
  membership: readonly string[];
}): Record<string, unknown> {
  return {
    ...(cardIds.decisionApproaches.length > 0
      ? { [LIBRARY_WORDING_KEY]: [...cardIds.decisionApproaches] }
      : {}),
    ...(cardIds.membership.length > 0
      ? { [LIBRARY_SENTENCES_KEY]: [...cardIds.membership] }
      : {}),
  };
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
  const card = cardWithFinishedSteps(cardId);
  if (!card || !isRecorded(document, LIBRARY_WORDING_KEY, cardId)) {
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
 * The same as {@link withLibraryDecisionSteps}, for a membership card. A part
 * from before its sentence joined the library can equal the text that leaves
 * the sentence out. So it counts only when these cards would print it today,
 * or a save would add the sentence to a Rule finished without it.
 */
export function withLibraryMembershipSentences(
  cardId: string,
  sections: MembershipMethodDetailEntry,
  document: Record<string, unknown>,
  pickedCardIds: readonly string[],
): MembershipMethodDetailEntry {
  if (!isRecorded(document, LIBRARY_SENTENCES_KEY, cardId)) return sections;
  const restored = { ...sections };
  for (const { part, libraryText } of partsWithOpenSentences(cardId)) {
    const printed = withFinishedMembershipWording(
      cardId,
      { ...sections, [part]: libraryText },
      pickedCardIds,
    );
    if (sections[part] === printed[part]) restored[part] = libraryText;
  }
  return restored;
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
  const decisions = (opened.selectedDecisionApproachIds ?? []).filter((id) =>
    (isRecorded(document, LIBRARY_WORDING_KEY, id)
      ? hasEarlierPrintedSteps
      : hasLibraryDecisionSteps)(id, opened.decisionApproachDetailsById?.[id]),
  );
  const memberships = (opened.selectedMembershipMethodIds ?? []).filter(
    (id) =>
      !isRecorded(document, LIBRARY_SENTENCES_KEY, id) &&
      hasLibraryMembershipSentences(
        id,
        opened.membershipMethodDetailsById?.[id],
      ),
  );
  return Object.fromEntries(
    [...decisions, ...memberships].map((id) => [id, true]),
  );
}

/** Only the owner's editor needs the record. */
export function withoutLibraryWordingRecord<T>(document: T): T {
  if (!document || typeof document !== "object") return document;
  const copy = { ...document } as Record<string, unknown>;
  delete copy[LIBRARY_WORDING_KEY];
  delete copy[LIBRARY_SENTENCES_KEY];
  return copy as T;
}
