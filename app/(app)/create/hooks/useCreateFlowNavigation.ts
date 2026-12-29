"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo } from "react";
import { CUSTOM_RULE_FACETS } from "../../../../lib/create/customRuleFacets";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import { useCreateFlow } from "../context/CreateFlowContext";
import type { CreateFlowState, CreateFlowStep } from "../types";
import { isCommunityCardStep } from "../utils/communityCardVisit";
import { createFlowStepPath } from "../utils/createFlowPaths";
import {
  type CreateFlowNavigationOptions,
  type CreateFlowReviewReturnTarget,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
  CREATE_FLOW_REVIEW_RETURN_QUERY_KEY,
  buildTemplateReviewHref,
  draftStepToKeep,
  getNextStep,
  getPreviousStep,
  parseCreateFlowScreenFromPathname,
  parseReviewReturnSearchParam,
  resolveCreateFlowBackTarget,
  TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY,
  TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE,
} from "../utils/flowSteps";

type PrefetchKind = NonNullable<
  Parameters<ReturnType<typeof useRouter>["prefetch"]>[1]
>["kind"];

/** Without it Next.js asks only for the route, not for the page. */
const WHOLE_PAGE = { kind: "full" as PrefetchKind };

const isCardStep = (step: CreateFlowStep | null) =>
  CUSTOM_RULE_FACETS.some(
    (facet) => facet.kind === "method" && facet.createFlowStep === step,
  );

/**
 * Options passed to navigation handlers (e.g. for blur before navigate)
 */
const blurActiveElement = (): void => {
  if (
    typeof document !== "undefined" &&
    document.activeElement instanceof HTMLElement
  ) {
    document.activeElement.blur();
  }
};

/**
 * Hook for Create Rule Flow navigation.
 *
 * Resolves the active step from `/create/{screenId}` via
 * {@link parseCreateFlowScreenFromPathname} (flowSteps). Footer Back uses
 * {@link resolveCreateFlowBackTarget}: template **Customize** walks values
 * then the four decks, and Back from `core-values` returns to
 * `/create/review-template/{slug}`. **Use without changes** opens name,
 * description, place, and photo, then `final-review`. Back from name returns
 * to the template; Back from final review returns to the photo screen.
 *
 * Template review footer Back uses {@link buildTemplateReviewHref}’s
 * `?fromFlow=1` marker (and persisted `templateReviewEntryFromCreateFlow`) so
 * users who came from `/create/review` via `/create/templates` return there
 * instead of `/`.
 */
