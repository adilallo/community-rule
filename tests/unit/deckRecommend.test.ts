import { describe, expect, it } from "vitest";
import { deckData, recommendDeck } from "../../lib/create/deckRecommend";
import {
  KINDS,
  type DeckId,
  type GroupAnswers,
  type Kind,
} from "../../lib/create/deckTypes";

const { sizeAnswers } = deckData("decisionApproaches").config;

describe("recommendDeck typed main kind", () => {
  const sizeOnly = {
    size: "sixToTwelve",
    mainKind: null,
  };

  it("treats a typed main kind as no kind so eligibility falls back to size", () => {
    const typed = recommendDeck(deckData("decisionApproaches"), {
      size: "sixToTwelve",
      mainKind: "streetMedicCrew" as Kind,
    });
    const none = recommendDeck(deckData("decisionApproaches"), sizeOnly);
    const coop = recommendDeck(deckData("decisionApproaches"), {
      size: "sixToTwelve",
      mainKind: "workersCoop",
    });

    expect(typed.fallback).toBe(false);
    expect(typed.recommended.map((card) => card.id)).toEqual(
      none.recommended.map((card) => card.id),
    );
    expect(
      typed.recommended.some(
        (card) =>
          (card.reason.kind === "fit" || card.reason.kind === "opened") &&
          card.reason.matched.includes("kind"),
      ),
    ).toBe(false);
    expect(
      coop.recommended.some(
        (card) =>
          (card.reason.kind === "fit" || card.reason.kind === "opened") &&
          card.reason.matched.includes("kind"),
      ),
    ).toBe(true);
  });

  it("lets a worker co-op kind default beat other-kind ties for big decisions", () => {
    const result = recommendDeck(deckData("decisionApproaches"), {
      size: "thirteenToOneHundred",
      mainKind: "workersCoop",
      otherKinds: ["forProfit"],
      scale: ["local"],
      stage: "established",
    });
    expect(result.recommended.find((card) => card.job === "big")?.id).toBe(
      "modified-consensus",
    );
  });

  it("keeps other catalog kinds as ranking hints, not as the main kind", () => {
    const typedWithOther = recommendDeck(deckData("decisionApproaches"), {
      size: "sixToTwelve",
      mainKind: null,
      otherKinds: ["workersCoop"],
    });
    const none = recommendDeck(deckData("decisionApproaches"), sizeOnly);

    expect(typedWithOther.fallback).toBe(false);
    expect(new Set(typedWithOther.recommended.map((card) => card.job))).toEqual(
      new Set(none.recommended.map((card) => card.job)),
    );
    expect(
      typedWithOther.recommended.some(
        (card) =>
          (card.reason.kind === "fit" || card.reason.kind === "opened") &&
          card.reason.matched.includes("kind"),
      ),
    ).toBe(false);
  });
});

describe("the first agreement of a job", () => {
  const pick = (deck: DeckId, job: string, answers: GroupAnswers) =>
    recommendDeck(deckData(deck), answers).recommended.find(
      (card) => card.job === job && card.tier !== "answers",
    )?.id;

  it.each<[Kind | null, string]>([
    ["nonprofit", "elected-board-of-directors"],
    ["workersCoop", "elected-board-of-directors"],
    ["tenantUnion", "elected-board-of-directors"],
    ["mutualAid", "delegated-decision-making"],
    ["forProfit", "delegated-decision-making"],
    ["openSource", "delegated-decision-making"],
    ["dao", "delegated-decision-making"],
    ["other", "delegated-decision-making"],
    [null, "delegated-decision-making"],
  ])("for roles and %s is %s", (mainKind, id) => {
    for (const size of [null, "thirteenToOneHundred"]) {
      const answers = { size, mainKind, stage: "established" as const };
      expect(pick("decisionApproaches", "roles", answers)).toBe(id);
      expect(
        pick("decisionApproaches", "roles", {
          ...answers,
          otherKinds: ["forProfit"],
        }),
      ).toBe(id);
    }
  });

  it("for serious cases is Mediation before Conflict working group", () => {
    const answers = { mainKind: "mutualAid" as const };
    expect(pick("conflictManagement", "formal", answers)).toBe("mediation");
  });

  it("is a token vote for a DAO and for no other kind", () => {
    for (const mainKind of [...KINDS, null]) {
      for (const size of [null, ...Object.keys(sizeAnswers)]) {
        const { recommended } = recommendDeck(deckData("decisionApproaches"), {
          size,
          mainKind,
          stage: "growthStage",
        });
        const tokenCards = recommended.filter((card) =>
          card.id.startsWith("token-votes"),
        );
        if (mainKind !== "dao") expect(tokenCards).toEqual([]);
        else if (size === "thirteenToOneHundred") {
          expect(tokenCards.map((card) => card.id)).toContain(
            "token-votes-for-big-decisions",
          );
        }
      }
    }
  });
});
