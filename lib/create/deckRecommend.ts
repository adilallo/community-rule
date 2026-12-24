/**
 * Reference engine for RECOMMENDED and the seven, as agreed on 24 and 27 October
 * 2026 and version 4 on 9 and 10 December 2026.
 *
 * Pure functions with no I/O, written to be ported into
 * useFacetRecommendations.ts (deriveCompactCards) and methodRecommendations.ts.
 */
import communicationFacets from "../../data/create/customRule/communication.json";
import conflictFacets from "../../data/create/customRule/conflictManagement.json";
import decisionFacets from "../../data/create/customRule/decisionApproaches.json";
import jobsFile from "../../data/create/customRule/_jobs.json";
import membershipFacets from "../../data/create/customRule/membership.json";
import type {
  AlternativeAnswerKey,
  CardEngineEntry,
  CardFacets,
  CatalogKind,
  DeckEngine,
  DeckId,
  DeckRecommendation,
  DecidedBy,
  DeliberateSkip,
  FacetFile,
  GroupAnswers,
  JobsFile,
  Kind,
  MatchedFacet,
  RankTier,
  RecommendedCard,
  RecommendationReason,
  SizeBand,
  TraitKey,
} from "./deckTypes";
import { CATALOG_KINDS, SIZE_BANDS, SMALLEST_IN_BAND } from "./deckTypes";

export type EngineConfig = Pick<
  JobsFile,
  | "displayLimit"
  | "maxAddedInSeven"
  | "tierOrder"
  | "traitKeys"
  | "sizeAnswers"
  | "kindColumns"
  | "kindDefaults"
  | "kindDefaultWhen"
  | "sizeDefaults"
  | "covers"
  | "deliberateSkips"
  | "alternativeFor"
  | "everyRuleHasReplaces"
>;

export interface DeckData {
  deck: DeckId;
  facets: FacetFile;
  engine: DeckEngine;
  config: EngineConfig;
}

export interface RecommendOptions {
  /** How many recommended cards show before See all. A screen that shows five passes 5. */
  limit?: number;
}

interface Evaluated {
  id: string;
  entry: CardEngineEntry;
  eligible: boolean;
  matched: MatchedFacet[];
  fitsAnswer?: TraitKey;
  openedBy?: TraitKey;
  score: number;
  otherKindHits: number;
  sizeDefaultRank: number;
  kindDefaultRank: number;
  fitsScale: boolean;
  fitsStage: boolean;
  kindHasMark: boolean;
}

/** A typed or missing main kind stays unset so eligibility falls back to size. */
export function normalizeAnswers(
  answers: GroupAnswers,
): Required<GroupAnswers> {
  const mainKind = answers.mainKind ?? null;
  return {
    size: answers.size ?? null,
    mainKind,
    otherKinds: [...(answers.otherKinds ?? [])].filter((k) => k !== mainKind),
    scale: [...new Set(answers.scale ?? [])],
    stage: answers.stage ?? null,
    traits: answers.traits ?? {},
  };
}

function isCatalogKind(kind: Kind): kind is CatalogKind {
  return (CATALOG_KINDS as readonly string[]).includes(kind);
}

/** True when the kind names this card, via a kind column or an orgType mark. */
export function kindMarksCard(
  orgType: CardFacets["orgType"],
  kind: Kind | null,
  cardId: string,
  kindColumns: JobsFile["kindColumns"],
): boolean {
  if (!kind) return false;
  const column = kindColumns?.[kind];
  if (column) return column.includes(cardId);
  if (kind === "other") return false;
  if (isCatalogKind(kind)) return orgType[kind] === true;
  return false;
}

function kindFits(
  orgType: CardFacets["orgType"],
  kind: Kind | null,
  cardId: string,
  kindColumns: JobsFile["kindColumns"],
): boolean {
  if (!kind) return true;
  const column = kindColumns?.[kind];
  if (column) return column.includes(cardId);
  if (kind === "other") return true;
  if (isCatalogKind(kind)) return orgType[kind];
  return true;
}

function sizeBandOf(size: string | null, data: DeckData): SizeBand | null {
  if (!size) return null;
  const band = data.config.sizeAnswers[size];
  if (!band) throw new Error(`Unknown size answer ${size}`);
  return band;
}

function listRank(id: string, list: string[] | undefined): number {
  if (!list?.length) return 0;
  const i = list.indexOf(id);
  return i === -1 ? list.length : i;
}

function sizeDefaultList(
  jobId: string,
  band: SizeBand | null,
  config: EngineConfig,
): string[] | undefined {
  if (!band) return undefined;
  return config.sizeDefaults?.[band]?.[jobId];
}