export function useCreateFlowNavigation(
  options?: CreateFlowNavigationOptions,
): {
  currentStep: CreateFlowStep | null;
  goToNextStep: () => void;
  goToPreviousStep: () => void;
  goToStep: (
    _step: CreateFlowStep,
    _navOpts?: { reviewReturn?: CreateFlowReviewReturnTarget },
  ) => void;
  canGoNext: () => boolean;
  canGoBack: () => boolean;
  nextStep: CreateFlowStep | null;
  previousStep: CreateFlowStep | null;
  /** On `/create/review-template/…`, footer Back should go to `/create/review`. */
  templateReviewFooterBackToCreateReview: boolean;
} {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { state, updateState, setStepForDraft } = useCreateFlow();

  const validStep = parseCreateFlowScreenFromPathname(pathname ?? null);
  const draftHasKeys = createFlowStateHasProgress(state);
  const reviewReturn = parseReviewReturnSearchParam(searchParams);
  const isFinishedRulePage =
    reviewReturn === "completed" ||
    reviewReturn === "edit-rule" ||
    searchParams.get(CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY) ===
      CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE;

  /** The step a draft is stored with on this page: its own, or the page's. */
  const stepFor = useCallback(
    (draft: CreateFlowState) => {
      if (
        !validStep ||
        validStep === "completed" ||
        validStep === "edit-rule" ||
        // Another draft shown on a finished Rule's page was never on this step.
        (isFinishedRulePage && !draft.editingPublishedRuleId?.trim())
      ) {
        return draft.currentStep;
      }
      // Left on a step that was opened from the card, it opens on the card.
      if (isCommunityCardStep(validStep) && reviewReturn === "review") {
        return "review";
      }
      return draftStepToKeep(validStep, draft) ?? undefined;
    },
    [validStep, reviewReturn, isFinishedRulePage],
  );
  const savedStep = stepFor(state);

  useLayoutEffect(() => setStepForDraft(stepFor), [stepFor, setStepForDraft]);

  useLayoutEffect(() => {
    if (state.currentStep === savedStep) return;
    // Finish clears the wizard draft while this screen is still mounted.
    // Writing only `currentStep` would resurrect Invite your members.
    if (!draftHasKeys) return;
    updateState({ currentStep: savedStep });
  }, [savedStep, state.currentStep, draftHasKeys, updateState]);

  useLayoutEffect(() => {
    if (!pathname?.includes("/create/review-template/")) return;
    if (
      searchParams.get(TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY) !==
      TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE
    ) {
      return;
    }
    if (state.templateReviewEntryFromCreateFlow === true) return;
    updateState({ templateReviewEntryFromCreateFlow: true });
  }, [
    pathname,
    searchParams,
    state.templateReviewEntryFromCreateFlow,
    updateState,
  ]);

  const templatePathMode = state.pendingTemplateAction?.mode;
  const navigationOptions = useMemo(
    (): CreateFlowNavigationOptions => ({
      skipCommunitySave: options?.skipCommunitySave,
      templatePathMode,
    }),
    [options?.skipCommunitySave, templatePathMode],
  );

  const nextStep = getNextStep(validStep, navigationOptions);
  const previousStep = getPreviousStep(validStep, navigationOptions);

  useEffect(() => {
    if (nextStep && isCardStep(nextStep)) {
      router.prefetch(createFlowStepPath(nextStep), WHOLE_PAGE);
    }
  }, [router, nextStep]);

  const backTarget = useMemo(
    () =>
      resolveCreateFlowBackTarget(
        validStep,
        navigationOptions,
        state.templateReviewBackSlug,
      ),
    [validStep, navigationOptions, state.templateReviewBackSlug],
  );

  const goToNextStep = useCallback(() => {
    blurActiveElement();
    if (nextStep) {
      router.push(`/create/${nextStep}`);
    }
  }, [router, nextStep]);

  const goToPreviousStep = useCallback(() => {
    blurActiveElement();
    if (!backTarget) return;
    if (backTarget.kind === "templateReview") {
      router.push(
        buildTemplateReviewHref(backTarget.slug, {
          fromCreateWizard: state.templateReviewEntryFromCreateFlow === true,
        }),
      );
      return;
    }
    router.push(`/create/${backTarget.step}`);
  }, [router, backTarget, state.templateReviewEntryFromCreateFlow]);

  const templateReviewFooterBackToCreateReview = useMemo(
    () =>
      Boolean(state.templateReviewEntryFromCreateFlow) ||
      (pathname?.includes("/create/review-template/") &&
        searchParams.get(TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY) ===
          TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE),
    [state.templateReviewEntryFromCreateFlow, pathname, searchParams],
  );

  const goToStep = useCallback(
    (
      step: CreateFlowStep,
      navOpts?: { reviewReturn?: CreateFlowReviewReturnTarget },
    ) => {
      blurActiveElement();
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      if (navOpts?.reviewReturn != null) {
        params.set(CREATE_FLOW_REVIEW_RETURN_QUERY_KEY, navOpts.reviewReturn);
      } else {
        params.delete(CREATE_FLOW_REVIEW_RETURN_QUERY_KEY);
      }
      const qs = params.toString();
      router.push(qs.length > 0 ? `/create/${step}?${qs}` : `/create/${step}`);
    },
    [router, searchParams],
  );

  const canGoNext = useCallback(() => nextStep !== null, [nextStep]);
  const canGoBack = useCallback(() => backTarget != null, [backTarget]);

  return {
    currentStep: validStep,
    goToNextStep,
    goToPreviousStep,
    goToStep,
    canGoNext,
    canGoBack,
    nextStep,
    previousStep,
    templateReviewFooterBackToCreateReview,
  };
}
