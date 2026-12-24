/**
 * Step definitions and helpers for the Create Rule Flow
 *
 * Single source of truth for step order and navigation helpers.
 * Order matches Figma Create Community then later stages.
 * `community-structure` precedes `community-context` and `community-size` (Figma frame 3 vs 5 swap).
 * `setup-questions` sits after size and before the logo upload.
 */

import type { CreateFlowStep } from "../types";

/**
 * Ordered list of steps in the create rule flow
 */
export const FLOW_STEP_ORDER: readonly CreateFlowStep[] = [
  "informational",
  "community-name",
  "community-structure",
  "community-context",
  "community-size",
  "setup-questions",
  "community-upload",
  "community-save",
  "review",
  "core-values",
  "communication-methods",
  "membership-methods",
  "decision-approaches",
  "conflict-management",
  "final-review",
  "confirm-stakeholders",
  "completed",
] as const;

/**
 * Valid URL segments for `/create/[screenId]` (includes branch-only `edit-rule`).
 * Linear order for navigation remains {@link FLOW_STEP_ORDER}.
 */
export const VALID_STEPS: readonly CreateFlowStep[] = [
  ...FLOW_STEP_ORDER,
  "edit-rule",
] as const;

/**
 * First step in the flow (entry point)
 */
export const FIRST_STEP: CreateFlowStep = FLOW_STEP_ORDER[0];

/** Options for navigation when the email / magic-link save step is not shown (signed-in users). */
export type CreateFlowNavigationOptions = {
  skipCommunitySave?: boolean;
  /**
   * Template path. Skips size, kind, scale, maturity, and setup questions.
   * Customize still walks values and the four decks; identity is collected
   * in the Customize dialog. Use without changes runs name, description,
   * and photo, then jumps to final review (no decks unless + Add opens one).
   */
  templatePathMode?: "customize" | "useWithoutChanges";
};

/**
 * Community questionnaire skipped on both template-path modes.
 * `community-save` stays in Continue order so the template path does not
 * walk the email step, but Exit → Save my progress still opens it.
 */
const TEMPLATE_PATH_COMMUNITY_SKIP = new Set<CreateFlowStep>([
  "informational",
  "community-structure",
  "community-size",
  "setup-questions",
  "community-save",
  "review",
]);

/**
 * Customize collects identity in its dialog, so it also skips name,
 * description, and photo. Use without changes runs those three screens.
 */
const TEMPLATE_PATH_CUSTOMIZE_IDENTITY_SKIP = new Set<CreateFlowStep>([
  "community-name",
  "community-context",
  "community-upload",
]);

/** Use without changes does not run values or the four decks unless + Add opens one. */
const TEMPLATE_PATH_DECK_SKIP = new Set<CreateFlowStep>([
  "core-values",
  "communication-methods",
  "membership-methods",
  "decision-approaches",
  "conflict-management",
]);

function isTemplatePathSkippedCommunityStep(
  step: CreateFlowStep,
  mode: NonNullable<CreateFlowNavigationOptions["templatePathMode"]>,
): boolean {
  if (TEMPLATE_PATH_COMMUNITY_SKIP.has(step)) return true;
  return (
    mode === "customize" && TEMPLATE_PATH_CUSTOMIZE_IDENTITY_SKIP.has(step)
  );
}

function shouldSkipStep(
  step: CreateFlowStep,
  options?: CreateFlowNavigationOptions,
): boolean {
  if (options?.skipCommunitySave && step === "community-save") return true;
  if (!options?.templatePathMode) return false;
  if (isTemplatePathSkippedCommunityStep(step, options.templatePathMode)) {
    return true;
  }
  return (
    options.templatePathMode === "useWithoutChanges" &&
    TEMPLATE_PATH_DECK_SKIP.has(step)
  );
}

/**
 * Where to send a template-path draft that reopened on a community setup
 * step. Customize resumes at values; Use without changes resumes at name.
 * Deck steps stay put so final-review + Add can open one. `community-save`
 * stays put so a guest who chose Save my progress can reach the email step.
 */
export function templatePathSkippedCommunityRedirect(
  currentStep: CreateFlowStep | null | undefined,
  mode: CreateFlowNavigationOptions["templatePathMode"],
): CreateFlowStep | null {
  if (!currentStep || !mode) return null;
  if (currentStep === "community-save") return null;
  if (!isTemplatePathSkippedCommunityStep(currentStep, mode)) return null;
  return mode === "customize" ? "core-values" : "community-name";
}

/**
 * Returns the next step in the flow, or null if current is last/invalid
 */