function kindDefaultList(
  jobId: string,
  kind: Kind | null,
  band: SizeBand | null,
  config: EngineConfig,
): string[] | undefined {
  if (!kind) return undefined;
  const min = config.kindDefaultWhen?.[kind]?.minSize;
  if (min) {
    if (!band) return undefined;
    if (SIZE_BANDS.indexOf(band) < SIZE_BANDS.indexOf(min)) return undefined;
  }
  return config.kindDefaults?.[kind]?.[jobId];
}

/** A band counts by its smallest group, since the setup answer is only a range. */
function canRunAtSize(entry: CardEngineEntry, band: SizeBand | null): boolean {
  if (!band || !entry.smallestSize) return true;
  return SMALLEST_IN_BAND[band] >= entry.smallestSize;
}

function evaluate(
  id: string,
  data: DeckData,
  a: Required<GroupAnswers>,
  band: SizeBand | null,
  ticked: Set<TraitKey>,
  jobId: string,
): Evaluated {
  const f = data.facets[id];
  const entry = data.engine.cards[id];
  if (!f || !entry)
    throw new Error(`Card ${id} is missing from the facet or jobs file`);
  const traits = entry.traits ?? {};
  const canRun = canRunAtSize(entry, band);
  const fitsSize = canRun && (band ? f.size[band] : true);
  const marked = kindMarksCard(
    f.orgType,
    a.mainKind,
    id,
    data.config.kindColumns,
  );
  const fitsKind = kindFits(f.orgType, a.mainKind, id, data.config.kindColumns);
  const openedBy = (traits.opens ?? []).find((k) => ticked.has(k));
  const isBeside = (traits.beside ?? []).length > 0;
  const hasOpens = (traits.opens ?? []).length > 0;
  const fitsScale = a.scale.length > 0 && a.scale.every((s) => f.scale[s]);
  const fitsStage = a.stage !== null && f.maturity[a.stage];
  const fitsAnswer = (traits.fits ?? []).find((k) => ticked.has(k));
  const matched: MatchedFacet[] = [];
  if (band && fitsSize) matched.push("size");
  if (a.mainKind && marked) matched.push("kind");
  if (fitsScale) matched.push("scale");
  if (fitsStage) matched.push("stage");
  const kindOk = hasOpens
    ? marked || openedBy !== undefined
    : fitsKind || openedBy !== undefined;
  return {
    id,
    entry,
    eligible: !isBeside && fitsSize && kindOk,
    matched,
    fitsAnswer,
    openedBy,
    score: (fitsScale ? 1 : 0) + (fitsStage ? 1 : 0) + (fitsAnswer ? 1 : 0),
    otherKindHits: a.otherKinds.filter((k: Kind) =>
      kindMarksCard(f.orgType, k, id, data.config.kindColumns),
    ).length,
    sizeDefaultRank: listRank(id, sizeDefaultList(jobId, band, data.config)),
    kindDefaultRank: listRank(
      id,
      kindDefaultList(jobId, a.mainKind, band, data.config),
    ),
    fitsScale,
    fitsStage,
    kindHasMark: marked,
  };
}

/** Best first. Fit, then size default, then kind default, then other kinds, then row order. */
function compareCandidates(x: Evaluated, y: Evaluated): number {
  return (
    y.score - x.score ||
    x.sizeDefaultRank - y.sizeDefaultRank ||
    x.kindDefaultRank - y.kindDefaultRank ||
    y.otherKindHits - x.otherKindHits ||
    x.entry.priority - y.entry.priority
  );
}

function decidedBy(c: Evaluated[]): DecidedBy {
  if (c.length < 2) return "only";
  if (c[0].score !== c[1].score) return "score";
  if (c[0].sizeDefaultRank !== c[1].sizeDefaultRank) return "sizeDefault";
  if (c[0].kindDefaultRank !== c[1].kindDefaultRank) return "kindDefault";
  if (c[0].otherKindHits !== c[1].otherKindHits) return "otherKinds";
  return "rowOrder";
}

function answerApplies(
  answer: AlternativeAnswerKey,
  a: Required<GroupAnswers>,
): boolean {
  if (answer === "nationalOrGlobal") {
    return a.scale.includes("national") || a.scale.includes("global");
  }
  if (answer === "localOnly") {
    return a.scale.length > 0 && a.scale.every((s) => s === "local");
  }
  if (answer === "risky") return a.traits.risky === true;
  return a.stage === answer;
}

function passesAltFit(winner: Evaluated, candidate: Evaluated): boolean {
  if (winner.fitsScale && winner.fitsStage) {
    return candidate.fitsScale && candidate.fitsStage;
  }
  return true;
}

