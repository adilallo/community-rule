"use client";

import { useEffect } from "react";
import { filterUmamiPayload } from "../../lib/umamiFilter";

const SCRIPT_ID = "umami-tracker";
const FILTER_NAME = "communityRuleUmamiFilter";

interface UmamiScriptProps {
  src: string;
  /** Spelled as the attribute: the staging smoke check looks for it in the HTML. */
  "data-website-id": string;
  publicPaths: string[];
}

/**
 * Umami sends full addresses and titles when it cannot find its filter, so
 * the tracker must never be on the page without it. Do not move the tag to
 * `next/script` or the server's HTML.
 */
export default function UmamiScript({
  src,
  "data-website-id": websiteId,
  publicPaths,
}: UmamiScriptProps) {
  useEffect(() => {
    if (document.getElementById(SCRIPT_ID)) return;

    const paths = new Set(publicPaths);
    Object.assign(window, {
      [FILTER_NAME]: (type: string, payload: Record<string, unknown>) =>
        filterUmamiPayload(type, payload, paths),
    });

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = src;
    script.dataset.websiteId = websiteId;
    script.dataset.beforeSend = FILTER_NAME;
    script.dataset.doNotTrack = "true";
    script.dataset.excludeSearch = "true";
    // Without this, a jump within a page counts as another visit.
    script.dataset.excludeHash = "true";
    document.head.append(script);
  }, [src, websiteId, publicPaths]);

  return null;
}