export function getNextStep(
  currentStep: CreateFlowStep | null | undefined,
  options?: CreateFlowNavigationOptions,
): CreateFlowStep | null {
  if (!currentStep) return null;
  let index = FLOW_STEP_ORDER.indexOf(currentStep);
  if (index === -1) return null;
  while (index < FLOW_STEP_ORDER.length - 1) {
    index += 1;
    const next = FLOW_STEP_ORDER[index] as CreateFlowStep;
    if (!shouldSkipStep(next, options)) return next;
  }
  return null;
}

/**
 * Returns the previous step in the flow, or null if current is first/invalid
 */
export function getPreviousStep(
  currentStep: CreateFlowStep | null | undefined,
  options?: CreateFlowNavigationOptions,
): CreateFlowStep | null {
  if (!currentStep) return null;
  let index = FLOW_STEP_ORDER.indexOf(currentStep);
  if (index <= 0) return null;
  while (index > 0) {
    index -= 1;
    const prev = FLOW_STEP_ORDER[index] as CreateFlowStep;
    if (!shouldSkipStep(prev, options)) return prev;
  }
  return null;
}

/**
 * Where the create-flow footer Back action should go. Usually the previous
 * step in {@link FLOW_STEP_ORDER}.
 *
 * Template path:
 * - Customize: Back from `core-values` returns to template review; Back from
 *   `final-review` is the conflict deck.
 * - Use without changes: Back from `community-name` returns to template
 *   review; Back from `final-review` is the photo screen.
 */
export type CreateFlowBackTarget =
  | { kind: "step"; step: CreateFlowStep }
  | { kind: "templateReview"; slug: string };

export function resolveCreateFlowBackTarget(
  currentStep: CreateFlowStep | null | undefined,
  options: CreateFlowNavigationOptions | undefined,
  templateReviewBackSlug: string | undefined | null,
): CreateFlowBackTarget | null {
  const slug =
    typeof templateReviewBackSlug === "string"
      ? templateReviewBackSlug.trim()
      : "";
  const mode = options?.templatePathMode;
  if (slug.length > 0) {
    if (currentStep === "core-values" && mode === "customize") {
      return { kind: "templateReview", slug };
    }
    if (currentStep === "community-name" && mode !== "customize") {
      return { kind: "templateReview", slug };
    }
  }
  const prev = getPreviousStep(currentStep, options);
  return prev != null ? { kind: "step", step: prev } : null;
}

/**
 * Returns the index of the step (0-based), or -1 if invalid
 */
export function getStepIndex(step: CreateFlowStep | null | undefined): number {
  if (!step) return -1;
  return FLOW_STEP_ORDER.indexOf(step);
}

/** First wizard step that offers Save and exit once progress can actually be saved. */
const SAVE_EXIT_FROM_STEP_INDEX = getStepIndex("community-save");

/**
 * Top-nav Save and exit (vs Exit). The header stays Exit until Save your
 * progress is done — a signed-in session. Guests (and session-in-flight)
 * keep Exit, including on completed and edit-rule.
 *
 * @param sessionUser `null` is a guest. `undefined` (session in flight) is
 * treated like a guest so the label does not flash Save and exit.
 */
export function shouldOfferCreateFlowSaveAndExit(
  currentStep: CreateFlowStep | null | undefined,
  sessionUser?: { id: string } | null,
): boolean {
  if (currentStep == null) return false;
  if (!sessionUser) return false;
  if (currentStep === "completed") return false;
  if (currentStep === "edit-rule") return true;
  return getStepIndex(currentStep) >= SAVE_EXIT_FROM_STEP_INDEX;
}

/**
 * Steps where below `lg` the main column scrolls with split layout
 * (`CreateFlowLayoutClient`).
 */
export const CREATE_FLOW_SELECT_SPLIT_SCROLL_STEPS: readonly CreateFlowStep[] = [
  "community-size",
  "setup-questions",
  "community-structure",
  "core-values",
  "decision-approaches",
  "confirm-stakeholders",
] as const;

export function createFlowStepUsesSelectSplitScroll(
  step: CreateFlowStep | null | undefined,
): boolean {
  if (!step) return false;
  return (CREATE_FLOW_SELECT_SPLIT_SCROLL_STEPS as readonly string[]).includes(
    step,
  );
}

/** Card decks: heading above a full-width deck, and the main column scrolls. */
export const CREATE_FLOW_DECK_STEPS: readonly CreateFlowStep[] = [
  "communication-methods",
  "membership-methods",
  "conflict-management",
] as const;

export function createFlowStepUsesDeckLayout(
  step: CreateFlowStep | null | undefined,
): boolean {
  if (!step) return false;
  return (CREATE_FLOW_DECK_STEPS as readonly string[]).includes(step);
}

