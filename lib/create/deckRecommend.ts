/**
 * Picks the agreements a deck recommends, and the seven that show first.
 *
 * Pure functions with no I/O, used by deriveCompactCards.ts and
 * methodRecommendations.ts.
 */
import weightsFile from "../../data/create/customRule/_weights.json";
import { deckOrder, type DeckData } from "./deckData";
import type {
  AgreementWeights,
  DeckRecommendation,
  GroupAnswers,
  Kind,
  MatchedFacet,
  RankTier,
  ReasonAgainst,
  RecommendationReason,
  RecommendedCard,
  SecondPickAnswer,
  SizeBand,
  SuggestingAnswer,
  WeightsFile,
} from "./deckTypes";

const weights = weightsFile as WeightsFile;

export interface RecommendOptions {
  /** How many recommended cards show before See all. A screen that shows five passes 5. */
  limit?: number;
}

/** The answers with a size and a main kind, which every pick needs. */
type Group = Required<GroupAnswers> & { size: SizeBand; mainKind: Kind };

interface Scored {
  id: string;
  score: number;
  kindWeight: number;
  reason: RecommendationReason;
}

function groupFrom(answers: GroupAnswers): Group | null {
  const size = weights.sizes.find((band) => band === answers.size);
  const mainKind = answers.mainKind;
  if (!size || !mainKind) return null;
  return {
    size,
    mainKind,
    otherKinds: (answers.otherKinds ?? []).filter((kind) => kind !== mainKind),
    scale: [...new Set(answers.scale ?? [])],
    stage: answers.stage ?? null,
    traits: answers.traits ?? {},
  };
}

function fits(
  row: { kinds?: Kind[]; notKinds?: Kind[]; sizes?: SizeBand[] },
  group: Group,
): boolean {
  return (
    (row.kinds?.includes(group.mainKind) ?? true) &&
    !row.notKinds?.includes(group.mainKind) &&
    (row.sizes?.includes(group.size) ?? true)
  );
}

function gave(answer: SuggestingAnswer | SecondPickAnswer, group: Group) {
  switch (answer) {
    case "nationalOrGlobal":
      return group.scale.some((s) => s === "national" || s === "global");
    case "localOnly":
      return group.scale.length === 1 && group.scale[0] === "local";
    case "earlyStage":
    case "growthStage":
    case "established":
      return group.stage === answer;
    default:
      return group.traits[answer] === true;
  }
}

const sizeIndex = (group: Group) => weights.sizes.indexOf(group.size);

function kindWeight(agreement: AgreementWeights, kind: Kind): number | null {
  return agreement.kind[weights.kinds.indexOf(kind)];
}

function sizeWeight(agreement: AgreementWeights, group: Group): number | null {
  return (
    agreement.sizeForKind?.[group.mainKind]?.[group.size] ??
    agreement.size[sizeIndex(group)]
  );
}

function needsAPlace(agreement: AgreementWeights, group: Group): boolean {
  return (
    agreement.localOnly === true &&
    !group.scale.some((s) => s === "local" || s === "regional")
  );
}

/**
 * Names the kind and the size that speak for the agreement. Other is no name a
 * reader would know their group by, so it never stands for the kind.
 */
function matchedFacets(
  agreement: AgreementWeights,
  group: Group,
): MatchedFacet[] {
  const matched: MatchedFacet[] = [];
  if (
    group.mainKind !== "other" &&
    (kindWeight(agreement, group.mainKind) ?? 0) >= 1
  ) {
    matched.push("kind");
  }
  if ((sizeWeight(agreement, group) ?? 0) >= 1) matched.push("size");
  return matched;
}

/** The score and why, or null when the agreement is never for this group. */
function scoreOf(agreement: AgreementWeights, group: Group): Scored | null {
  const size = sizeWeight(agreement, group);
  const kind = kindWeight(agreement, group.mainKind);
  if (size === null || kind === null || needsAPlace(agreement, group)) {
    return null;
  }
  const answer = agreement.plusOne?.find((key) => gave(key, group));
  const kindsThatAdd = group.otherKinds.filter((other) => {
    const weight = kindWeight(agreement, other) ?? 0;
    return weight >= 2 && weight > kind;
  });
  const misfits =
    (agreement.notWhere?.some((place) => group.scale.includes(place)) ? 1 : 0) +
    (group.stage && agreement.notStage?.includes(group.stage) ? 1 : 0);

  const matched = matchedFacets(agreement, group);
  const otherKind = kindsThatAdd.find((other) => other !== "other");
  let reason: RecommendationReason = { kind: "fit", matched };
  if (matched.length === 0 && answer) reason = { kind: "opened", answer };
  else if (matched.length === 0 && otherKind) {
    reason = { kind: "fit", matched, otherKind };
  }
  return {
    id: agreement.id,
    score:
      size +
      kind -
      misfits +
      (answer ? 1 : 0) +
      (kindsThatAdd.length > 0 ? 1 : 0),
    kindWeight: kind,
    reason,
  };
}