function pickAlternative(
  winner: Evaluated,
  candidates: Evaluated[],
  a: Required<GroupAnswers>,
  config: EngineConfig,
): { id?: string; answer?: AlternativeAnswerKey } {
  const rest = candidates.slice(1);
  if (rest.length === 0) return {};
  const natural = rest.find((c) => passesAltFit(winner, c));
  const rule = (config.alternativeFor ?? []).find(
    (row) => row.job === winner.entry.job && answerApplies(row.answer, a),
  );
  let chosen = natural;
  let answer: AlternativeAnswerKey | undefined;
  if (rule) {
    const byId = new Map(rest.map((c) => [c.id, c]));
    for (const id of rule.cards) {
      if (id === winner.id) continue;
      const card = byId.get(id);
      if (!card) continue;
      if (!passesAltFit(winner, card)) continue;
      chosen = card;
      break;
    }
    if (chosen && chosen.id !== natural?.id && rule.cards.includes(chosen.id)) {
      answer = rule.answer;
    }
  }
  if (!chosen) return {};
  return answer ? { id: chosen.id, answer } : { id: chosen.id };
}

function skipMatches(
  skip: DeliberateSkip,
  a: Required<GroupAnswers>,
  band: SizeBand | null,
  jobHasMarkedCard: boolean,
): boolean {
  if (skip.when.size && band !== skip.when.size) return false;
  if (skip.when.kinds) {
    if (!a.mainKind || !skip.when.kinds.includes(a.mainKind)) return false;
  }
  if (skip.when.opens) {
    if (a.traits[skip.when.opens] === true) return false;
    if (jobHasMarkedCard) return false;
  }
  return true;
}

export function isJobSkipped(
  data: DeckData,
  answers: GroupAnswers,
  jobId: string,
): boolean {
  const a = normalizeAnswers(answers);
  const band = sizeBandOf(a.size, data);
  const jobHasMarkedCard = Object.entries(data.engine.cards).some(
    ([id, entry]) => {
      if (entry.job !== jobId) return false;
      const f = data.facets[id];
      return f
        ? kindMarksCard(f.orgType, a.mainKind, id, data.config.kindColumns)
        : false;
    },
  );
  return (data.config.deliberateSkips ?? []).some(
    (skip) =>
      skip.jobs.includes(jobId) && skipMatches(skip, a, band, jobHasMarkedCard),
  );
}

export function jobsCoveredBy(data: DeckData, cardId: string): string[] {
  const entry = data.engine.cards[cardId];
  const listed = data.config.covers?.[cardId];
  if (listed?.length) return [...new Set(listed)];
  return entry ? [entry.job] : [];
}

export function coveredJobs(
  data: DeckData,
  recommended: readonly Pick<RecommendedCard, "id" | "job" | "tier">[],
): Set<string> {
  const covered = new Set<string>();
  for (const card of recommended) {
    if (card.tier === "answers") continue;
    for (const job of jobsCoveredBy(data, card.id)) covered.add(job);
    covered.add(card.job);
  }
  return covered;
}

export function missingJobs(
  data: DeckData,
  answers: GroupAnswers,
  recommended: readonly Pick<RecommendedCard, "id" | "job" | "tier">[],
): string[] {
  const covered = coveredJobs(data, recommended);
  return data.engine.jobs
    .filter((job) => job.displayTier !== "none")
    .filter(
      (job) => !covered.has(job.id) && !isJobSkipped(data, answers, job.id),
    )
    .map((job) => job.id);
}

