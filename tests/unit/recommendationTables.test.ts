import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { deckData } from "../../lib/create/deckData";
import { recommendDeck } from "../../lib/create/deckRecommend";
import {
  DECK_IDS,
  KINDS,
  SIZE_BANDS,
  type Kind,
} from "../../lib/create/deckTypes";

const TABLES = readFileSync(
  path.resolve(__dirname, "../fixtures/recommendation-tables.md"),
  "utf8",
);

const cellsOf = (row: string) =>
  row
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());

/** Each question's cells by kind and then by size. */
const CELLS = TABLES.split("\n## ")
  .slice(1)
  .map((section) => {
    const [heading, ...lines] = section.split("\n");
    const [head, , ...rows] = lines.filter((line) => line.startsWith("|"));
    return {
      question: heading.trim(),
      sizes: cellsOf(head).slice(1),
      rows: rows.map(cellsOf).map(([kind, ...cells]) => ({ kind, cells })),
    };
  });

const QUESTIONS = DECK_IDS.flatMap((deck) =>
  deckData(deck)
    .engine.jobs.filter(({ displayTier }) => displayTier !== "none")
    .map(({ id }) => ({ deck, id })),
);

describe("recommendation tables", () => {
  it("hold every question, kind and size", () => {
    expect(CELLS.map(({ question }) => question).sort()).toEqual(
      QUESTIONS.map(({ id }) => id).sort(),
    );
    for (const { sizes, rows } of CELLS) {
      expect(sizes).toEqual([...SIZE_BANDS]);
      expect(rows.map(({ kind }) => kind).sort()).toEqual([...KINDS].sort());
    }
  });

  it.each(CELLS)("match the picks for $question", ({ question, rows }) => {
    const deck = QUESTIONS.find(({ id }) => id === question)!.deck;
    for (const { kind, cells } of rows) {
      cells.forEach((cell, index) => {
        const where = `${question}, ${kind}, ${SIZE_BANDS[index]}`;
        const { recommended } = recommendDeck(deckData(deck), {
          size: SIZE_BANDS[index],
          mainKind: kind as Kind,
          scale: ["local"],
          stage: "established",
        });
        const card = recommended.find(
          (row) => row.job === question && row.tier !== "answers",
        );
        if (cell === "skipped") {
          expect(card, where).toBeUndefined();
          return;
        }
        const [first, second] = cell.split(", ");
        expect(card?.id, where).toBe(first);
        if (card?.alternative || !second) {
          expect(card?.alternative, where).toBe(second);
          return;
        }
        // Another question of the deck already shows it.
        expect(
          recommended.flatMap(({ id, alternative }) => [id, alternative]),
          where,
        ).toContain(second);
      });
    }
  });
});
