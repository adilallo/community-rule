import jobsFile from "../../data/create/customRule/_jobs.json";
import { DECK_IDS, type DeckId } from "../../lib/create/deckTypes";
import {
  missingPartsFor,
  missingPartsSentence,
} from "../../lib/create/missingParts";
import messages from "../../messages/en/index";

const copy = messages.create.customRule.recommendations.missingParts;

export const OWN_CARD = "8f0e6a52-6c0e-4b53-9a43-0b7f1f1f2a11";

/** One set of picks for every combination of missing parts, with both sentences. */
export function missingPartsCases(): {
  deck: DeckId;
  cardIds: string[];
  missing: string[];
  full: string;
  short: string;
}[] {
  return DECK_IDS.flatMap((deck) => {
    const parts = missingPartsFor(deck, []);
    const cards = Object.keys(jobsFile.decks[deck].cards);
    const leaves = (card: string) => missingPartsFor(deck, [card]);
    const cardFor = parts.map(
      (part) =>
        cards.find(
          (card) =>
            leaves(card).length === parts.length - 1 &&
            !leaves(card).includes(part),
        )!,
    );
    const namesNoPart = cards.filter(
      (card) => leaves(card).length === parts.length,
    );
    return Array.from({ length: 2 ** parts.length - 1 }, (_, picked) =>
      cardFor.filter((_card, index) => picked & (1 << index)),
    ).flatMap((picks) =>
      [picks.length ? picks : namesNoPart.slice(0, 1), [...picks, OWN_CARD]]
        .filter((cardIds) => cardIds.length > 0)
        .map((cardIds) => ({
          deck,
          cardIds,
          missing: missingPartsFor(deck, cardIds),
          full: missingPartsSentence(deck, cardIds, copy),
          short: missingPartsSentence(deck, cardIds, copy, { short: true }),
        })),
    );
  });
}
