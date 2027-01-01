import type { CreateFlowState } from "../../app/(app)/create/types";

/** A community is one of these at most. */
const ONE_OF_TWO: readonly string[] = ["forProfit", "nonprofit"];

/** The kind that `kindId` rules out. */
export function kindRuledOutBy(
  kindId: string | null | undefined,
): string | undefined {
  return kindId && ONE_OF_TWO.includes(kindId)
    ? ONE_OF_TWO.find((id) => id !== kindId)
    : undefined;
}

/**
 * A draft with both keeps the first. Without a main kind the ids are empty, and
 * only the chips say what is ticked. Returns `state` itself when it has one.
 */
export function withBusinessOrNonprofit<
  T extends Pick<
    CreateFlowState,
    "selectedOrganizationTypeIds" | "communityStructureChipSnapshots"
  >,
>(state: T): T {
  const ids = state.selectedOrganizationTypeIds ?? [];
  const snapshots = state.communityStructureChipSnapshots;
  const rows = snapshots?.otherOrganizationTypes;
  const ticked = [
    ...ids,
    ...(rows ?? [])
      .filter((row) => row.state === "selected")
      .map((row) => row.id),
  ];
  const ruledOut = kindRuledOutBy(ticked.find((id) => ONE_OF_TWO.includes(id)));
  if (!ruledOut || !ticked.includes(ruledOut)) return state;
  return {
    ...state,
    selectedOrganizationTypeIds: ids.filter((id) => id !== ruledOut),
    ...(rows
      ? {
          communityStructureChipSnapshots: {
            ...snapshots,
            otherOrganizationTypes: rows.map((row) =>
              row.id === ruledOut ? { ...row, state: "unselected" } : row,
            ),
          },
        }
      : {}),
  };
}
