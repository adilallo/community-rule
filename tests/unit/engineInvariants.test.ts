import { describe, expect, it } from "vitest";
import weightsFile from "../../data/create/customRule/_weights.json";
import { deckData } from "../../lib/create/deckData";
import { recommendDeck } from "../../lib/create/deckRecommend";
import {
  DECK_IDS,
  KINDS,
  SCALES,
  SIZE_BANDS,
  TRAIT_KEYS,
  type DeckId,
  type DeckRecommendation,
  type GroupAnswers,
  type Kind,
  type RecommendedCard,
  type Scale,
  type SecondPickAnswer,
  type Stage,
  type SuggestingAnswer,
  type TraitKey,
  type WeightsFile,
} from "../../lib/create/deckTypes";
import {
  formatAlternativeReasonLine,
  formatReasonAgainstLine,
} from "../../lib/create/formatRecommendationWhyLine";
import messages from "../../messages/en/index";

const weights = weightsFile as WeightsFile;
const copy = messages.create.customRule.recommendations;

type Setup = Required<GroupAnswers> & { mainKind: Kind };

const WHERE: Scale[][] = [["local"], ["regional"], ["national", "global"]];
const WHEN: Stage[] = ["earlyStage", "growthStage", "established"];
const ticked = (keys: readonly TraitKey[]): Setup["traits"] =>
  Object.fromEntries(keys.map((key) => [key, true]));
const TICKED = [[], ...TRAIT_KEYS.map((key) => [key]), TRAIT_KEYS].map(ticked);

/** The kind a group may also be that lends the most agreements a point. */
const ALSO: Kind[][] = [[], ["workersCoop"], ["forProfit", "openSource"]];

const SETUPS: Setup[] = SIZE_BANDS.flatMap((size) =>
  KINDS.flatMap((mainKind) =>
    WHERE.flatMap((scale) =>
      WHEN.flatMap((stage) =>
        TICKED.flatMap((traits) =>
          ALSO.map((otherKinds) => ({
            size,
            mainKind,
            otherKinds,
            scale,
            stage,
            traits,
          })),
        ),
      ),
    ),
  ),
);

interface Result extends DeckRecommendation {
  answers: Setup;
}

const RESULTS: Result[] = SETUPS.flatMap((answers) =>
  DECK_IDS.map((deck) => ({
    ...recommendDeck(deckData(deck), answers),
    answers,
  })),
);

/** What is wrong, each thing once, so a failure stays readable. */
function problems(
  find: (_result: Result) => (string | false | undefined)[],
): string[] {
  const found = RESULTS.flatMap((result) =>
    find(result).flatMap((problem) =>
      problem
        ? [`${result.answers.mainKind} ${result.answers.size}: ${problem}`]
        : [],
    ),
  );
  return [...new Set(found)].slice(0, 20);
}

const gave = (
  answers: Setup,
  answer: SecondPickAnswer | SuggestingAnswer,
): boolean => {
  if (answer === "localOnly") return answers.scale.join() === "local";
  if (answer === "nationalOrGlobal") {
    return answers.scale.some((s) => s === "national" || s === "global");
  }
  if (WHEN.some((stage) => stage === answer)) return answers.stage === answer;
  return answers.traits[answer as TraitKey] === true;
};

const isOwnPick = (card: RecommendedCard) => card.tier !== "answers";

