import type { CreateFlowState } from "../../app/(app)/create/types";
import type { CustomMethodCardFieldBlock } from "./customMethodCardFieldBlocks";
import { isCatalogMethodCardId } from "./customRuleFacets";
import { isCustomMethodCardId } from "./isCustomMethodCardId";

/**
 * True when a value opens as the blocks its wizard saved: it has saved blocks,
 * or the open dialog holds a draft of some. Saved blocks are looked at before
 * {@link isCustomMethodCardId}, because a partial merge can leave blocks with
 * no `meta` row. A copy of a library item has a `meta` row and no blocks, and
 * keeps the usual fields until blocks are added.
 */
export function usesWizardFieldBlocksModalBody(args: {
  methodId: string;
  meta: CreateFlowState["customMethodCardMetaById"];
  fieldBlocksById: CreateFlowState["customMethodCardFieldBlocksById"];
  modalEditUnlocked: boolean;
  draftFieldBlocks: readonly CustomMethodCardFieldBlock[] | null;
  /** Read-only dialogs: an own item with no blocks and no words of its own. */
  customFacetDetailsMatchPreset?: boolean;
}): boolean {
  const persisted = args.fieldBlocksById?.[args.methodId];
  if (Array.isArray(persisted) && persisted.length > 0) {
    return true;
  }
  if (
    args.draftFieldBlocks !== null &&
    args.draftFieldBlocks.length > 0
  ) {
    return true;
  }
  if (!isCustomMethodCardId(args.methodId, args.meta)) {
    return false;
  }
  if (isCatalogMethodCardId(args.methodId)) {
    return false;
  }
  return (
    !args.modalEditUnlocked && args.customFacetDetailsMatchPreset === true
  );
}
