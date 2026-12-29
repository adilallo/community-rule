import messages from "../../../../messages/en/index";
import type { CreateFlowStep } from "../types";

const { community, customRule, reviewAndComplete } = messages.create;

/**
 * Browser tab title of each step. Screen readers read it out when the step
 * opens, so it is the step's own heading.
 */
export const CREATE_FLOW_STEP_TITLES: Record<CreateFlowStep, string> = {
  informational: community.informational.title,
  "community-name": community.communityName.title,
  "community-structure": community.communityStructure.header.title,
  "community-context": community.communityContext.title,
  "community-place": community.communityPlace.title,
  "community-size": community.communitySize.header.title,
  "setup-questions": community.setupQuestions.title,
  "community-upload": community.communityUpload.title,
  "community-save": community.communitySave.title,
  review: community.review.header.title,
  "core-values": customRule.coreValues.header.title,
  "communication-methods": customRule.communication.page.compactTitle,
  "membership-methods": customRule.membership.page.compactTitle,
  "decision-approaches": customRule.decisionApproaches.sidebar.title,
  "conflict-management": customRule.conflictManagement.page.compactTitle,
  "final-review": reviewAndComplete.finalReview.title,
  "confirm-stakeholders": reviewAndComplete.confirmStakeholders.title,
  completed: reviewAndComplete.completed.toastTitle,
  "edit-rule": reviewAndComplete.finalReview.editPublishedTitle,
};
