import type { CreateFlowState } from "../../app/(app)/create/types";

/**
 * The community's description in a draft. An emptied `communityContext` was
 * cleared by the person, and its step leaves the old words in `summary`, so
 * `summary` counts only in a draft that never had a `communityContext`.
 */
export function draftDescription(
  state: Pick<CreateFlowState, "communityContext" | "summary">,
): string | undefined {
  const words = state.communityContext ?? state.summary;
  return (typeof words === "string" && words.trim()) || undefined;
}
