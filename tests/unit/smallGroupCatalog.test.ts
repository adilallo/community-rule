import { describe, expect, it } from "vitest";
import conflictsFile from "../../data/create/customRule/_cardConflicts.json";
import templateChips from "../../data/templates/templateChips.json";
import { deckData } from "../../lib/create/deckData";
import { recommendDeck } from "../../lib/create/deckRecommend";
import { DECK_IDS, KINDS, type DeckId } from "../../lib/create/deckTypes";
import { GOVERNANCE_TEMPLATE_CATALOG } from "../../lib/templates/governanceTemplateCatalog";

/** How many members an agreement needs before its steps can work. */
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

describe("agreements that need a minimum number of members", () => {
  it.each([
    ["oneMember", 1],
    ["twoToFive", 2],
    ["sixToFifteen", 6],
  ])("are not recommended at %s when they need more", (size, smallest) => {
    for (const mainKind of KINDS) {
      for (const deck of DECK_IDS) {
        const { recommended } = recommendDeck(deckData(deck), {
          size,
          mainKind,
        });
        for (const { id, alternative } of recommended) {
          for (const pick of [id, alternative ?? ""]) {
            expect(SMALLEST_SIZE[pick] ?? 1, pick).toBeLessThanOrEqual(
              smallest,
            );
          }
        }
      }
    }
  });
});

describe("starting templates", () => {
  it("hold no card that needs more members than the template asks for", () => {
    for (const template of GOVERNANCE_TEMPLATE_CATALOG) {
      const smallest = Number(/\d+/.exec(template.size)?.[0] ?? 1);
      const chips = Object.values(
        templateChips.templates[
          template.slug as keyof typeof templateChips.templates
        ],
      ).flat() as string[];
      for (const id of chips) {
        expect(
          SMALLEST_SIZE[id] ?? 1,
          `${template.slug}: ${id}`,
        ).toBeLessThanOrEqual(smallest);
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
