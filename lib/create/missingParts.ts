import jobsFile from "../../data/create/customRule/_jobs.json";
import {
  CHANGING_THIS_RULE_SCOPE,
  SPENDING_OVER_500_SCOPE,
} from "./decisionApproachKeyResources";
import type { DeckId, JobsFile } from "./deckTypes";

/**
 * The parts of each question, in the order the sentence names them, with the
 * jobs that cover them. A job left out here names no part.
 */
const PARTS = {
  communication: [
    ["chat", ["chat", "reach-everyone", "public", "conduct"]],
    ["meetings", ["meetings", "conduct"]],
    ["records", ["records", "people"]],
    ["passwords", ["access"]],
  ],
  membership: [
    ["joining", ["joining"]],
    ["staying", ["levels", "onboarding"]],
    ["leaving", ["staying-and-leaving", "removal"]],
  ],
  decisionApproaches: [
    ["everyday", ["everyday"]],
    ["big", ["big"]],
    ["changingThisRule", ["rule-change"]],
    ["emergencies", ["emergency"]],
    ["money", ["money"]],
    ["spending", ["spending"]],
    ["roles", ["roles"]],
  ],
  conflictManagement: [
    ["firstSteps", ["ladder"]],
    ["seriousCases", ["formal"]],
    ["safety", ["safety"]],
    ["repair", ["repair-and-removal"]],
  ],
} as const satisfies Record<
  DeckId,
  readonly (readonly [part: string, jobs: readonly string[]])[]
>;

export type MissingPartsCopy = {
  noCard: string;
  ownCard: string;
  ownCardShort: string;
  or: string;
  and: string;
  more: string;
  parts: Record<DeckId, Record<string, string>>;
  questions: Record<DeckId, string>;
};

/** A longer list, with its commas, spaces and period, takes a third line at 390. */
const LONGEST_SHORT_LIST = 33;

const jobs = jobsFile as unknown as JobsFile;

function isLibraryCard(deck: DeckId, cardId: string): boolean {
  return Object.hasOwn(jobs.decks[deck].cards, cardId);
}

/** A picked decision card's details, by card id. */
export type DetailsWithScopes = Readonly<
  Record<string, { selectedApplicableScope?: readonly string[] } | undefined>
>;

/** The jobs a decision agreement also covers with one of these scopes ticked. */
const SCOPE_JOBS = [
  [CHANGING_THIS_RULE_SCOPE, "rule-change"],
  [SPENDING_OVER_500_SCOPE, "spending"],
] as const;

/** Only what is ticked counts, not what a card's own list offers. */
function tickedScopeJobs(
  cardIds: readonly string[],
  detailsById: DetailsWithScopes,
): string[] {
  const ticked = cardIds.flatMap(
    (id) => detailsById[id]?.selectedApplicableScope ?? [],
  );
  return SCOPE_JOBS.filter(([scope]) => ticked.includes(scope)).map(
    ([, job]) => job,
  );
}

/** Part keys no picked card covers. A community's own card covers none. */
export function missingPartsFor(
  deck: DeckId,
  cardIds: readonly string[],
  decisionDetailsById: DetailsWithScopes = {},
): string[] {
  const covered = new Set(
    cardIds.flatMap((id) =>
      isLibraryCard(deck, id)
        ? [jobs.decks[deck].cards[id].job, ...(jobs.covers?.[id] ?? [])]
        : [],
    ),
  );
  if (deck === "decisionApproaches") {
    for (const job of tickedScopeJobs(cardIds, decisionDetailsById)) {
      covered.add(job);
    }
  }
  return PARTS[deck]
    .filter(([, partJobs]) => !partJobs.some((job) => covered.has(job)))
    .map(([part]) => part);
}

/** "a, b and c", with `word` before the last one. */
export function joinNames(names: readonly string[], word: string): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${word} ${names[names.length - 1]}`;
}

/** A word joiner is needed too: a line can break after a hyphen. */
function onOneLine(text: string): string {
  return text.replaceAll(" ", "\u00a0").replaceAll("-", "-\u2060");
}

/** The words for below 640, where the only line break comes before the list. */
function shortSentence(
  sentence: string,
  names: readonly string[],
  word: string,
  copy: MissingPartsCopy,
): string {
  const [lead, end] = sentence.split(" {parts}");
  const all = joinNames(names, word) + end;
  const list =
    all.length <= LONGEST_SHORT_LIST
      ? all
      : copy.more
          .replace("{parts}", names[0])
          .replace("{count}", String(names.length - 1)) + end;
  return `${onOneLine(lead)} ${onOneLine(list)}`;
}

/**
 * The sentence beside Confirm and in a review row. Empty before the first
 * pick and when every part has a card.
 */
export function missingPartsSentence(
  deck: DeckId,
  cardIds: readonly string[],
  copy: MissingPartsCopy,
  {
    short = false,
    decisionDetailsById,
  }: { short?: boolean; decisionDetailsById?: DetailsWithScopes } = {},
): string {
  if (cardIds.length === 0) return "";
  const names = missingPartsFor(deck, cardIds, decisionDetailsById).map(
    (part) => copy.parts[deck][part],
  );
  if (names.length === 0) return "";
  const hasOwnCard = cardIds.some((id) => !isLibraryCard(deck, id));
  const word = hasOwnCard ? copy.and : copy.or;
  if (short) {
    const sentence = hasOwnCard ? copy.ownCardShort : copy.noCard;
    return shortSentence(sentence, names, word, copy);
  }
  return (hasOwnCard ? copy.ownCard : copy.noCard).replace(
    "{parts}",
    joinNames(names, word),
  );
}

/** The review footer's sentence, naming each question with no card at all. */
export function emptyQuestionsSentence(
  decks: readonly DeckId[],
  copy: MissingPartsCopy,
  { short = false }: { short?: boolean } = {},
): string {
  if (decks.length === 0) return "";
  const names = decks.map((deck) => copy.questions[deck]);
  return short
    ? shortSentence(copy.noCard, names, copy.or, copy)
    : copy.noCard.replace("{parts}", joinNames(names, copy.or));
}
