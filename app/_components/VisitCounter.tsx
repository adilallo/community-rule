"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { readsADraft, showsARule } from "../../lib/visitRules";

function asksNotToBeTracked(): boolean {
  const signals = [
    navigator.doNotTrack,
    // Older Safari.
    (window as { doNotTrack?: string | null }).doNotTrack,
  ];
  return signals.some((signal) => signal === "1" || signal === "yes");
}

/** The name of the website that led here, without the rest of its address. */
function previousSite(): string | undefined {
  const [load] = performance.getEntriesByType?.("navigation") ?? [];
  // A reload still names the site the first load came from.
  if ((load as PerformanceNavigationTiming | undefined)?.type !== "navigate") {
    return undefined;
  }
  try {
    const { protocol, hostname, origin } = new URL(document.referrer);
    const isWebsite = protocol === "https:" || protocol === "http:";
    return isWebsite && origin !== location.origin ? hostname : undefined;
  } catch {
    return undefined;
  }
}

/** Adds one to the totals for each page opened. Nothing waits for it. */
export default function VisitCounter() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return;
    const isFirstPage = lastPath.current === null;
    // Or Review would count once more on the way back.
    if (readsADraft(pathname) && !isFirstPage) return;
    lastPath.current = pathname;
    if (showsARule(pathname) || asksNotToBeTracked()) return;

    void fetch("/api/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        path: pathname,
        from: isFirstPage ? previousSite() : undefined,
      }),
      credentials: "omit",
      // The full address, with anything after `?`, would reach the server log.
      referrerPolicy: "no-referrer",
      keepalive: true,
      priority: "low",
    }).catch(() => {});
  }, [pathname]);

  return null;
}
