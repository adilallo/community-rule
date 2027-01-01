"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchRuleInThisBrowser } from "../../../../lib/create/api";
import { createCompletedPath } from "../utils/createFlowPaths";

/**
 * For a finished page whose tab holds no Rule: asks for the one finished last
 * in this browser and opens it. A draft in the browser is left alone.
 */
export function useRuleInThisBrowser(isNeeded: boolean): {
  status: "asking" | "none" | "failed";
  isRetrying: boolean;
  retry: () => void;
} {
  const router = useRouter();
  const [status, setStatus] = useState<"asking" | "none" | "failed">("asking");
  const [isRetrying, setIsRetrying] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isNeeded) return;
    let isCurrent = true;
    void fetchRuleInThisBrowser().then((answer) => {
      if (!isCurrent) return;
      if (answer.ok && answer.ruleId) {
        router.replace(createCompletedPath({ ruleId: answer.ruleId }));
        return;
      }
      setIsRetrying(false);
      setStatus(answer.ok ? "none" : "failed");
    });
    return () => {
      isCurrent = false;
    };
  }, [attempt, isNeeded, router]);

  return {
    status,
    isRetrying,
    retry: () => {
      setIsRetrying(true);
      setAttempt((count) => count + 1);
    },
  };
}
