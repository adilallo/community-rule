import type { CreateFlowState } from "../../app/(app)/create/types";
import type { RequestedFacets } from "../server/validation/methodFacetsSchemas";
import {
  resolveMaturityChipId,
  resolveOrgChipId,
  resolveScaleChipId,
  resolveSizeChipId,
} from "./communityChipIds";
import type { GroupAnswers, Kind, Scale, Stage, TraitKey } from "./deckTypes";
import { KINDS, SCALES, STAGES, TRAIT_KEYS } from "./deckTypes";

function isKind(value: string | null | undefined): value is Kind {
  return value != null && (KINDS as readonly string[]).includes(value);
}

/** A business that is also one of these gets its agreements. The first one counts. */
const BUSINESS_COUNTS_AS: readonly Kind[] = ["workersCoop", "creditUnion"];

/** The first id is the main kind. Nothing is known about a typed one, so it counts as Other. */
function kindsFromOrderedIds(ids: readonly string[]): {
  mainKind: Kind | null;
  otherKinds: Kind[];
} {
  const typedOrNone = ids[0] ? "other" : null;
  const mainKind = isKind(ids[0]) ? ids[0] : typedOrNone;
  const otherKinds = ids
    .slice(1)
    .filter(isKind)
    .filter((kind, index, all) => kind !== mainKind && all.indexOf(kind) === index);
  const coop =
    mainKind === "forProfit" &&
    BUSINESS_COUNTS_AS.find((kind) => otherKinds.includes(kind));
  return coop
    ? {
        mainKind: coop,
        otherKinds: [
          ...otherKinds.filter((kind) => kind !== coop),
          "forProfit",
        ],
      }
    : { mainKind, otherKinds };
}

function isScale(value: string): value is Scale {
  return (SCALES as readonly string[]).includes(value);
}

function isStage(value: string): value is Stage {
  return (STAGES as readonly string[]).includes(value);
}

/** Larger organization and Enterprise both score as Established. */
export function stageForScoring(value: string | null | undefined): Stage | null {
  if (!value) return null;
  if (value === "enterprise" || value === "larger-organization") return "established";
  return isStage(value) ? value : null;
}

/**
 * One size, one main kind, every ticked scale, and one maturity answer.
 * Extra maturity answers stay on the draft and do not add points.
 */
export function groupAnswersFromRequestedFacets(
  facets: RequestedFacets,
  traits?: Partial<Record<TraitKey, boolean>>,
): GroupAnswers {
  const { mainKind, otherKinds } = kindsFromOrderedIds(facets.orgType ?? []);
  const scales = (facets.scale ?? []).filter(isScale);
  const maturity = (facets.maturity ?? [])
    .map((value) => stageForScoring(value))
    .filter((value): value is Stage => value !== null);
  return {
    size: facets.size?.[0] ?? null,
    mainKind,
    otherKinds,
    scale: scales,
    stage: maturity[0] ?? null,
    traits,
  };
}

function traitRecord(
  raw: CreateFlowState["setupTraits"],
): Partial<Record<TraitKey, boolean>> | undefined {
  if (!raw) return undefined;
  const out: Partial<Record<TraitKey, boolean>> = {};
  for (const key of TRAIT_KEYS) {
    if (typeof raw[key] === "boolean") out[key] = raw[key];
  }
  return out;
}

export function groupAnswersFromCreateFlowState(
  state: CreateFlowState,
): GroupAnswers {
  const size =
    (state.selectedCommunitySizeIds ?? []).map(resolveSizeChipId)[0] || null;
  const { mainKind, otherKinds } = kindsFromOrderedIds(
    (state.selectedOrganizationTypeIds ?? []).map((id) => resolveOrgChipId(id)),
  );
  const scale = (state.selectedScaleIds ?? [])
    .map(resolveScaleChipId)
    .filter(isScale);
  const maturity = (state.selectedMaturityIds ?? [])
    .map((id) => stageForScoring(resolveMaturityChipId(id)))
    .filter((value): value is Stage => value !== null);
  const uniqueScale = [...new Set(scale)];
  return {
    size,
    mainKind,
    otherKinds,
    scale: uniqueScale,
    stage: maturity[0] ?? null,
    traits: traitRecord(state.setupTraits),
  };
}
