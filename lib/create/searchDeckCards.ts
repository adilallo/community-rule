export type SearchableCard = {
  label: string;
  /** What the card covers. Searched, never shown. */
  part?: string;
  supportText?: string;
};

/**
 * Cards whose name, part or sentence holds the words typed, in that order of
 * match. Deck order holds inside each. An empty search returns every card.
 */
export function searchDeckCards<T extends SearchableCard>(
  cards: readonly T[],
  query: string,
): T[] {
  const words = query.trim().toLowerCase();
  if (!words) return [...cards];
  const found: [T[], T[], T[]] = [[], [], []];
  for (const card of cards) {
    const place = [card.label, card.part, card.supportText].findIndex((text) =>
      text?.toLowerCase().includes(words),
    );
    if (place >= 0) found[place].push(card);
  }
  return found.flat();
}
