"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import { useCreateFlow } from "../context/CreateFlowContext";
import { CREATE_ROUTES } from "../utils/createFlowPaths";
import {
  hasBrowserCreateFlowDraft,
  onceDraftAccountKnown,
} from "../utils/createRuleEntry";

/**
 * Sends a visit without a draft to the first step. Checked once, on arrival:
 * Finish clears the draft while Review is still up. A logged-in person's draft
 * kept on the server still loads from the first step, and opens the step it was
 * left on.
 */
export function useLeaveWithoutDraft(isEnabled: boolean): void {
  const { state } = useCreateFlow();
  const router = useRouter();
  const [openedWithDraft] = useState(() => createFlowStateHasProgress(state));

  useEffect(() => {
    if (!isEnabled) return;
    if (openedWithDraft || hasBrowserCreateFlowDraft()) return;
    return onceDraftAccountKnown(() => {
      if (hasBrowserCreateFlowDraft()) return;
      router.replace(CREATE_ROUTES.createFirstStep);
    });
  }, [isEnabled, openedWithDraft, router]);
}
