import type { CreateFlowState } from "../../app/(app)/create/types";
import { createFlowStateHasAnswers, withoutAddress } from "./finishedAnswers";

/** A template fills in everything else itself. */
const COMMUNITY_ANSWERS = [
  "title",
  "communityContext",
  "communityLocation",
  "communityAvatarUrl",
  "communityAvatarFileName",
  "selectedCommunitySizeIds",
  "selectedOrganizationTypeIds",
  "selectedScaleIds",
  "selectedMaturityIds",
  "setupTraits",
  "communityStructureChipSnapshots",
  "stakeholderEmails",
  "inviteMessage",
] as const;

/** True once a new Rule has its first answer. */
export function isRuleStarted(state: CreateFlowState): boolean {
  if (state.editingPublishedRuleId?.trim()) return false;
  const isFromTemplate = Boolean(
    state.pendingTemplateAction || state.templateReviewBackSlug,
  );
  const answers = isFromTemplate
    ? Object.fromEntries(COMMUNITY_ANSWERS.map((key) => [key, state[key]]))
    : // Kept apart from the draft, so they can be left from an earlier one.
      { ...withoutAddress(state), coreValueDetailsByChipId: undefined };
  return createFlowStateHasAnswers(answers);
}

/**
 * For a draft that was stored before: its first answer is in the past, also
 * when it is from before Rules were counted.
 */
export function withStartBehindIt(draft: CreateFlowState): CreateFlowState {
  return draft.startCounted || !isRuleStarted(draft)
    ? draft
    : { ...draft, startCounted: true };
}
