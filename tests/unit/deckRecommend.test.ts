import { describe, expect, it } from "vitest";
import { deckData, deckOrder } from "../../lib/create/deckData";
import { recommendDeck } from "../../lib/create/deckRecommend";
import {
  KINDS,
  SCALES,
  SIZE_BANDS,
  type DeckId,
  type GroupAnswers,
  type Kind,
} from "../../lib/create/deckTypes";
import {
  formatReasonAgainstLine,
  formatRecommendationWhyLine,
} from "../../lib/create/formatRecommendationWhyLine";
import { groupAnswersFromCreateFlowState } from "../../lib/create/groupAnswers";
import messages from "../../messages/en/index";

const copy = messages.create.customRule.recommendations;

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

/** A group as its draft describes it, main kind first. */
const groupOf = (
  size: GroupAnswers["size"],
  kinds: Kind[],
  rest: GroupAnswers = {},
): GroupAnswers => ({
  ...groupAnswersFromCreateFlowState({
    selectedCommunitySizeIds: size ? [size] : [],
    selectedOrganizationTypeIds: kinds,
    selectedScaleIds: rest.scale ?? ["local"],
    selectedMaturityIds: [rest.stage ?? "established"],
  }),
  traits: rest.traits,
});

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

  it("never end up with Lazy consensus from 51 people", () => {
    for (const size of SIZE_BANDS.slice(4)) {
      for (const mainKind of KINDS) {
        for (const otherKinds of [[], [...KINDS]]) {
          const answers = { size, mainKind, otherKinds };
          const card = pickFor("decisionApproaches", "big", answers);
          expect([card?.id, card?.alternative]).not.toContain("lazy-consensus");
          expect(
            idsIn("decisionApproaches", answers).includes("lazy-consensus"),
          ).toBe(mainKind === "openSource");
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

  const OTHERS = KINDS.filter(
    (kind) =>
      !["nonprofit", "workersCoop", "creditUnion", "tenantUnion"].includes(
        kind,
      ),
  );

  it("leads for no other kind alone, or with one that has no board", () => {
    for (const mainKind of OTHERS) {
      for (const otherKinds of [
        [],
        ["tenantUnion"],
        ["collective"],
      ] as Kind[][]) {
        expect(
          roles({ size: "overFiveHundred", mainKind, otherKinds }),
        ).not.toBe("elected-board-of-directors");
      }
    }
  });

  it.each<Kind>(["nonprofit", "workersCoop", "creditUnion"])(
    "leads from 16 people for a group that is also %s",
    (also) => {
      for (const mainKind of OTHERS) {
        for (const size of SIZE_BANDS) {
          for (const stage of ["earlyStage", "established"] as const) {
            expect(
              roles(groupOf(size, [mainKind, also], { stage })) ===
                "elected-board-of-directors",
              `${mainKind} ${size}`,
            ).toBe(SIZE_BANDS.indexOf(size) >= 3);
          }
        }
      }
    },
  );

  it("names the other kind it leads for, always the same one first", () => {
    const line = (otherKinds: Kind[]) => {
      const answers: GroupAnswers = {
        size: "sixteenToFifty",
        mainKind: "mutualAid",
        otherKinds,
      };
      const card = pickFor("decisionApproaches", "roles", answers)!;
      return [
        card.reason,
        formatRecommendationWhyLine(card.reason, answers, copy),
      ];
    };
    const named = (otherKind: Kind) => ({
      kind: "fit",
      matched: ["size"],
      otherKind,
    });
    expect(line(["nonprofit"])).toEqual([
      named("nonprofit"),
      "Recommended. Fits a nonprofit of 16 to 50 people.",
    ]);
    expect(line(["nonprofit", "creditUnion"])[0]).toEqual(named("creditUnion"));
    expect(line(["nonprofit", "creditUnion", "workersCoop"])[0]).toEqual(
      named("workersCoop"),
    );
  });
});

describe("a business that is also a co-op", () => {
  const picks = (answers: GroupAnswers) =>
    (
      [
        "decisionApproaches",
        "membership",
        "conflictManagement",
        "communication",
      ] as const
    ).map((deck) => recommend(deck, answers));

  it.each<Kind>(["workersCoop", "creditUnion"])(
    "gets the agreements of %s, with For-profit as another kind",
    (coop) => {
      for (const size of SIZE_BANDS) {
        expect(picks(groupOf(size, ["forProfit", coop]))).toEqual(
          picks({
            size,
            mainKind: coop,
            otherKinds: ["forProfit"],
            scale: ["local"],
            stage: "established",
          }),
        );
      }
    },
  );

  it("counts as a worker co-op when it ticks both, in either order", () => {
    for (const kinds of [
      ["forProfit", "workersCoop", "creditUnion", "dao"],
      ["forProfit", "creditUnion", "dao", "workersCoop"],
    ] as Kind[][]) {
      expect(groupOf("twoToFive", kinds)).toMatchObject({
        mainKind: "workersCoop",
        otherKinds: expect.arrayContaining(["creditUnion", "dao", "forProfit"]),
      });
    }
  });

  it("stays a business with any other kind, and no other kind changes", () => {
    for (const also of ["openSource", "tenantUnion", "collective"] as const) {
      expect(groupOf("twoToFive", ["forProfit", also])).toMatchObject({
        mainKind: "forProfit",
        otherKinds: [also],
      });
    }
    expect(groupOf("twoToFive", ["dao", "workersCoop"]).mainKind).toBe("dao");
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
    const side = against("decisionApproaches", mutualAid)[
      "hierarchical-decision-making"
    ];
    expect(
      formatReasonAgainstLine("hierarchical-decision-making", side, copy),
    ).toEqual({
      against: "Not recommended for your group.",
      reason: "It is written for a business run by its owners.",
    });
  });

  it("leave out a low score the group's own kind and size do not explain", () => {
    expect(against("membership", mutualAid)).not.toHaveProperty(
      "one-person-one-account",
    );
  });

  it("tell people they live far apart only when they may", () => {
    const isToldSo = (scale: GroupAnswers["scale"]) =>
      SIZE_BANDS.some((size) =>
        Object.entries(
          against("communication", { size, mainKind: "dao", scale }),
        ).some(([id, side]) =>
          formatReasonAgainstLine(id, side, copy)?.reason.includes("far apart"),
        ),
      );
    for (const scale of SCALES) {
      expect(isToldSo([scale]), scale).toBe(
        scale === "national" || scale === "global",
      );
    }
  });

  it("do not say the owners decide in a business that is also a co-op", () => {
    const isToldSo = (kinds: Kind[]) =>
      SIZE_BANDS.some((size) =>
        (
          ["decisionApproaches", "membership", "conflictManagement"] as const
        ).some((deck) =>
          Object.entries(against(deck, groupOf(size, kinds))).some(
            ([id, side]) =>
              /[Tt]he owners (decide|have|choose)/.test(
                formatReasonAgainstLine(id, side, copy)?.reason ?? "",
              ),
          ),
        ),
      );
    expect(isToldSo(["forProfit"])).toBe(true);
    expect(isToldSo(["forProfit", "workersCoop"])).toBe(false);
    expect(isToldSo(["forProfit", "creditUnion"])).toBe(false);
  });

  it("are not given to one person alone", () => {
    expect(
      against("decisionApproaches", { ...mutualAid, size: "oneMember" }),
    ).toEqual({});
  });
});
