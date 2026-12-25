"use client";

import { useMemo } from "react";
import Alert from "../../../components/modals/Alert";
import { useMessages } from "../../../contexts/MessagesContext";
import { finalReviewEmptySections } from "../../../../lib/create/finalReviewChipWarnings";
import { useCreateFlow } from "../context/CreateFlowContext";
import { isFinalReviewContinueBlocked } from "../utils/createFlowFooterLabels";

/**
 * Says which picked cards have empty sections. It never stops Finish, and it
 * waits while something else does: its words say "You can finish now".
 */
export function FinalReviewEmptySectionsNotice() {
  const { state } = useCreateFlow();
  const words =
    useMessages().create.reviewAndComplete.finalReview.emptySections;
  const { count, labels } = useMemo(
    () => finalReviewEmptySections(state),
    [state],
  );
  if (count === 0 || isFinalReviewContinueBlocked(state)) return null;
  return (
    <Alert
      type="banner"
      title={count === 1 ? words.one : words.many.replace("{n}", String(count))}
      description={words.description.replace("{labels}", () =>
        labels.join(", "),
      )}
    />
  );
}
