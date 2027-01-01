import type { MakeCopyRuleResult } from "../../../../lib/create/copyRequests";
import {
  CREATE_FLOW_COPIED_QUERY,
  CREATE_FLOW_COPIED_VALUE,
} from "../../../../lib/create/invitePaths";
import { writeLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { createCompletedPath } from "./createFlowPaths";

/** Keeps a new copy for the finished page to show, and says where that is. */
export function copyReadyPath(
  copy: Extract<MakeCopyRuleResult, { ok: true }>,
): string {
  writeLastPublishedRule({
    id: copy.id,
    title: copy.title,
    summary: copy.summary,
    document: copy.document,
    finishedAt: new Date().toISOString(),
    copiedFromTitle: copy.copiedFromTitle,
    copiedNameHit: copy.copiedNameHit,
  });
  return createCompletedPath({
    [CREATE_FLOW_COPIED_QUERY]: CREATE_FLOW_COPIED_VALUE,
  });
}
