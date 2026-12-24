import { describe, expect, it } from "vitest";
import conflictsFile from "../../data/create/customRule/_cardConflicts.json";
import templateChips from "../../data/templates/templateChips.json";
import { deckData, recommendDeck } from "../../lib/create/deckRecommend";
import {
  DECK_IDS,
  KINDS,
  SMALLEST_IN_BAND,
  type DeckId,
  type SizeBand,
} from "../../lib/create/deckTypes";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../lib/templates/governanceTemplateCatalog";

const SMALLEST_SIZE: Record<string, number> = {
  "hearing-panel": 13,
  "panel-drawn-by-lot": 13,
  "coordinating-committee": 13,
  "advisory-committees": 6,
  "conflict-working-group": 6,
  "liquid-democracy": 6,
  "quadratic-voting": 6,
  "petition-and-referendum": 6,
  "phone-and-text-tree": 6,
  "member-classes": 6,
  "cumulative-voting": 6,
  "participatory-budgeting": 6,
  "decisions-about-one-person": 6,
  "joining-in-crews": 6,
  "supermajority-rule": 4,
  "majority-rule": 3,
  "formal-motions": 3,
};

const cardsWithASize = DECK_IDS.flatMap((deck) =>
  Object.entries(deckData(deck).engine.cards).flatMap(([id, card]) =>
    card.smallestSize ? [{ deck, id, smallestSize: card.smallestSize }] : [],
  ),
);

describe("cards that need a minimum number of members", () => {
  it("names the decided size for each card and none for the rest", () => {
    expect(
      Object.fromEntries(cardsWithASize.map((c) => [c.id, c.smallestSize])),
    ).toEqual(SMALLEST_SIZE);
  });

  it.each(["oneMember", "twoToFive", "sixToTwelve"] as SizeBand[])(
    "are not recommended to a %s community that cannot run them",
    (size) => {
      for (const mainKind of KINDS) {
        for (const deck of DECK_IDS) {
          const picked = recommendDeck(deckData(deck), {
            size,
            mainKind,
          }).recommended.map((card) => card.id);
          const tooBig = cardsWithASize.filter(
            (card) =>
              card.deck === deck && card.smallestSize > SMALLEST_IN_BAND[size],
          );
          for (const card of tooBig) expect(picked).not.toContain(card.id);
        }
      }
    },
  );

  it("are held back by the size alone, even where the facets allow them", () => {
    const data = deckData("conflictManagement");
    const facets = structuredClone(data.facets);
    facets["hearing-panel"].size.twoToFive = true;
    for (const kind of Object.keys(facets["hearing-panel"].orgType)) {
      (facets["hearing-panel"].orgType as Record<string, boolean>)[kind] = true;
    }
    const picks = (smallestSize?: number) => {
      const engine = structuredClone(data.engine);
      engine.cards["hearing-panel"].smallestSize = smallestSize;
      engine.cards["hearing-panel"].priority = 1;
      return recommendDeck(
        { ...data, facets, engine },
        { size: "twoToFive", mainKind: "workersCoop" },
        { limit: 50 },
      ).recommended.map((card) => card.id);
    };
    expect(picks(undefined)).toContain("hearing-panel");
    expect(picks(13)).not.toContain("hearing-panel");
  });

  it.each([...KINDS])(
    "leave a %s of 2 to 5 with a card for its big decisions",
    (mainKind) => {
      const data = deckData("decisionApproaches");
      const picked = recommendDeck(data, { size: "twoToFive", mainKind });
      expect(
        picked.recommended.some(
          (card) =>
            data.engine.cards[card.id].job === "big" ||
            data.config.covers?.[card.id]?.includes("big"),
        ),
      ).toBe(true);
    },
  );
});

describe("starting templates", () => {
  it("hold no card that needs more members than the template asks for", () => {
    const sizes = Object.fromEntries(
      cardsWithASize.map((card) => [card.id, card.smallestSize]),
    );
    for (const template of GOVERNANCE_TEMPLATE_CATALOG) {
      const smallest = Number(/\d+/.exec(template.size)?.[0] ?? 1);
      const chips = Object.values(
        templateChips.templates[
          template.slug as keyof typeof templateChips.templates
        ],
      ).flat() as string[];
      for (const id of chips) {
        expect(sizes[id] ?? 1, `${template.slug}: ${id}`).toBeLessThanOrEqual(
          smallest,
        );
      }
    }
  });

  it("give Federated Clusters Mediation in place of Hearing panel", () => {
    const { conflictManagement } =
      templateChips.templates["federated-clusters"];
    expect(conflictManagement).toContain("mediation");
    expect(conflictManagement).not.toContain("hearing-panel");
  });
});

describe("known clashes between cards", () => {
  it("names two different cards of one deck, once per pair", () => {
    const seen = new Set<string>();
    for (const { deck, a, b, why } of conflictsFile.pairs) {
      const { cards } = deckData(deck as DeckId).engine;
      expect(cards, a).toHaveProperty(a);
      expect(cards, b).toHaveProperty(b);
      expect(a).not.toBe(b);
      expect(why.length).toBeGreaterThan(0);
      const key = [a, b].sort().join(" ");
      expect(seen.has(key), key).toBe(false);
      seen.add(key);
    }
  });

  it("records who decides a hire and who decides spending", () => {
    const pairs = conflictsFile.pairs.map(({ a, b }) => `${a} ${b}`);
    expect(pairs).toContain("when-to-ask-the-group pay-and-hiring");
    expect(pairs).toContain("spending-limits annual-budget");
  });
});
