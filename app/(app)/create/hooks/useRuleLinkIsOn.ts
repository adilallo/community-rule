"use client";

import { useEffect, useState } from "react";
import { fetchGuestRuleShare } from "../../../../lib/create/api";
import { onRuleLinkNews } from "../../../../lib/create/ruleLinkNews";

/**
 * Whether anyone with the link can read the Rule. It follows Share, also when
 * the answer comes after Share was closed.
 *
 * @returns `null` until the server has said it, and without a Rule.
 */
export function useRuleLinkIsOn(ruleId: string | null): boolean | null {
  const [known, setKnown] = useState<{
    ruleId: string;
    isLinkOn: boolean;
  } | null>(null);

  useEffect(() => {
    if (!ruleId) return;
    const stopHearing = onRuleLinkNews(ruleId, (isLinkOn) =>
      setKnown({ ruleId, isLinkOn }),
    );
    // The maker's answer passes the guest's check too, which asks for less.
    void fetchGuestRuleShare(ruleId);
    return stopHearing;
  }, [ruleId]);

  return known?.ruleId === ruleId ? (known?.isLinkOn ?? null) : null;
}
