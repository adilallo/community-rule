import type { CreateFlowState } from "../../app/(app)/create/types";
import type { FinalReviewChipEditPatch } from "../../app/(app)/create/components/FinalReviewChipEditModal";

/**
 * A value saved on final review, as the part of the draft it changes. Other
 * values keep their words. A blank name leaves the old one.
 */
export function applyFinalReviewChipEditPatch(
  state: CreateFlowState,
  patch: FinalReviewChipEditPatch,
): Partial<CreateFlowState> {
  const label = patch.chipLabel?.trim();
  const chips = state.coreValuesChipsSnapshot ?? [];
  return {
    coreValueDetailsByChipId: {
      ...state.coreValueDetailsByChipId,
      [patch.overrideKey]: patch.value,
    },
    ...(label && chips.some((chip) => chip.id === patch.overrideKey)
      ? {
          coreValuesChipsSnapshot: chips.map((chip) =>
            chip.id === patch.overrideKey ? { ...chip, label } : chip,
          ),
        }
      : {}),
    ...(patch.customMethodCardFieldBlocks
      ? {
          customMethodCardFieldBlocksById: {
            ...state.customMethodCardFieldBlocksById,
            [patch.overrideKey]: patch.customMethodCardFieldBlocks,
          },
        }
      : {}),
  };
}
