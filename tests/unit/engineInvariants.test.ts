import { describe, expect, it } from "vitest";
import jobsFile from "../../data/create/customRule/_jobs.json";
import {
  deckData,
  isJobSkipped,
  missingJobs,
  recommendDeck,
} from "../../lib/create/deckRecommend";
import {
  CATALOG_KINDS,
  COLUMN_KINDS,
  DECK_IDS,
  KINDS,
  SCALES,
  SIZE_BANDS,
  STAGES,
  TRAIT_KEYS,
  type AlternativeAnswerKey,
  type CatalogKind,
  type GroupAnswers,
  type JobsFile,
  type Kind,
  type SizeBand,
  type TraitKey,
} from "../../lib/create/deckTypes";
import { formatAlternativeReasonLine } from "../../lib/create/formatRecommendationWhyLine";
import messages from "../../messages/en/index";

const jobs = jobsFile as JobsFile;
const copy = messages.create.customRule.recommendations;

function* everySetup(): Generator<GroupAnswers> {
  const traitCount = 1 << TRAIT_KEYS.length;
  for (const size of SIZE_BANDS) {
    for (const mainKind of KINDS) {
      for (const scale of SCALES) {
        for (const stage of STAGES) {
          for (let mask = 0; mask < traitCount; mask++) {
            const traits: Partial<Record<TraitKey, boolean>> = {};
            TRAIT_KEYS.forEach((key, i) => {
              traits[key] = Boolean(mask & (1 << i));
            });
            yield { size, mainKind, scale: [scale], stage, traits };
          }
        }
      }
    }
  }
}

function smallestSize(
  cardId: string,
  deck: (typeof DECK_IDS)[number],
): SizeBand | null {
  const facets = deckData(deck).facets[cardId];
  if (!facets) return null;
  return SIZE_BANDS.find((band) => facets.size[band]) ?? null;
}

function kindColumn(kind: Kind): string[] {
  const listed = jobs.kindColumns?.[kind];
  if (listed) return [...listed].sort();
  if (kind === "other") return [];
  const marked: string[] = [];
  for (const deck of DECK_IDS) {
    const data = deckData(deck);
    for (const id of Object.keys(data.engine.cards)) {
      const f = data.facets[id];
      if (f && kind in f.orgType && f.orgType[kind as keyof typeof f.orgType]) {
        marked.push(id);
      }
    }
  }
  return marked.sort();
}

function withoutAlternativeAnswer(
  answers: GroupAnswers,
  key: AlternativeAnswerKey,
): GroupAnswers {
  if (key === "risky") {
    return { ...answers, traits: { ...answers.traits, risky: false } };
  }
  if (key === "nationalOrGlobal") {
    return {
      ...answers,
      scale: (answers.scale ?? []).filter(
        (s) => s !== "national" && s !== "global",
      ),
    };
  }
  if (key === "localOnly") {
    return { ...answers, scale: ["regional"] };
  }
  return { ...answers, stage: null };
}

