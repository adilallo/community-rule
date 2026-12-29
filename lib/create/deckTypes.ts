/** Deck engine types. Shape matches the 2 Nov 2026 deck package, plus version 4. */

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
  "sixToTwelve",
  "thirteenToOneHundred",
  "oneHundredToOneHundredK",
] as const;
export type SizeBand = (typeof SIZE_BANDS)[number];

export const SMALLEST_IN_BAND: Record<SizeBand, number> = {
  oneMember: 1,
  twoToFive: 2,
  sixToTwelve: 6,
  thirteenToOneHundred: 13,
  oneHundredToOneHundredK: 101,
};

/** Facet orgType columns. Tenant union, collective and other live on kindColumns / kindDefaults. */
export const CATALOG_KINDS = [
  "workersCoop",
  "mutualAid",
  "nonprofit",
  "forProfit",
  "openSource",
  "dao",
] as const;
export type CatalogKind = (typeof CATALOG_KINDS)[number];

export const COLUMN_KINDS = ["tenantUnion", "collective"] as const;
export type ColumnKind = (typeof COLUMN_KINDS)[number];

export const KINDS = [...CATALOG_KINDS, ...COLUMN_KINDS, "other"] as const;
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

export const ALTERNATIVE_ANSWER_KEYS = [
  "earlyStage",
  "growthStage",
  "established",
  "nationalOrGlobal",
  "localOnly",
  "risky",
] as const;
export type AlternativeAnswerKey = (typeof ALTERNATIVE_ANSWER_KEYS)[number];

export const DISPLAY_TIERS = [
  "frame",
  "safety",
  "fitted",
  "floor",
  "none",
] as const;
export type DisplayTier = (typeof DISPLAY_TIERS)[number];
export type RankTier = Exclude<DisplayTier, "none"> | "answers";

export interface CardFacets {
  size: Record<SizeBand, boolean>;
  orgType: Record<CatalogKind, boolean>;
  scale: Record<Scale, boolean>;
  maturity: Record<Stage, boolean>;
}
export type FacetFile = Record<string, CardFacets>;

export interface CardTraits {
  beside?: TraitKey[];
  besideJob?: string;
  fits?: TraitKey[];
  opens?: TraitKey[];
}

/**
 * How a card for big decisions ends. `fallback` votes only when agreement
 * fails. `alone` votes only when no other picked card decides big matters.
 */
export type EndsInVote = "always" | "fallback" | "never" | "alone";

export interface CardEngineEntry {
  job: string;
  priority: number;
  everyRuleHas?: boolean;
  /** Fewest members that can run the card, counted as the layer that decides. */
  smallestSize?: number;
  endsInVote?: EndsInVote;
  traits?: CardTraits;
}

export interface JobDefinition {
  id: string;
  label: string;
  displayTier: DisplayTier;
  rank?: number;
  why: string;
}

export interface DeckEngine {
  jobs: JobDefinition[];
  addedOrder: string[];
  cards: Record<string, CardEngineEntry>;
}

export interface AlternativeForRule {
  answer: AlternativeAnswerKey;
  job: string;
  cards: string[];
}

export interface DeliberateSkip {
  jobs: string[];
  when: {
    size?: SizeBand;
    kinds?: Kind[];
    opens?: TraitKey;
  };
}

export interface JobsFile {
  about: string;
  version: string;
  displayLimit: number;
  maxAddedInSeven: number;
  tierOrder: RankTier[];
  traitKeys: TraitKey[];
  sizeAnswers: Record<string, SizeBand>;
  kindColumns?: Partial<Record<Kind, string[]>>;
  kindDefaults?: Partial<Record<Kind, Record<string, string[]>>>;
  /** Below `minSize`, or with no size, a kind's own order does not count for these jobs. */
  kindDefaultWhen?: Partial<
    Record<Kind, { minSize: SizeBand; jobs: string[] }>
  >;
  sizeDefaults?: Partial<Record<SizeBand, Record<string, string[]>>>;
  covers?: Record<string, string[]>;
  deliberateSkips?: DeliberateSkip[];
  alternativeFor?: AlternativeForRule[];
  everyRuleHasReplaces?: Record<string, Partial<Record<Kind, string>>>;
  decks: Record<DeckId, DeckEngine>;
}

export interface GroupAnswers {
  size?: string | null;
  mainKind?: Kind | null;
  otherKinds?: Kind[];
  scale?: Scale[];
  stage?: Stage | null;
  traits?: Partial<Record<TraitKey, boolean>>;
}

export type MatchedFacet = "size" | "kind" | "scale" | "stage";

export type RecommendationReason =
  | { kind: "fit"; matched: MatchedFacet[]; answer?: TraitKey }
  | { kind: "opened"; matched: MatchedFacet[]; answer: TraitKey }
  | { kind: "added"; answer: TraitKey };

export type DecidedBy =
  | "only"
  | "score"
  | "sizeDefault"
  | "kindDefault"
  | "otherKinds"
  | "rowOrder";

export interface RecommendedCard {
  id: string;
  job: string;
  showsWith: string;
  tier: RankTier;
  tag: "recommended" | "everyRuleHas";
  reason: RecommendationReason;
  alternative?: string;
  alternativeAnswer?: AlternativeAnswerKey;
  score?: number;
  decidedBy?: DecidedBy;
}

export interface DeckRecommendation {
  deck: DeckId;
  fallback: boolean;
  recommended: RecommendedCard[];
  shown: RecommendedCard[];
  waiting: RecommendedCard[];
  seeAll: string[];
}