/** Best first. The sort is stable, so the file's order settles what is left. */
function candidatesFor(job: string, group: Group): Scored[] {
  return (weights.scores[job] ?? [])
    .flatMap((agreement) => scoreOf(agreement, group) ?? [])
    .filter(({ score }) => score >= 1)
    .sort((x, y) => y.score - x.score || y.kindWeight - x.kindWeight);
}

const weightsById = new Map(
  Object.values(weights.scores).flatMap((agreements) =>
    agreements.map((agreement) => [agreement.id, agreement] as const),
  ),
);

function tickedAlso(
  row: WeightsFile["leads"][number],
  group: Group,
): Kind | undefined {
  return row.alsoKinds?.find((kind) => group.otherKinds.includes(kind));
}

/** Every row that leads by kind or size has weights, which then give the reason. */
function leadReason(
  row: WeightsFile["leads"][number],
  group: Group,
): RecommendationReason {
  if (row.answer) return { kind: "opened", answer: row.answer };
  const agreement = weightsById.get(row.id);
  const otherKind = tickedAlso(row, group);
  return {
    kind: "fit",
    matched: agreement
      ? matchedFacets(agreement, group)
      : group.mainKind === "other"
        ? ["size"]
        : ["kind", "size"],
    ...(otherKind ? { otherKind } : {}),
  };
}

function leadFor(
  job: string,
  group: Group,
): Pick<Scored, "id" | "reason"> | undefined {
  const row = weights.leads.find(
    (lead) =>
      lead.job === job &&
      fits(lead, group) &&
      (!lead.alsoKinds || tickedAlso(lead, group) !== undefined) &&
      (!lead.answer || gave(lead.answer, group)),
  );
  return row && { id: row.id, reason: leadReason(row, group) };
}

function secondFor(
  job: string,
  leadId: string,
  rest: Scored[],
  group: Group,
): { id: string; answer?: SecondPickAnswer | SuggestingAnswer } | undefined {
  const next = rest[0];
  if (!next) return undefined;
  const row = weights.secondPicks.find(
    (pick) => pick.job === job && gave(pick.answer, group),
  );
  const close = new Set(
    rest
      .filter(({ score }) => next.score - score <= weights.secondWithin)
      .map(({ id }) => id),
  );
  const asked =
    row && row.notWhenLeads !== leadId
      ? row.ids.find((id) => close.has(id))
      : undefined;
  if (row && asked && asked !== next.id) {
    return { id: asked, answer: row.answer };
  }
  return next.reason.kind === "opened"
    ? { id: next.id, answer: next.reason.answer }
    : { id: next.id };
}

function isSkipped(job: string, group: Group): boolean {
  return weights.skips.some(
    (skip) => skip.jobs.includes(job) && fits(skip, group),
  );
}

const isLow = (weight: number | null) => weight === null || weight <= -2;

/** Why one question would not suggest the agreement, in the words it has for that. */
function againstIn(
  agreement: AgreementWeights,
  group: Group,
): ReasonAgainst | null {
  const reason = weights.reasonsAgainst[agreement.id];
  if (!reason || !isLow(scoreOf(agreement, group)?.score ?? null)) return null;
  const kindIsLow =
    isLow(kindWeight(agreement, group.mainKind)) ||
    needsAPlace(agreement, group);
  if (
    kindIsLow &&
    reason.says.includes("kind") &&
    !reason.notWhenAlso?.some((kind) => group.otherKinds.includes(kind)) &&
    !reason.notWhenAnswer?.some((key) => gave(key, group)) &&
    (reason.onlyWhere?.some((place) => group.scale.includes(place)) ?? true)
  ) {
    return "kind";
  }
  if (!isLow(sizeWeight(agreement, group))) return null;
  const best = Math.max(...agreement.size.map((weight) => weight ?? -Infinity));
  const side =
    sizeIndex(group) < agreement.size.indexOf(best)
      ? "small"
      : sizeIndex(group) > agreement.size.lastIndexOf(best)
        ? "large"
        : null;
  return side && reason.says.includes(side) ? side : null;
}

