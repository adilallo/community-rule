import { describe, expect, it } from "vitest";
import { deckData, deckOrder } from "../../lib/create/deckData";
import { recommendDeck } from "../../lib/create/deckRecommend";
import {
  KINDS,
  SIZE_BANDS,
  type DeckId,
  type GroupAnswers,
  type Kind,
} from "../../lib/create/deckTypes";

const recommend = (deck: DeckId, answers: GroupAnswers) =>
  recommendDeck(deckData(deck), answers);

const pickFor = (deck: DeckId, job: string, answers: GroupAnswers) =>
  recommend(deck, answers).recommended.find(
    (card) => card.job === job && card.tier !== "answers",
  );

const idsIn = (deck: DeckId, answers: GroupAnswers) =>
  recommend(deck, answers).recommended.flatMap(({ id, alternative }) => [
    id,
    alternative,
  ]);

describe("recommendDeck without a size or a main kind", () => {
  it.each<GroupAnswers>([
    {},
    { size: "sixToFifteen" },
    { mainKind: "workersCoop" },
    { size: "sixToTwelve", mainKind: "workersCoop" },
  ])("recommends nothing for %o", (answers) => {
    const result = recommend("decisionApproaches", answers);
    expect(result.fallback).toBe(true);
    expect(result.recommended).toEqual([]);
    expect(result.against).toEqual({});
    expect(result.seeAll).toEqual(deckOrder(deckData("decisionApproaches")));
  });
});

describe("big decisions", () => {
  const big = (answers: GroupAnswers) => {
    const card = pickFor("decisionApproaches", "big", answers);
    return [card?.id, card?.alternative];
  };

  it("are Modified consensus and then Consensus for a local worker co-op of 2 to 5", () => {
    expect(
      big({ size: "twoToFive", mainKind: "workersCoop", scale: ["local"] }),
    ).toEqual(["modified-consensus", "consensus-decision-making"]);
  });

  it("are never full consensus from 51 people, whatever else is ticked", () => {
    for (const size of SIZE_BANDS.slice(4)) {
      for (const mainKind of KINDS) {
        for (const scale of ["local", "regional", "global"] as const) {
          expect(
            idsIn("decisionApproaches", {
              size,
              mainKind,
              otherKinds: [...KINDS],
              scale: [scale],
              stage: "earlyStage",
            }),
          ).not.toContain("consensus-decision-making");
        }
      }
    }
  });

  it("use tokens in a DAO and in no other kind", () => {
    for (const mainKind of KINDS) {
      for (const size of SIZE_BANDS.slice(2)) {
        const ids = idsIn("decisionApproaches", {
          size,
          mainKind,
          otherKinds: ["dao"],
        });
        expect(ids.includes("token-votes-for-big-decisions")).toBe(
          mainKind === "dao",
        );
      }
    }
  });
});

describe("an elected board", () => {
  const roles = (answers: GroupAnswers) =>
    pickFor("decisionApproaches", "roles", answers)?.id;

  it.each<Kind>(["nonprofit", "workersCoop", "creditUnion", "tenantUnion"])(
    "leads for %s from 16 people, also when it is just starting",
    (mainKind) => {
      for (const stage of ["earlyStage", "established"] as const) {
        for (const size of SIZE_BANDS.slice(3)) {
          expect(roles({ size, mainKind, stage })).toBe(
            "elected-board-of-directors",
          );
        }
        for (const size of SIZE_BANDS.slice(0, 3)) {
          expect(roles({ size, mainKind, stage })).not.toBe(
            "elected-board-of-directors",
          );
        }
      }
    },
  );

  it("leads for no other kind", () => {
    for (const mainKind of ["mutualAid", "collective", "forProfit"] as const) {
      expect(roles({ size: "overFiveHundred", mainKind })).not.toBe(
        "elected-board-of-directors",
      );
    }
  });
});

describe("the other kinds a group ticked", () => {
  const reason = (answers: GroupAnswers, job: string) =>
    pickFor("decisionApproaches", job, answers)?.reason;

  it("never replace the main kind in the reason", () => {
    expect(
      reason(
        {
          size: "sixteenToFifty",
          mainKind: "workersCoop",
          otherKinds: ["forProfit"],
        },
        "roles",
      ),
    ).toEqual({ kind: "fit", matched: ["kind", "size"] });
  });

  it("leave Other unnamed", () => {
    for (const job of ["big", "roles"]) {
      expect(
        reason({ size: "sixteenToFifty", mainKind: "other" }, job),
      ).toEqual({ kind: "fit", matched: ["size"] });
    }
  });
});

describe("reasons against an agreement", () => {
  const mutualAid: GroupAnswers = {
    size: "sixteenToFifty",
    mainKind: "mutualAid",
    scale: ["local"],
  };
  const against = (deck: DeckId, answers: GroupAnswers) =>
    recommend(deck, answers).against;

  it("say that Hierarchical decision-making is for a business", () => {
    expect(
      against("decisionApproaches", mutualAid)["hierarchical-decision-making"],
    ).toBe("kind");
  });

  it("leave out a low score the group's own kind and size do not explain", () => {
    expect(against("membership", mutualAid)).not.toHaveProperty(
      "one-person-one-account",
    );
  });

  it("tell people they live far apart only when they may", () => {
    const meetings = (scale: GroupAnswers["scale"]) =>
      against("communication", {
        size: "twoToFive",
        mainKind: "dao",
        scale,
      })["in-person-meetings"];
    expect(meetings(["local"])).toBeUndefined();
    expect(meetings(["global"])).toBe("kind");
  });

  it("do not say the owners decide in a business that is also a co-op", () => {
    const board = (otherKinds: Kind[]) =>
      against("decisionApproaches", {
        size: "sixteenToFifty",
        mainKind: "forProfit",
        otherKinds,
      })["elected-board-of-directors"];
    expect(board([])).toBe("kind");
    expect(board(["workersCoop"])).toBeUndefined();
    expect(board(["creditUnion"])).toBeUndefined();
  });

  it("are not given to one person alone", () => {
    expect(
      against("decisionApproaches", { ...mutualAid, size: "oneMember" }),
    ).toEqual({});
  });
});
