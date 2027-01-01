import type {
  CommunityStructureChipSnapshotRow,
  CreateFlowState,
} from "../../app/(app)/create/types";
import communityStructure from "../../messages/en/create/community/communityStructure.json";
import { withBusinessOrNonprofit } from "./businessOrNonprofit";
import {
  migrateChipSnapshot,
  resolveChipIdList,
  resolveMaturityChipId,
  resolveOrgChipId,
  resolveScaleChipId,
  resolveSizeChipId,
} from "./communityChipIds";
import { getStepIndex } from "../../app/(app)/create/utils/flowSteps";
import { withoutHowToSuggestChanges } from "./howToSuggestChanges";
import { migrateSavedDeckIds } from "./idAliases";

/** Legacy `currentStep` values mapped to the current `CreateFlowStep` id. */
const LEGACY_CREATE_FLOW_STEP_RENAMES: Readonly<Record<string, string>> = {
  "right-rail": "decision-approaches",
};

function chipPresets(
  rows: readonly { id: string; label: string }[],
): { id: string; label: string }[] {
  return rows.map((row) => ({ id: row.id, label: row.label }));
}

/**
 * Nothing is recommended without a size, so a draft whose size has to be asked
 * again goes on at that question. A template and a finished Rule need no size.
 */
function atSizeQuestionIfLost(
  before: CreateFlowState,
  after: CreateFlowState,
): CreateFlowState {
  const isLost =
    before.selectedCommunitySizeIds?.some(Boolean) &&
    !after.selectedCommunitySizeIds?.length;
  const isPast =
    after.currentStep !== "completed" &&
    getStepIndex(after.currentStep) > getStepIndex("community-size");
  const isAsked = !after.pendingTemplateAction && !after.editingPublishedRuleId;
  return isLost && isPast && isAsked
    ? { ...after, currentStep: "community-size" }
    : after;
}

function migrateCommunityChips(state: CreateFlowState): CreateFlowState {
  const snapshots = state.communityStructureChipSnapshots;
  const maturity = migrateChipSnapshot(
    snapshots?.maturity as CommunityStructureChipSnapshotRow[] | undefined,
    chipPresets(communityStructure.maturityOptions),
    resolveMaturityChipId,
  );
  const organizationTypes = migrateChipSnapshot(
    snapshots?.organizationTypes,
    chipPresets(communityStructure.organizationTypes),
    resolveOrgChipId,
  );
  // A typed kind can share a listed kind's name. The snapshot folds it into
  // that kind, so the picked id has to follow or the answer is lost.
  const kindLabelById = new Map(
    snapshots?.organizationTypes?.map((row) => [row.id, row.label]),
  );
  const kindNameById = new Map(
    communityStructure.organizationTypes.map((row) => [row.id, row.label]),
  );
  const otherOrganizationTypes = snapshots?.otherOrganizationTypes?.map(
    (row) => ({ ...row, label: kindNameById.get(row.id) ?? row.label }),
  );
  const scale = migrateChipSnapshot(
    snapshots?.scale,
    chipPresets(communityStructure.scaleOptions),
    resolveScaleChipId,
  );
  return {
    ...state,
    selectedCommunitySizeIds: resolveChipIdList(
      state.selectedCommunitySizeIds,
      resolveSizeChipId,
    ),
    selectedOrganizationTypeIds: resolveChipIdList(
      state.selectedOrganizationTypeIds,
      (id) => resolveOrgChipId(id, kindLabelById.get(id)),
    ),
    selectedScaleIds: resolveChipIdList(state.selectedScaleIds, resolveScaleChipId),
    selectedMaturityIds: resolveChipIdList(
      state.selectedMaturityIds,
      resolveMaturityChipId,
    ),
    ...(snapshots || maturity || organizationTypes || scale
      ? {
          communityStructureChipSnapshots: {
            ...snapshots,
            ...(organizationTypes ? { organizationTypes } : {}),
            ...(otherOrganizationTypes ? { otherOrganizationTypes } : {}),
            ...(scale ? { scale } : {}),
            ...(maturity ? { maturity } : {}),
          },
        }
      : {}),
  };
}

/**
 * Normalizes parsed draft JSON before merging into create-flow context.
 * Renames deprecated step ids and remaps deck and chip ids from before the remake.
 * Words on how to suggest changes were for the Rule, not a message, so they go.
 */
export function migrateLegacyCreateFlowState(
  raw: Record<string, unknown> | null | undefined,
): CreateFlowState {
  if (!raw || typeof raw !== "object") return {};
  const step = raw.currentStep;
  let state = withoutHowToSuggestChanges(raw) as CreateFlowState;
  if (typeof step === "string") {
    const next = LEGACY_CREATE_FLOW_STEP_RENAMES[step];
    if (next !== undefined) {
      state = { ...state, currentStep: next } as CreateFlowState;
    }
  }
  const migrated = migrateCommunityChips(migrateSavedDeckIds(state));
  return atSizeQuestionIfLost(
    state,
    // A finished Rule keeps the kinds it was made with.
    state.editingPublishedRuleId ? migrated : withBusinessOrNonprofit(migrated),
  );
}