/** An agreement in two questions is advised against only when both would. */
function reasonsAgainst(
  jobs: readonly { id: string }[],
  group: Group,
  picked: ReadonlySet<string>,
): Record<string, ReasonAgainst> {
  if (group.size === "oneMember") return {};
  const byId = new Map<string, (ReasonAgainst | null)[]>();
  for (const { id: job } of jobs) {
    for (const agreement of weights.scores[job] ?? []) {
      if (picked.has(agreement.id)) continue;
      byId.set(agreement.id, [
        ...(byId.get(agreement.id) ?? []),
        againstIn(agreement, group),
      ]);
    }
  }
  return Object.fromEntries(
    [...byId].flatMap(([id, found]) => {
      const [first] = found;
      return first && !found.includes(null) ? [[id, first]] : [];
    }),
  );
}

export function recommendDeck(
  data: DeckData,
  answers: GroupAnswers,
  options: RecommendOptions = {},
): DeckRecommendation {
  const limit = options.limit ?? data.config.displayLimit;
  const allInDeckOrder = deckOrder(data);
  const group = groupFrom(answers);
  if (!group) {
    return {
      deck: data.deck,
      fallback: true,
      recommended: [],
      shown: [],
      waiting: [],
      seeAll: allInDeckOrder,
      against: {},
    };
  }

  const { jobs, cards } = data.engine;
  const jobIndex = new Map(jobs.map((j, i) => [j.id, i]));
  const tierRank = (t: RankTier) => data.config.tierOrder.indexOf(t);
  const tagOf = (id: string) =>
    cards[id].everyRuleHas ? "everyRuleHas" : "recommended";

  const picks = jobs.flatMap((job) => {
    if (job.displayTier === "none" || isSkipped(job.id, group)) return [];
    const candidates = candidatesFor(job.id, group);
    const lead = leadFor(job.id, group) ?? candidates[0];
    if (!lead) return [];
    const rest = candidates.filter(({ id }) => id !== lead.id);
    return [{ job, lead, second: secondFor(job.id, lead.id, rest, group) }];
  });

  // Two questions may pick one agreement. It shows where it leads, or else in
  // the first of the two, and the other question keeps only its own lead.
  const picked = new Set(picks.map(({ lead }) => lead.id));
  const recommended: (RecommendedCard & {
    sortKey: number[];
    showKey: number[];
  })[] = picks.map(({ job, lead, second }) => {
    const isRepeat = second !== undefined && picked.has(second.id);
    if (second) picked.add(second.id);
    return {
      id: lead.id,
      job: job.id,
      showsWith: job.id,
      tier: job.displayTier as RankTier,
      tag: tagOf(lead.id),
      reason: lead.reason,
      ...(second && !isRepeat
        ? {
            alternative: second.id,
            ...(second.answer ? { alternativeAnswer: second.answer } : {}),
          }
        : {}),
      sortKey: [tierRank(job.displayTier as RankTier), job.rank ?? 0, 0],
      showKey: [jobIndex.get(job.id)!, 0, 0],
    };
  });

  let addedCount = 0;
  for (const row of weights.added) {
    if (!(row.id in cards) || picked.has(row.id)) continue;
    if (!fits(row, group) || (row.answer && !gave(row.answer, group))) continue;
    picked.add(row.id);
    const agreement = weightsById.get(row.id);
    const matched = new Set(agreement ? matchedFacets(agreement, group) : []);
    if (row.kinds) matched.add("kind");
    recommended.push({
      id: row.id,
      job: cards[row.id].job,
      showsWith: row.job,
      tier: "answers",
      tag: tagOf(row.id),
      reason: row.answer
        ? { kind: "added", answer: row.answer }
        : { kind: "fit", matched: [...matched] },
      sortKey:
        addedCount < data.config.maxAddedInSeven
          ? [tierRank("answers"), 0, addedCount]
          : [data.config.tierOrder.length, 0, addedCount],
      showKey: [jobIndex.get(row.job)!, 1, addedCount],
    });
    addedCount += 1;
  }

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
    against: reasonsAgainst(jobs, group, picked),
  };
}
