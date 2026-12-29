"use client";

import { useEffect } from "react";
import { fetchPublishedRuleDetail } from "../../../../lib/create/api";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";

/**
 * A guest can finish a Rule here and add it to an account in another tab. This
 * tab's copy then still says "Log in to save this Rule". Asks the server once
 * whose Rule it is and keeps the answer.
 *
 * @param userId The person logged in, or undefined while unknown or a guest.
 * @param isAsking The question to add the Rules is open, so the answer can
 * still change.
 *
 * @example
 * useFinishedRuleOwner(sessionUser?.id, pendingGuestRules.length > 0);
 */
export function useFinishedRuleOwner(
  userId: string | undefined,
  isAsking: boolean,
): void {
  useEffect(() => {
    if (!userId || isAsking) return;
    const kept = readLastPublishedRule();
    if (!kept || kept.ownerEmail) return;
    let isCurrent = true;
    void fetchPublishedRuleDetail(kept.id).then((detail) => {
      const ownerEmail = detail?.viewerIsOwner && detail.rule.ownerEmail;
      // Read again: the person can have changed the Rule while this was away.
      const now = readLastPublishedRule();
      if (!isCurrent || !ownerEmail || now?.id !== kept.id) return;
      const { guestBanner: _dropped, ...rest } = now;
      writeLastPublishedRule({ ...rest, ownerEmail });
    });
    return () => {
      isCurrent = false;
    };
  }, [userId, isAsking]);
}