describe("recommendation engine invariants", () => {
  it("1. no job lacks a card unless deliberateSkips names it", () => {
    const gaps: string[] = [];
    for (const answers of everySetup()) {
      for (const deck of DECK_IDS) {
        const data = deckData(deck);
        const result = recommendDeck(data, answers);
        if (result.fallback) continue;
        for (const job of missingJobs(data, answers, result.recommended)) {
          gaps.push(`${answers.mainKind} ${answers.size} ${job}`);
        }
      }
    }
    expect(gaps.slice(0, 20)).toEqual([]);
    expect(gaps).toHaveLength(0);
  });

  it("2. no card is recommended below its smallest size", () => {
    const bad: string[] = [];
    for (const answers of everySetup()) {
      const band = answers.size as SizeBand;
      const bandIndex = SIZE_BANDS.indexOf(band);
      for (const deck of DECK_IDS) {
        const result = recommendDeck(deckData(deck), answers);
        for (const card of result.recommended) {
          if (card.tier === "answers") continue;
          const min = smallestSize(card.id, deck);
          if (min && SIZE_BANDS.indexOf(min) > bandIndex) {
            bad.push(`${card.id} at ${band}`);
          }
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(bad).toHaveLength(0);
  });

  it("3. every Every Rule has card reaches every kind or names its replacement", () => {
    const missing: string[] = [];
    for (const deck of DECK_IDS) {
      const data = deckData(deck);
      for (const [id, entry] of Object.entries(data.engine.cards)) {
        if (!entry.everyRuleHas) continue;
        for (const kind of KINDS) {
          const replacement = jobs.everyRuleHasReplaces?.[id]?.[kind];
          if (replacement) {
            expect(data.engine.cards[replacement], replacement).toBeTruthy();
            continue;
          }
          const f = data.facets[id];
          const column = jobs.kindColumns?.[kind];
          const reaches =
            kind === "other" ||
            (column
              ? column.includes(id)
              : Boolean(f.orgType[kind as CatalogKind]));
          if (!reaches) missing.push(`${id} ${kind}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("4. no two kind columns are equal", () => {
    const columns = [...COLUMN_KINDS, ...CATALOG_KINDS].map((kind) => ({
      kind,
      cards: kindColumn(kind).join(","),
    }));
    const seen = new Map<string, Kind>();
    for (const row of columns) {
      const prev = seen.get(row.cards);
      expect(prev, `${row.kind} equals ${prev}`).toBeUndefined();
      seen.set(row.cards, row.kind);
    }
    expect(jobs.kindColumns?.other).toBeUndefined();
  });

  it("5. each setup answer changes a pick or an alternative in at least one setup", () => {
    const none: Partial<Record<TraitKey, boolean>> = {
      network: false,
      nonvoters: false,
      employer: false,
      sponsor: false,
      records: false,
      risky: false,
    };
    const signature = (answers: GroupAnswers) =>
      DECK_IDS.flatMap((deck) =>
        recommendDeck(deckData(deck), answers).recommended.map(
          (card) => `${deck}:${card.job}:${card.id}:${card.alternative ?? ""}`,
        ),
      ).join("|");
    const probes: GroupAnswers[] = [
      {
        size: "sixToTwelve",
        mainKind: "mutualAid",
        scale: ["local"],
        stage: "established",
        traits: none,
      },
      {
        size: "sixToTwelve",
        mainKind: "openSource",
        scale: ["global"],
        stage: "growthStage",
        traits: none,
      },
      {
        size: "thirteenToOneHundred",
        mainKind: "forProfit",
        scale: ["national"],
        stage: "earlyStage",
        traits: none,
      },
      {
        size: "twoToFive",
        mainKind: "other",
        scale: ["local"],
        stage: "earlyStage",
        traits: none,
      },
      {
        size: "thirteenToOneHundred",
        mainKind: "workersCoop",
        scale: ["local"],
        stage: "established",
        traits: none,
      },
    ];
    const found: Record<string, boolean> = {};
    const mark = (key: string, a: GroupAnswers, b: GroupAnswers) => {
      if (signature(a) !== signature(b)) found[key] = true;
    };
    for (const base of probes) {
      for (const size of SIZE_BANDS) mark("size", base, { ...base, size });
      for (const mainKind of KINDS) mark("kind", base, { ...base, mainKind });
      for (const scale of SCALES)
        mark("scale", base, { ...base, scale: [scale] });
      for (const stage of STAGES) mark("stage", base, { ...base, stage });
      for (const key of TRAIT_KEYS) {
        mark(key, base, { ...base, traits: { ...base.traits, [key]: true } });
      }
    }
    expect(found).toMatchObject({
      size: true,
      kind: true,
      scale: true,
      stage: true,
      network: true,
      nonvoters: true,
      employer: true,
      sponsor: true,
      records: true,
      risky: true,
    });
  });

  it("6. everyday and big decisions show in the first seven", () => {
    const missing: string[] = [];
    for (const answers of everySetup()) {
      if (answers.size === "oneMember") continue;
      const result = recommendDeck(deckData("decisionApproaches"), answers);
      if (result.fallback) continue;
      const shownJobs = new Set(result.shown.map((card) => card.job));
      if (!shownJobs.has("everyday") || !shownJobs.has("big")) {
        missing.push(`${answers.mainKind} ${answers.size} ${answers.stage}`);
      }
    }
    expect(missing.slice(0, 10)).toEqual([]);
    expect(missing).toHaveLength(0);
  });

  it("7. no more than two cards added by answers count toward the seven", () => {
    for (const answers of everySetup()) {
      for (const deck of DECK_IDS) {
        const shown = recommendDeck(deckData(deck), answers).shown.filter(
          (card) => card.tier === "answers",
        );
        expect(shown.length).toBeLessThanOrEqual(2);
      }
    }
  });

  it("8. every reason line names an answer the community gave", () => {
    const bad: string[] = [];
    for (const answers of everySetup()) {
      for (const deck of DECK_IDS) {
        for (const card of recommendDeck(deckData(deck), answers).recommended) {
          if (card.reason.kind === "added" || card.reason.kind === "opened") {
            if (answers.traits?.[card.reason.answer] !== true) {
              bad.push(`${card.id} ${card.reason.answer}`);
            }
          }
          if (card.reason.kind === "fit" && card.reason.answer) {
            if (answers.traits?.[card.reason.answer] !== true) {
              bad.push(`${card.id} fit ${card.reason.answer}`);
            }
          }
          if (!card.alternativeAnswer) continue;
          const line = formatAlternativeReasonLine(
            card.alternativeAnswer,
            copy,
          );
          expect(line.length).toBeGreaterThan(0);
          if (
            card.alternativeAnswer === "risky" &&
            answers.traits?.risky !== true
          ) {
            bad.push(`${card.id} risky`);
          }
          if (
            card.alternativeAnswer === "nationalOrGlobal" &&
            !answers.scale?.some((s) => s === "national" || s === "global")
          ) {
            bad.push(`${card.id} nationalOrGlobal`);
          }
          if (
            card.alternativeAnswer === "localOnly" &&
            !(
              answers.scale?.length && answers.scale.every((s) => s === "local")
            )
          ) {
            bad.push(`${card.id} localOnly`);
          }
          if (
            (card.alternativeAnswer === "earlyStage" ||
              card.alternativeAnswer === "growthStage" ||
              card.alternativeAnswer === "established") &&
            answers.stage !== card.alternativeAnswer
          ) {
            bad.push(`${card.id} ${card.alternativeAnswer}`);
          }
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(bad).toHaveLength(0);
  });

  it("9. no alternative fails scale or stage when its pick passes both", () => {
    const bad: string[] = [];
    for (const answers of everySetup()) {
      for (const deck of DECK_IDS) {
        const data = deckData(deck);
        const result = recommendDeck(data, answers);
        for (const card of result.recommended) {
          if (!card.alternative || card.tier === "answers") continue;
          const pick = data.facets[card.id];
          const alt = data.facets[card.alternative];
          const scale = answers.scale ?? [];
          const pickFits =
            scale.length > 0 &&
            scale.every((s) => pick.scale[s]) &&
            answers.stage != null &&
            pick.maturity[answers.stage];
          if (!pickFits) continue;
          const altFits =
            scale.every((s) => alt.scale[s]) &&
            answers.stage != null &&
            alt.maturity[answers.stage];
          if (!altFits) bad.push(`${card.id} -> ${card.alternative}`);
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(bad).toHaveLength(0);
  });

  it("10. removing the answer a reason line names changes the alternative", () => {
    const bad: string[] = [];
    for (const answers of everySetup()) {
      for (const deck of DECK_IDS) {
        const result = recommendDeck(deckData(deck), answers);
        for (const card of result.recommended) {
          if (!card.alternativeAnswer) continue;
          const stripped = recommendDeck(
            deckData(deck),
            withoutAlternativeAnswer(answers, card.alternativeAnswer),
          );
          const next = stripped.recommended.find(
            (row) => row.job === card.job && row.tier !== "answers",
          );
          if (next?.alternative === card.alternative) {
            bad.push(`${deck} ${card.job} ${card.id} ${card.alternative}`);
          }
        }
      }
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(bad).toHaveLength(0);
  });

  it("keeps the setup help line next to the why lines", () => {
    expect(copy.setupHelp).toBe(
      "Choose any that are true. Each one can add or change a suggested agreement. We keep your answers with your draft and never publish them.",
    );
  });
});

describe("version 4 acceptance", () => {
  it("shows Consent with no alternative for a global worker co-op of 2 to 5", () => {
    const result = recommendDeck(deckData("decisionApproaches"), {
      size: "twoToFive",
      mainKind: "workersCoop",
      scale: ["global"],
      stage: "earlyStage",
    });
    const big = result.recommended.find((card) => card.job === "big");
    expect(big?.id).toBe("consent-sociocracy");
    expect(big?.alternative).toBeUndefined();
  });

  it("treats Annual budget as covering spending above 100", () => {
    const answers: GroupAnswers = {
      size: "oneHundredToOneHundredK",
      mainKind: "mutualAid",
      scale: ["local"],
      stage: "established",
    };
    const data = deckData("decisionApproaches");
    const result = recommendDeck(data, answers);
    expect(result.recommended.some((card) => card.id === "annual-budget")).toBe(
      true,
    );
    expect(missingJobs(data, answers, result.recommended)).not.toContain(
      "spending",
    );
    expect(isJobSkipped(data, answers, "spending")).toBe(false);
  });
});