export function recommendDeck(
  data: DeckData,
  answers: GroupAnswers,
  options: RecommendOptions = {},
): DeckRecommendation {
  const limit = options.limit ?? data.config.displayLimit;
  const a = normalizeAnswers(answers);
  const band = sizeBandOf(a.size, data);
  const ticked = new Set<TraitKey>(
    data.config.traitKeys.filter((k) => a.traits[k] === true),
  );
  const jobs = data.engine.jobs;
  const jobIndex = new Map(jobs.map((j, i) => [j.id, i]));
  const allInDeckOrder = deckOrder(data);

  const anyFacet =
    band !== null ||
    a.mainKind !== null ||
    a.scale.length > 0 ||
    a.stage !== null;
  const fallback = (): DeckRecommendation => ({
    deck: data.deck,
    fallback: true,
    recommended: [],
    shown: [],
    waiting: [],
    seeAll: allInDeckOrder,
  });
  if (!anyFacet) return fallback();

  const cardIds = Object.keys(data.engine.cards);
  const evaluated = new Map(
    cardIds.map((id) => {
      const jobId = data.engine.cards[id].job;
      return [id, evaluate(id, data, a, band, ticked, jobId)];
    }),
  );
  const tierRank = (t: RankTier) => data.config.tierOrder.indexOf(t);
  const recommended: (RecommendedCard & {
    sortKey: number[];
    showKey: number[];
  })[] = [];

  for (const job of jobs) {
    if (job.displayTier === "none") continue;
    if (isJobSkipped(data, a, job.id)) continue;
    const candidates = [...evaluated.values()]
      .filter((e) => e.entry.job === job.id && e.eligible)
      .sort(compareCandidates);
    const winner = candidates[0];
    if (!winner) continue;
    const reason: RecommendationReason =
      winner.openedBy && !winner.matched.includes("kind")
        ? { kind: "opened", matched: winner.matched, answer: winner.openedBy }
        : {
            kind: "fit",
            matched: winner.matched,
            ...(winner.fitsAnswer ? { answer: winner.fitsAnswer } : {}),
          };
    const alt = pickAlternative(winner, candidates, a, data.config);
    recommended.push({
      id: winner.id,
      job: job.id,
      showsWith: job.id,
      tier: job.displayTier as RankTier,
      tag: winner.entry.everyRuleHas ? "everyRuleHas" : "recommended",
      reason,
      ...(alt.id ? { alternative: alt.id } : {}),
      ...(alt.answer ? { alternativeAnswer: alt.answer } : {}),
      score: winner.score,
      decidedBy: decidedBy(candidates),
      sortKey: [tierRank(job.displayTier as RankTier), job.rank ?? 0, 0],
      showKey: [jobIndex.get(job.id)!, 0, 0],
    });
  }

  const added = data.engine.addedOrder.filter((id) => {
    const e = evaluated.get(id)!;
    if (!canRunAtSize(e.entry, band)) return false;
    return (e.entry.traits?.beside ?? []).some((k) => ticked.has(k));
  });
  added.forEach((id, i) => {
    const e = evaluated.get(id)!;
    const besideJob = e.entry.traits!.besideJob!;
    const answer = e.entry.traits!.beside!.find((k) => ticked.has(k))!;
    const inSevenSlot = i < data.config.maxAddedInSeven;
    recommended.push({
      id,
      job: e.entry.job,
      showsWith: besideJob,
      tier: "answers",
      tag: e.entry.everyRuleHas ? "everyRuleHas" : "recommended",
      reason: { kind: "added", answer },
      sortKey: inSevenSlot
        ? [tierRank("answers"), 0, i]
        : [data.config.tierOrder.length, 0, i],
      showKey: [jobIndex.get(besideJob)!, 1, i],
    });
  });

  if (recommended.length === 0) return fallback();

  const compareKeys = (x: number[], y: number[]) => {
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
  };
  const ranked = [...recommended].sort((x, y) =>
    compareKeys(x.sortKey, y.sortKey),
  );
  const shownIds = new Set<string>();
  let addedInSeven = 0;
  for (const card of ranked) {
    if (shownIds.size >= limit) break;
    if (card.tier === "answers") {
      if (addedInSeven >= data.config.maxAddedInSeven) continue;
      addedInSeven += 1;
    }
    shownIds.add(card.id);
  }
  const strip = ({
    sortKey: _s,
    showKey: _w,
    ...card
  }: (typeof recommended)[number]): RecommendedCard => card;
  const inShowOrder = [...recommended].sort((x, y) =>
    compareKeys(x.showKey, y.showKey),
  );
  const shown = inShowOrder.filter((r) => shownIds.has(r.id)).map(strip);
  const waiting = inShowOrder.filter((r) => !shownIds.has(r.id)).map(strip);
  const recommendedIds = new Set(recommended.map((r) => r.id));

  return {
    deck: data.deck,
    fallback: false,
    recommended: ranked.map(strip),
    shown,
    waiting,
    seeAll: [
      ...waiting.map((r) => r.id),
      ...allInDeckOrder.filter((id) => !recommendedIds.has(id)),
    ],
  };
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

const jobs = jobsFile as JobsFile;
const FACETS: Record<DeckId, FacetFile> = {
  decisionApproaches: decisionFacets as FacetFile,
  membership: membershipFacets as FacetFile,
  conflictManagement: conflictFacets as FacetFile,
  communication: communicationFacets as FacetFile,
};

/** One deck's facets, jobs and display config, ready for {@link recommendDeck}. */
export function deckData(deck: DeckId): DeckData {
  return {
    deck,
    facets: FACETS[deck],
    engine: jobs.decks[deck],
    config: {
      displayLimit: jobs.displayLimit,
      maxAddedInSeven: jobs.maxAddedInSeven,
      tierOrder: jobs.tierOrder,
      traitKeys: jobs.traitKeys,
      sizeAnswers: jobs.sizeAnswers,
      kindColumns: jobs.kindColumns,
      kindDefaults: jobs.kindDefaults,
      kindDefaultWhen: jobs.kindDefaultWhen,
      sizeDefaults: jobs.sizeDefaults,
      covers: jobs.covers,
      deliberateSkips: jobs.deliberateSkips,
      alternativeFor: jobs.alternativeFor,
      everyRuleHasReplaces: jobs.everyRuleHasReplaces,
    },
  };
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
