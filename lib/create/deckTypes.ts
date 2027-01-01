/** Types of `_jobs.json`, `_weights.json` and what the deck engine makes of them. */

export const DECK_IDS = [
  "decisionApproaches",
  "membership",
  "conflictManagement",
  "communication",
] as const;
export type DeckId = (typeof DECK_IDS)[number];

export const SIZE_BANDS = [
  "oneMember",
  "twoToFive",
  "sixToFifteen",
  "sixteenToFifty",
  "fiftyOneToOneHundred",
  "oneHundredOneToFiveHundred",
  "overFiveHundred",
] as const;
export type SizeBand = (typeof SIZE_BANDS)[number];

export const KINDS = [
  "workersCoop",
  "creditUnion",
  "mutualAid",
  "nonprofit",
  "forProfit",
  "openSource",
  "dao",
  "tenantUnion",
  "collective",
  "other",
] as const;
export type Kind = (typeof KINDS)[number];

/**
 * First `facet.orgType` value when the main kind was typed.
 * Later catalog values stay other kinds instead of becoming the main kind.
 */
export const TYPED_ORG_TYPE_MARKER = "__typed__";

export const SCALES = ["local", "regional", "national", "global"] as const;
export type Scale = (typeof SCALES)[number];

export const STAGES = [
  "earlyStage",
  "growthStage",
  "established",
  "enterprise",
] as const;
export type Stage = (typeof STAGES)[number];

export const TRAIT_KEYS = [
  "network",
  "nonvoters",
  "employer",
  "sponsor",
  "records",
  "risky",
] as const;
export type TraitKey = (typeof TRAIT_KEYS)[number];

/** Answers that can change which agreement is the second pick. */
export type SecondPickAnswer =
  | "earlyStage"
  | "growthStage"
  | "established"
  | "nationalOrGlobal"
  | "localOnly"
  | "risky";

/** Answers that can add a point to an agreement. */
export type SuggestingAnswer = TraitKey | "nationalOrGlobal";

export const DISPLAY_TIERS = [
  "frame",
  "safety",
  "fitted",
  "floor",
  "none",
] as const;
export type DisplayTier = (typeof DISPLAY_TIERS)[number];
export type RankTier = Exclude<DisplayTier, "none"> | "answers";

/**
 * How a card for big decisions ends. `fallback` votes only when agreement
 * fails. `alone` votes only when no other picked card decides big matters.
 */
export type EndsInVote = "always" | "fallback" | "never" | "alone";

export interface CardEngineEntry {
  job: string;
  priority: number;
  everyRuleHas?: boolean;
  endsInVote?: EndsInVote;
}

export interface JobDefinition {
  id: string;
  label: string;
  displayTier: DisplayTier;
  rank?: number;
}

export interface DeckEngine {
  jobs: JobDefinition[];
  cards: Record<string, CardEngineEntry>;
}

export interface JobsFile {
  displayLimit: number;
  maxAddedInSeven: number;
  tierOrder: RankTier[];
  /** The questions of a card that settles more than one. */
  covers?: Record<string, string[]>;
  decks: Record<DeckId, DeckEngine>;
}

/**
 * One agreement in one question. Both lists follow `sizes` and `kinds`, and
 * null means never. The order of the agreements settles ties.
 */
export interface AgreementWeights {
  id: string;
  size: (number | null)[];
  kind: (number | null)[];
  sizeForKind?: Partial<Record<Kind, Partial<Record<SizeBand, number>>>>;
  notWhere?: Scale[];
  notStage?: Stage[];
  /** Never, unless the group works locally or regionally. */
  localOnly?: boolean;
  plusOne?: SuggestingAnswer[];
}

export interface WeightsFile {
  sizes: SizeBand[];
  kinds: Kind[];
  /** The agreement a question always opens with. The first row that fits wins. */
  leads: {
    job: string;
    id: string;
    kinds?: Kind[];
    /** One of these has to be ticked below the main kind. The first one gives the reason. */
    alsoKinds?: Kind[];
    sizes?: SizeBand[];
    answer?: TraitKey;
  }[];
  /** The questions a community does not see. */
  skips: { jobs: string[]; kinds?: Kind[]; sizes?: SizeBand[] }[];
  scores: Record<string, AgreementWeights[]>;
  /** How far below the next best agreement an answer's second pick may be. */
  secondWithin: number;
  secondPicks: {
    answer: SecondPickAnswer;
    job: string;
    ids: string[];
    notWhenLeads?: string;
  }[];
  added: {
    id: string;
    job: string;
    answer?: TraitKey;
    kinds?: Kind[];
    notKinds?: Kind[];
    sizes?: SizeBand[];
  }[];
  reasonsAgainst: Record<
    string,
    {
      says: ReasonAgainst[];
      notWhenAlso?: Kind[];
      notWhenAnswer?: TraitKey[];
      onlyWhere?: Scale[];
    }
  >;
}

export interface GroupAnswers {
  size?: string | null;
  mainKind?: Kind | null;
  otherKinds?: Kind[];
  scale?: Scale[];
  stage?: Stage | null;
  traits?: Partial<Record<TraitKey, boolean>>;
}

export type MatchedFacet = "kind" | "size";

export type RecommendationReason =
  | { kind: "fit"; matched: MatchedFacet[]; otherKind?: Kind }
  | { kind: "opened"; answer: SuggestingAnswer }
  | { kind: "added"; answer: TraitKey };

/** Which of an agreement's sentences says why it does not suit the group. */
export type ReasonAgainst = "kind" | "small" | "large";

export interface RecommendedCard {
  id: string;
  job: string;
  showsWith: string;
  tier: RankTier;
  tag: "recommended" | "everyRuleHas";
  reason: RecommendationReason;
  alternative?: string;
  alternativeAnswer?: SecondPickAnswer | SuggestingAnswer;
}

export interface DeckRecommendation {
  deck: DeckId;
  fallback: boolean;
  recommended: RecommendedCard[];
  shown: RecommendedCard[];
  waiting: RecommendedCard[];
  seeAll: string[];
  against: Record<string, ReasonAgainst>;
}