/**
 * Whether the given string is a valid create flow step
 */
export function isValidStep(
  step: string | null | undefined,
): step is CreateFlowStep {
  return (
    typeof step === "string" &&
    (VALID_STEPS as readonly string[]).includes(step)
  );
}

/** Resume a saved draft on the screen it was left on. */
export function resumeCreateFlowStep(
  state: { currentStep?: CreateFlowStep } | null | undefined,
): CreateFlowStep {
  const step = state?.currentStep;
  if (step && isValidStep(step)) return step;
  return FIRST_STEP;
}

/**
 * Parses `/create/{screenId}` (and optional trailing segments) from pathname.
 * Returns null for non-wizard paths (e.g. `/create/review-template/...`).
 */
export function parseCreateFlowScreenFromPathname(
  pathname: string | null,
): CreateFlowStep | null {
  if (!pathname || pathname.length === 0) return null;
  if (pathname.includes("/create/review-template/")) return null;
  if (isCreateFlowTemplatesPickerPath(pathname)) return null;

  const parts = pathname.split("/").filter(Boolean);
  const createIdx = parts.indexOf("create");
  if (createIdx === -1 || createIdx >= parts.length - 1) return null;

  const segment = parts[createIdx + 1];
  if (segment === "review-template" || segment === "templates") return null;

  return isValidStep(segment) ? segment : null;
}

/**
 * `/create/templates` — in-flow catalog after review “Create from template”.
 * Not a wizard step; layout keeps Back / Save & Exit and does not use
 * marketing `/templates` chrome.
 */
export function isCreateFlowTemplatesPickerPath(
  pathname: string | null | undefined,
): boolean {
  if (!pathname) return false;
  const parts = pathname.split("/").filter(Boolean);
  const createIdx = parts.indexOf("create");
  if (createIdx === -1 || createIdx !== parts.length - 2) return false;
  return parts[createIdx + 1] === "templates";
}

/** Same query as `/create/review-template/…?fromFlow=1` — template was picked in-flow. */
export const TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY = "fromFlow" as const;
export const TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE = "1" as const;

/**
 * Catalog / marketing template preview (`/create/review-template/[slug]`
 * without `?fromFlow=1`). There is nothing to save yet; top-nav Exit should
 * leave immediately. In-flow picks keep the usual save / leave-confirm path.
 */
export function isDirectTemplateReviewEntry(
  pathname: string | null | undefined,
  searchParams?: { get: (name: string) => string | null } | null,
): boolean {
  if (!pathname?.includes("/create/review-template/")) return false;
  return (
    searchParams?.get(TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY) !==
    TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE
  );
}

/** `/create/completed?celebrate=1` — post-publish toast; set only after **initial** POST publish, not PATCH updates. */
export const CREATE_FLOW_COMPLETED_CELEBRATE_QUERY = "celebrate" as const;
export const CREATE_FLOW_COMPLETED_CELEBRATE_VALUE = "1" as const;

/** `/create/{step}?reviewReturn=…` — set when opening a custom-rule step from final-review or edit-rule via + */
export const CREATE_FLOW_REVIEW_RETURN_QUERY_KEY = "reviewReturn" as const;

/**
 * `/create/confirm-stakeholders?manageStakeholders=1` — published-rule invites.
 * Layout hydrates `editingPublishedRuleId` from the last published rule when needed.
 * Typically paired with `reviewReturn=edit-rule` or `reviewReturn=completed`.
 */
export const CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY = "manageStakeholders" as const;
export const CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE = "1" as const;

export type CreateFlowReviewReturnTarget =
  | "final-review"
  | "edit-rule"
  | "review"
  | "completed";

export function parseReviewReturnSearchParam(
  searchParams: { get: (name: string) => string | null } | null | undefined,
): CreateFlowReviewReturnTarget | null {
  if (!searchParams) return null;
  const raw = searchParams.get(CREATE_FLOW_REVIEW_RETURN_QUERY_KEY);
  if (
    raw === "final-review" ||
    raw === "edit-rule" ||
    raw === "review" ||
    raw === "completed"
  ) {
    return raw;
  }
  return null;
}

/**
 * `/create/review-template/{slug}` with optional marker so chrome can send
 * footer Back to `/create/review` instead of marketing home.
 */
export function buildTemplateReviewHref(
  slug: string,
  options?: { fromCreateWizard?: boolean },
): string {
  const path = `/create/review-template/${encodeURIComponent(slug)}`;
  if (options?.fromCreateWizard) {
    return `${path}?${TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY}=${TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE}`;
  }
  return path;
}
