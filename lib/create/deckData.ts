import jobsFile from "../../data/create/customRule/_jobs.json";
import type { DeckEngine, DeckId, JobsFile } from "./deckTypes";

export interface DeckData {
  deck: DeckId;
  engine: DeckEngine;
  config: Pick<
    JobsFile,
    "displayLimit" | "maxAddedInSeven" | "tierOrder" | "covers"
  >;
}

const { decks, ...config } = jobsFile as JobsFile;

/**
 * One deck's questions, cards and display config. Pages that only list cards
 * read this file, so the weights in deckRecommend.ts stay out of their load.
 */
export function deckData(deck: DeckId): DeckData {
  return { deck, engine: decks[deck], config };
}

/** Every card in deck order, job by job, then by priority inside each job. */
export function deckOrder(data: DeckData): string[] {
  const jobIndex = new Map(data.engine.jobs.map((j, i) => [j.id, i]));
  const key = (id: string) => {
    const e = data.engine.cards[id];
    return (jobIndex.get(e.job) ?? data.engine.jobs.length) * 1000 + e.priority;
  };
  return Object.keys(data.engine.cards).sort((x, y) => key(x) - key(y));
}

export function templateDeck(
  data: DeckData,
  templateCardIds: string[],
): { deck: DeckId; first: string[]; rest: string[] } {
  const live = new Set(Object.keys(data.engine.cards));
  const first = [...new Set(templateCardIds)].filter((id) => live.has(id));
  const chosen = new Set(first);
  return {
    deck: data.deck,
    first,
    rest: deckOrder(data).filter((id) => !chosen.has(id)),
  };
}
