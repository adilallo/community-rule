import type { CreateFlowState } from "../../app/(app)/create/types";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";

/** True when a value opens as the blocks its wizard saved, or as a draft of some. */
export function usesWizardFieldBlocksModalBody(args: {
  valueId: string;
  fieldBlocksById: CreateFlowState["customMethodCardFieldBlocksById"];
  draftFieldBlocks: readonly CustomMethodCardFieldBlock[] | null;
}): boolean {
  return Boolean(
    args.fieldBlocksById?.[args.valueId]?.length ||
    args.draftFieldBlocks?.length,
  );
}
