import type footerMessages from "../../../../messages/en/create/footer.json";
import {
  buildFinalReviewCategoryRowsDetailed,
  type FinalReviewCategoryNames,
} from "../../../../lib/create/buildFinalReviewCategories";
import { finalReviewChipBlocksContinue } from "../../../../lib/create/finalReviewChipWarnings";
import type { DeckId } from "../../../../lib/create/deckTypes";
import {
  emptyQuestionsSentence,
  missingPartsSentence,
  type MissingPartsCopy,
} from "../../../../lib/create/missingParts";
import {
  CREATE_FLOW_CITY_MAX_CHARS,
  CREATE_FLOW_DESCRIPTION_MAX_CHARS,
} from "../../../../lib/create/createFlowFieldLimits";
import type { CreateFlowState, CreateFlowStep } from "../types";
import {
  CUSTOM_RULE_CONFIRM_FOOTER_STEP_BY_STEP,
  methodCardFacetSectionForConfirmStep,
} from "./customRuleConfirmFooterSteps";

type FooterMessages = typeof footerMessages;

/**
 * Per-step label override for the default "next-step" primary footer
 * button (the catch-all branch in `CreateFlowLayoutClient`'s footer that
 * fires `goToNextStep` for steps without a bespoke footer). Steps absent
 * from this map fall back to `footer.next`.
 *
 * `final-review` uses Continue (gated by {@link isFinalReviewContinueBlocked}).
 * `edit-rule` is handled separately by the caller because its label also
 * depends on the in-flight publish flag (`publishButtonPublishing` vs
 * `saveEdit`).
 */
const DEFAULT_FOOTER_LABEL_BY_STEP: ReadonlyMap<
  CreateFlowStep,
  keyof FooterMessages
> = new Map<CreateFlowStep, keyof FooterMessages>([
  ["informational", "continue"],
  ["confirm-stakeholders", "confirmStakeholders"],
  ["community-context", "confirmDescription"],
  ["community-size", "confirmSize"],
]);

function hasNonEmptyId(ids: readonly string[] | undefined): boolean {
  return (ids ?? []).some((id) => id.length > 0);
}

export function isCommunityNameStepBlocked(
  step: CreateFlowStep | null | undefined,
  title: string | undefined,
): boolean {
  if (step !== "community-name") return false;
  return typeof title !== "string" || title.trim().length === 0;
}

export function isCommunityStructureStepBlocked(
  step: CreateFlowStep | null | undefined,
  selectedOrganizationTypeIds: readonly string[] | undefined,
  selectedMaturityIds: readonly string[] | undefined,
): boolean {
  if (step !== "community-structure") return false;
  const mainKind = (selectedOrganizationTypeIds ?? []).find((id) => id.length > 0);
  return !mainKind || !hasNonEmptyId(selectedMaturityIds);
}

export function isCommunitySizeStepBlocked(
  step: CreateFlowStep | null | undefined,
  selectedCommunitySizeIds: readonly string[] | undefined,
): boolean {
  if (step !== "community-size") return false;
  return !hasNonEmptyId(selectedCommunitySizeIds);
}

export function isCommunityContextStepBlocked(
  step: CreateFlowStep | null | undefined,
  communityContext: string | undefined,
  communityLocation: string | undefined,
): boolean {
  if (step !== "community-context") return false;
  const description =
    typeof communityContext === "string" ? communityContext : "";
  const location =
    typeof communityLocation === "string" ? communityLocation : "";
  return (
    description.length > CREATE_FLOW_DESCRIPTION_MAX_CHARS ||
    location.length > CREATE_FLOW_CITY_MAX_CHARS
  );
}

const FINAL_REVIEW_BLOCK_NAMES: FinalReviewCategoryNames = {
  values: "values",
  communication: "communication",
  membership: "membership",
  decisions: "decisions",
  conflict: "conflict",
};

const FINAL_REVIEW_REQUIRED_GROUPS: readonly DeckId[] = [
  "communication",
  "membership",
  "decisionApproaches",
  "conflictManagement",
] as const;

function questionsWithoutCard(
  rows: ReturnType<typeof buildFinalReviewCategoryRowsDetailed>,
): DeckId[] {
  return FINAL_REVIEW_REQUIRED_GROUPS.filter(
    (groupKey) =>
      !rows.find((row) => row.groupKey === groupKey)?.entries.length,
  );
}

/**
 * The line beside Confirm on a deck and beside Continue on final review, or
 * `undefined` on a step that never has one.
 */
export function createFlowFooterMessage(
  step: CreateFlowStep | null | undefined,
  state: CreateFlowState,
  copy: MissingPartsCopy,
): { message: string; shortMessage: string } | undefined {
  if (step === "final-review") {
    const empty = questionsWithoutCard(
      buildFinalReviewCategoryRowsDetailed(state, FINAL_REVIEW_BLOCK_NAMES),
    );
    return {
      message: emptyQuestionsSentence(empty, copy),
      shortMessage: emptyQuestionsSentence(empty, copy, { short: true }),
    };
  }
  const confirm = step && CUSTOM_RULE_CONFIRM_FOOTER_STEP_BY_STEP.get(step);
  const deck = confirm && methodCardFacetSectionForConfirmStep(confirm.step);
  if (!deck) return undefined;
  const cardIds = confirm.selectionIds(state);
  const { decisionApproachDetailsById: decisionDetailsById } = state;
  return {
    message: missingPartsSentence(deck, cardIds, copy, { decisionDetailsById }),
    shortMessage: missingPartsSentence(deck, cardIds, copy, {
      short: true,
      decisionDetailsById,
    }),
  };
}

/**
 * Continue on final review waits for a community name, at least one card on
 * each of the four questions, every picked card's words, and every picked
 * value's meaning. Skipped values and missing signals do not block.
 */
export function isFinalReviewContinueBlocked(state: CreateFlowState): boolean {
  const title = typeof state.title === "string" ? state.title.trim() : "";
  if (title.length === 0) return true;
  const rows = buildFinalReviewCategoryRowsDetailed(
    state,
    FINAL_REVIEW_BLOCK_NAMES,
  );
  if (questionsWithoutCard(rows).length > 0) return true;
  return rows.some((row) =>
    row.entries.some((entry) =>
      finalReviewChipBlocksContinue(state, entry.groupKey, entry.overrideKey),
    ),
  );
}

/**
 * Resolve the localized label for the default "next-step" footer button.
 * Returns the per-step override when one is registered, otherwise
 * `footer.next`. Caller still owns the `final-review` / `edit-rule` special case.
 */
export function getDefaultFooterLabel(
  step: CreateFlowStep | null | undefined,
  footer: FooterMessages,
): string {
  if (step == null) return footer.next;
  const key = DEFAULT_FOOTER_LABEL_BY_STEP.get(step);
  return key != null ? footer[key] : footer.next;
}
