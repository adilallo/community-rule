/**
 * Made-up groups, written the way a person would describe them, read as setup
 * answers. The first kind listed is the main kind.
 */
import type {
  GroupAnswers,
  Kind,
  Scale,
  SizeBand,
  Stage,
  TraitKey,
} from "./deckTypes";

export interface ReviewProfile {
  id: string;
  standIn?: boolean;
  size: string | null;
  kinds: string[];
  scale: string | null;
  stage: string | null;
  answers: Record<TraitKey, boolean>;
  expect?: {
    big?: string;
    roles?: string;
    joining?: string;
    levels?: string;
    formal?: string;
    meetings?: string;
    added?: string[];
  };
}

const KIND: Record<string, Kind> = {
  "worker co-op": "workersCoop",
  "credit union": "creditUnion",
  "mutual aid": "mutualAid",
  nonprofit: "nonprofit",
  "for-profit": "forProfit",
  "open source": "openSource",
  dao: "dao",
  "tenant union": "tenantUnion",
  collective: "collective",
  other: "other",
};
const SIZE: Record<string, SizeBand> = {
  "1": "oneMember",
  "2-5": "twoToFive",
  "6-15": "sixToFifteen",
  "16-50": "sixteenToFifty",
  "51-100": "fiftyOneToOneHundred",
  "101-500": "oneHundredOneToFiveHundred",
  "501+": "overFiveHundred",
};
const STAGE: Record<string, Stage> = {
  early: "earlyStage",
  growth: "growthStage",
  established: "established",
  enterprise: "enterprise",
};

function kind(k: string): Kind {
  const v = KIND[k];
  if (!v) throw new Error(`Unknown kind ${k}`);
  return v;
}

export function toAnswers(p: ReviewProfile): GroupAnswers {
  const kinds = p.kinds.map(kind);
  return {
    size: p.size ? SIZE[p.size] : null,
    mainKind: kinds[0] ?? null,
    otherKinds: kinds.slice(1),
    scale: p.scale ? [p.scale as Scale] : [],
    stage: p.stage ? STAGE[p.stage] : null,
    traits: { ...p.answers },
  };
}
