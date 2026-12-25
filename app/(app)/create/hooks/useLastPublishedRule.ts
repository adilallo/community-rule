"use client";

import { useLayoutEffect, useState } from "react";
import {
  LAST_PUBLISHED_WRITTEN_EVENT,
  readLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";

/**
 * The finished Rule this browser holds, redrawn when it is written again.
 *
 * @returns `undefined` until the browser storage has been read, which the
 * server cannot do, then the Rule or `null`.
 */
export function useLastPublishedRule():
  | StoredLastPublishedRule
  | null
  | undefined {
  const [rule, setRule] = useState<StoredLastPublishedRule | null>();

  useLayoutEffect(() => {
    const read = () => setRule(readLastPublishedRule());
    read();
    window.addEventListener(LAST_PUBLISHED_WRITTEN_EVENT, read);
    return () => {
      window.removeEventListener(LAST_PUBLISHED_WRITTEN_EVENT, read);
    };
  }, []);

  return rule;
}
