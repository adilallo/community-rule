"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { readLastPublishedRule } from "../../../lib/create/lastPublishedRule";

/** Answers this tab has already drawn. One that comes again was kept by Next. */
const drawnAnswers = new Set<string>();

interface RuleInThisBrowserRefreshProps {
  /** New each time the server builds Home. */
  answerId: string;
  /** Whether Home shows a finished Rule. */
  isShown: boolean;
}

/**
 * Asks the server for Home again when a kept copy of it could show a Rule that
 * is gone, or miss one that was just finished. Nobody else sends a request.
 */
export function RuleInThisBrowserRefresh({
  answerId,
  isShown,
}: RuleInThisBrowserRefreshProps) {
  const router = useRouter();
  const drawnHere = useRef<string | null>(null);

  useEffect(() => {
    if (drawnHere.current === answerId) return;
    drawnHere.current = answerId;
    if (!drawnAnswers.has(answerId)) {
      drawnAnswers.add(answerId);
    } else if (isShown || readLastPublishedRule()) {
      router.refresh();
    }
  }, [answerId, isShown, router]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && (isShown || readLastPublishedRule())) {
        router.refresh();
      }
    };
    const onVisibilityChange = () => {
      if (isShown && document.visibilityState === "visible") router.refresh();
    };
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isShown, router]);

  return null;
}
