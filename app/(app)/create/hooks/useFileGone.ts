"use client";

import { useEffect, useState } from "react";
import { fetchAuthSession } from "../../../../lib/create/api";
import { isFileGone } from "../../../../lib/create/draftFromClosedRule";
import { useCreateFlow } from "../context/CreateFlowContext";

/**
 * Says that an uploaded file has been deleted, so that a step can ask for it
 * again. Leaves the draft alone: the answer can be wrong, and a cleared address
 * does not come back.
 *
 * @param address The file's address in the draft. Anything but an upload's
 * address is never looked up.
 * @returns `true` once the server has said so, `false` until then.
 *
 * @example
 * const isGone = useFileGone(state.communityAvatarUrl);
 */
export function useFileGone(address: string | null | undefined): boolean {
  const { state } = useCreateFlow();
  const isFromAccount = Boolean(
    state.serverDraftRevision || state.editingPublishedRuleId,
  );
  const path = address?.trim() ?? "";
  const [gonePath, setGonePath] = useState<string | null>(null);

  useEffect(() => {
    if (!path.startsWith("/api/uploads/")) return;
    let cancelled = false;
    void (async () => {
      if (!(await isFileGone(path)) || cancelled) return;
      // A login that has ended gets the same answer for a file that is there.
      const { user, failed } = await fetchAuthSession();
      if (cancelled || failed || (!user && isFromAccount)) return;
      setGonePath(path);
    })();
    return () => {
      cancelled = true;
    };
  }, [path, isFromAccount]);

  return path !== "" && gonePath === path;
}