describe("recommendation engine invariants", () => {
  it("leaves no question without an agreement unless it is skipped", () => {
    expect(
      problems(({ deck, answers, recommended }) => {
        const answered = new Set(
          recommended.filter(isOwnPick).map(({ job }) => job),
        );
        return deckData(deck).engine.jobs.map(({ id, displayTier }) => {
          const isSkipped = weights.skips.some(
            ({ jobs, kinds, sizes }) =>
              jobs.includes(id) &&
              (kinds?.includes(answers.mainKind) ?? true) &&
              (sizes?.some((size) => size === answers.size) ?? true),
          );
          const needsRecords =
            id === "people" &&
            !answers.traits.records &&
            ["forProfit", "openSource", "dao", "other"].includes(
              answers.mainKind,
            );
          const isAsked = displayTier !== "none" && !isSkipped && !needsRecords;
          return answered.has(id) !== isAsked && id;
        });
      }),
    ).toEqual([]);
  });

  it("names each agreement once in a deck", () => {
    expect(
      problems(({ recommended }) => {
        const ids = recommended.flatMap(({ id, alternative }) =>
          alternative ? [id, alternative] : [id],
        );
        return ids.filter((id, index) => ids.indexOf(id) !== index);
      }),
    ).toEqual([]);
  });

  it("shows seven at most, two of them added by answers", () => {
    expect(
      problems(({ recommended, shown, waiting }) => [
        shown.length !== Math.min(7, recommended.length) &&
          shown.filter(isOwnPick).length !==
            recommended.filter(isOwnPick).length &&
          `${shown.length} shown`,
        shown.length > 7 && "more than seven",
        shown.filter((card) => !isOwnPick(card)).length > 2 &&
          "more than two added",
        shown.length + waiting.length !== recommended.length && "one is lost",
      ]),
    ).toEqual([]);
  });

  it("shows everyday and big decisions in the first seven", () => {
    expect(
      problems(({ deck, answers, shown }) => {
        if (deck !== "decisionApproaches" || answers.size === "oneMember") {
          return [];
        }
        return ["everyday", "big"].filter(
          (job) => !shown.some((card) => card.job === job),
        );
      }),
    ).toEqual([]);
  });

  it("gives the thirteen agreements every Rule has no Recommended tag", () => {
    const everyRuleHas = DECK_IDS.flatMap((deck) =>
      Object.entries(deckData(deck).engine.cards).flatMap(([id, card]) =>
        card.everyRuleHas ? [id] : [],
      ),
    );
    expect(everyRuleHas).toHaveLength(13);
    const tagged = (tag: RecommendedCard["tag"]) =>
      new Set(
        RESULTS.flatMap(({ recommended }) =>
          recommended.filter((card) => card.tag === tag).map(({ id }) => id),
        ),
      );
    expect([...tagged("everyRuleHas")].sort()).toEqual(everyRuleHas.sort());
    const recommended = tagged("recommended");
    expect(everyRuleHas.filter((id) => recommended.has(id))).toEqual([]);
  });

  it("names a kind and a size only when their weights speak for it", () => {
    expect(
      problems(({ answers, recommended }) =>
        recommended.filter(isOwnPick).map(({ id, job, reason }) => {
          const row = weights.scores[job]?.find((entry) => entry.id === id);
          if (!row || reason.kind !== "fit") return false;
          const size =
            row.sizeForKind?.[answers.mainKind]?.[
              answers.size as (typeof SIZE_BANDS)[number]
            ] ?? row.size[weights.sizes.findIndex((s) => s === answers.size)];
          const kind = row.kind[weights.kinds.indexOf(answers.mainKind)];
          const isRight =
            reason.matched.includes("size") === (size ?? 0) >= 1 &&
            reason.matched.includes("kind") ===
              (answers.mainKind !== "other" && (kind ?? 0) >= 1);
          return !isRight && `${job} ${id}`;
        }),
      ),
    ).toEqual([]);
  });

  it("names only answers the community gave", () => {
    expect(
      problems(({ answers, recommended }) =>
        recommended.flatMap(
          ({ id, reason, alternative, alternativeAnswer }) => [
            reason.kind !== "fit" && !gave(answers, reason.answer) && id,
            reason.kind === "fit" &&
              reason.otherKind !== undefined &&
              !answers.otherKinds.includes(reason.otherKind) &&
              id,
            alternativeAnswer &&
              (!gave(answers, alternativeAnswer) ||
                !formatAlternativeReasonLine(alternativeAnswer, copy)) &&
              alternative,
          ],
        ),
      ),
    ).toEqual([]);
  });

  it("gives no agreement both a pick and a reason against it", () => {
    expect(
      problems(({ recommended, against }) =>
        recommended.flatMap(({ id, alternative }) => [
          id in against && id,
          alternative && alternative in against && alternative,
        ]),
      ),
    ).toEqual([]);
  });

  it("has a sentence for every reason against an agreement", () => {
    expect(
      problems(({ against }) =>
        Object.entries(against).map(
          ([id, side]) =>
            !formatReasonAgainstLine(id, side, copy) && `${id} ${side}`,
        ),
      ),
    ).toEqual([]);
    for (const [id, { says }] of Object.entries(weights.reasonsAgainst)) {
      const sentences: Partial<Record<string, string>> | undefined = (
        copy.whyNot.reasons as Record<string, Record<string, string>>
      )[id];
      expect(Object.keys(sentences ?? {}).sort(), id).toEqual([...says].sort());
    }
  });

  it("weighs only agreements of that question's deck", () => {
    const decks = new Map<string, DeckId[]>();
    for (const deck of DECK_IDS) {
      for (const { id } of deckData(deck).engine.jobs) {
        decks.set(id, [...(decks.get(id) ?? []), deck]);
      }
    }
    const isIn = (job: string, id: string) =>
      decks.get(job)?.some((deck) => id in deckData(deck).engine.cards);
    for (const [job, rows] of Object.entries(weights.scores)) {
      for (const { id, size, kind } of rows) {
        expect(isIn(job, id), `${job} ${id}`).toBe(true);
        expect(size).toHaveLength(SIZE_BANDS.length);
        expect(kind).toHaveLength(KINDS.length);
      }
    }
    for (const { job, id } of [...weights.leads, ...weights.added]) {
      expect(isIn(job, id), `${job} ${id}`).toBe(true);
    }
    expect(weights.sizes).toEqual([...SIZE_BANDS]);
    expect([...weights.kinds].sort()).toEqual([...KINDS].sort());
  });

  it("lets every setup question change an agreement", () => {
    const base: GroupAnswers = {
      size: "sixteenToFifty",
      mainKind: "workersCoop",
      scale: ["local"],
      stage: "established",
      traits: {},
    };
    const signature = (answers: GroupAnswers) =>
      DECK_IDS.flatMap((deck) =>
        recommendDeck(deckData(deck), answers).recommended.map(
          ({ job, id, alternative }) => `${job}:${id}:${alternative}`,
        ),
      ).join();
    const before = signature(base);
    const changes = (next: GroupAnswers[]) =>
      next.some((answers) => signature(answers) !== before);

    expect(changes(SIZE_BANDS.map((size) => ({ ...base, size })))).toBe(true);
    expect(changes(KINDS.map((mainKind) => ({ ...base, mainKind })))).toBe(
      true,
    );
    expect(changes(SCALES.map((s) => ({ ...base, scale: [s] })))).toBe(true);
    expect(changes(WHEN.map((stage) => ({ ...base, stage })))).toBe(true);
    for (const key of TRAIT_KEYS) {
      // A worker co-op keeps records about people either way.
      const group: GroupAnswers =
        key === "records" ? { ...base, mainKind: "other" } : base;
      expect(
        signature({ ...group, traits: { [key]: true } }) !== signature(group),
        key,
      ).toBe(true);
    }
  });

  it("keeps the setup help line next to the why lines", () => {
    expect(copy.setupHelp).toBe(
      "Choose any that are true. Each one can add or change a suggested agreement. We keep your answers with your draft and never publish them.",
    );
  });
});
