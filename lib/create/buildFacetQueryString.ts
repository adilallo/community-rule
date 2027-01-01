import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  resolveMaturityChipId,
  resolveOrgChipId,
  resolveScaleChipId,
  resolveSizeChipId,
} from "./communityChipIds";
import {
  KINDS,
  SCALES,
  SIZE_BANDS,
  STAGES,
  TYPED_ORG_TYPE_MARKER,
} from "./deckTypes";

function listedIds(
  chipIds: readonly string[] | undefined,
  resolve: (id: string) => string,
  listed: readonly string[],
): string[] {
  const ids = (chipIds ?? []).map((id) => resolve(id));
  return [...new Set(ids)].filter((id) => listed.includes(id));
}

/** Listed kinds keep their order. A typed main kind is a leading marker. */
function orgTypeValues(chipIds: readonly string[] | undefined): string[] {
  const kinds = listedIds(chipIds, resolveOrgChipId, KINDS);
  const main = chipIds?.[0];
  return !main || kinds[0] === resolveOrgChipId(main)
    ? kinds
    : [TYPED_ORG_TYPE_MARKER, ...kinds];
}

/**
 * Build `facet.size=…&facet.orgType=…` query string from Create Community
 * chip selections. Shared by `/api/create-flow/methods` and
 * `GET /api/templates` ranking (CR-88).
 */
export function buildFacetQueryString(state: CreateFlowState): string {
  const valuesByGroup = {
    size: listedIds(
      state.selectedCommunitySizeIds,
      resolveSizeChipId,
      SIZE_BANDS,
    ),
    orgType: orgTypeValues(state.selectedOrganizationTypeIds),
    scale: listedIds(state.selectedScaleIds, resolveScaleChipId, SCALES),
    maturity: listedIds(
      state.selectedMaturityIds,
      resolveMaturityChipId,
      STAGES,
    ),
  };
  return new URLSearchParams(
    Object.entries(valuesByGroup).flatMap(([group, values]) =>
      values.map((value) => [`facet.${group}`, value]),
    ),
  ).toString();
}
