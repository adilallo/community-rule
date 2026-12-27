import { isEarlierAgreementText } from "./earlierLibraryWords";
import { methodSupportTextFor } from "./finalReviewChipPresets";
import type { MethodFacetGroupKey } from "./removeMethodCardFromFacetSelection";

/** Also true for a Summary the library has changed since it was saved. */
export function isLibrarySummary(
  groupKey: MethodFacetGroupKey,
  id: string,
  summary: string,
): boolean {
  return (
    summary === methodSupportTextFor(groupKey, id) ||
    isEarlierAgreementText(groupKey, id, "supportText", summary)
  );
}
