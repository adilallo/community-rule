import { keepValue } from "../../app/(app)/create/utils/openCardStorage";
import {
  draftCopyNow,
  PLAIN_COPY,
  type DraftCopy,
} from "../../lib/create/draftAccount";

const KEPT_VALUES_KEY = "create-flow-kept-values";
const WORDS = {
  details: { meaning: "We show up.", signals: "" },
  blocks: null,
};

const storedValues = (
  copy: DraftCopy = PLAIN_COPY,
): { ruleId?: string; savedFor?: string }[] =>
  JSON.parse(localStorage.getItem(KEPT_VALUES_KEY + copy) ?? "[]");

/** Words kept on a value of each finished Rule and, for `undefined`, of the draft in this browser. */
export function keepWordsOf(...ruleIds: (string | undefined)[]): void {
  for (const ruleId of ruleIds) keepValue(ruleId, "trust", WORDS);
}

/** Words that wait for the draft on this account. */
export function keepWordsSavedFor(userId: string, id = "care"): void {
  localStorage.setItem(
    KEPT_VALUES_KEY,
    JSON.stringify([...storedValues(), { id, words: WORDS, savedFor: userId }]),
  );
}

/** Whose words this browser holds: a Rule's ID, "draft" or "saved for <account>". */
export const ownersOfKeptWords = (): string[] =>
  [...new Set([draftCopyNow(), PLAIN_COPY])]
    .flatMap((copy) => storedValues(copy))
    .map(({ ruleId, savedFor }) =>
      savedFor ? `saved for ${savedFor}` : (ruleId ?? "draft"),
    );
