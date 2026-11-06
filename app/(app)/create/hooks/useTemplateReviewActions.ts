"use client";

import { useCallback, useMemo, useState } from "react";
import { buildTemplateCustomizePrefill } from "../../../../lib/create/applyTemplatePrefill";
import { loadTemplateReviewBySlug } from "../../../../lib/create/loadTemplateReviewBySlug";
import { methodSectionsPinsForHydratedSelections } from "../../../../lib/create/publishedDocumentToCreateFlowState";
import { stripCustomRuleSelectionFields } from "../../../../lib/create/stripCustomRuleSelectionFields";
import messages from "../../../../messages/en/index";
import type {
  CreateFlowContextValue,
  CreateFlowState,
} from "../types";
import { createFlowStepPath } from "../utils/createFlowPaths";

type AppRouterLike = { push: (_href: string) => void };
type UpdateState = CreateFlowContextValue["updateState"];
type ReplaceStateFn = CreateFlowContextValue["replaceState"];

export type UseTemplateReviewActionsResult = {
  /** True iff the current pathname is a template-review route (locale/basePath tolerant). */
  isTemplateReviewRoute: boolean;
  /** Decoded slug parsed out of the template-review pathname, or null. */
  templateReviewSlug: string | null;
  /** True between the fetch start and resolution for either action. */
  isApplyingTemplate: boolean;
  /** Set when the template fetch failed or the body was malformed. Cleared at the start of each action. */
  templateReviewApplyError: string | null;
  setTemplateReviewApplyError: (_message: string | null) => void;
  /**
   * Customize: apply the template's selections onto state and route to
   * `/create/core-values` (if community name is set) or `/create/informational`
   * with a `pendingTemplateAction` pin so `/create/review` can later replace
   * itself with `/create/core-values`. A named community skips setup
   * questions, so leftover setup answers are dropped and cannot change
   * suggested cards.
   */
  handleCustomize: () => Promise<void>;
  /**
   * Use without changes: scrub any prior customize picks, seed core values +
   * method-card selections from the template body (same id mapping as
   * Customize) so drilling from final-review via + shows selected cards, drop
   * the Values row from `state.sections`. Direct template entry routes to
   * `/create/community-name` with a pin so Next/Back collect only name →
   * description → photo, and drops leftover setup answers along with the
   * other identity fields. In-flow (`?fromFlow=1`, community steps already
   * done) routes to `/create/confirm-stakeholders` and keeps those answers.
   */
  handleUseWithoutChanges: () => Promise<void>;
};

/**
 * Encapsulates the two template-review footer actions (Customize / Use
 * without changes) plus the small amount of state they share (in-flight
 * flag, error banner, parsed slug). Called from `CreateFlowLayoutClient`
 * once; extracting it here keeps the layout shell focused on rendering
 * rather than orchestrating template fetch + state seeding.
 *
 * @example
 * const {
 *   isTemplateReviewRoute,
 *   templateReviewSlug,
 *   isApplyingTemplate,
 *   templateReviewApplyError,
 *   setTemplateReviewApplyError,
 *   handleCustomize,
 *   handleUseWithoutChanges,
 * } = useTemplateReviewActions({
 *   pathname, state, updateState, replaceState, router,
 *   fromCreateWizard, markCreateFlowInteraction,
 * });
 */
export function useTemplateReviewActions({
  pathname,
  state,
  updateState,
  replaceState,
  router,
  fromCreateWizard = false,
  markCreateFlowInteraction,
}: {
  pathname: string | null | undefined;
  state: CreateFlowState;
  updateState: UpdateState;
  replaceState: ReplaceStateFn;
  router: AppRouterLike;
  /**
   * True when this template-review URL was opened from the create wizard
   * (`?fromFlow=1`). Direct catalog / marketing entry is false — a leftover
   * draft title must not count as “community steps already done”.
   */
  fromCreateWizard?: boolean;
  markCreateFlowInteraction: () => void;
}): UseTemplateReviewActionsResult {
  const [isApplyingTemplate, setIsApplyingTemplate] = useState(false);
  const [templateReviewApplyError, setTemplateReviewApplyError] = useState<
    string | null
  >(null);

  const templateReviewSlug = useMemo(() => {
    const m = pathname?.match(/\/create\/review-template\/([^/?#]+)/);
    return m?.[1] ? decodeURIComponent(m[1]) : null;
  }, [pathname]);

  const isTemplateReviewRoute = Boolean(
    pathname?.includes("/create/review-template/"),
  );

  const handleCustomize = useCallback(async () => {
    if (!templateReviewSlug) return;
    markCreateFlowInteraction();
    setTemplateReviewApplyError(null);
    setIsApplyingTemplate(true);
    const loaded = await loadTemplateReviewBySlug(templateReviewSlug);
    setIsApplyingTemplate(false);
    if (loaded.ok === false) {
      setTemplateReviewApplyError(loaded.message);
      return;
    }
    const prefill = buildTemplateCustomizePrefill(
      loaded.template.body,
      templateReviewSlug,
    );
    const pinPatch = methodSectionsPinsForHydratedSelections(prefill);
    const hasCommunityName =
      typeof state.title === "string" && state.title.trim().length > 0;
    updateState({
      ...prefill,
      methodSectionsPinCommitted: {
        ...state.methodSectionsPinCommitted,
        ...pinPatch,
      },
      templateReviewBackSlug: undefined,
      ...(hasCommunityName
        ? { pendingTemplateAction: undefined, setupTraits: undefined }
        : {
            pendingTemplateAction: {
              slug: templateReviewSlug,
              mode: "customize",
            },
          }),
    });
    router.push(
      hasCommunityName
        ? createFlowStepPath("core-values")
        : createFlowStepPath("informational"),
    );
  }, [
    router,
    state.methodSectionsPinCommitted,
    state.title,
    templateReviewSlug,
    updateState,
    markCreateFlowInteraction,
  ]);

  const handleUseWithoutChanges = useCallback(async () => {
    if (!templateReviewSlug) return;
    markCreateFlowInteraction();
    setTemplateReviewApplyError(null);
    setIsApplyingTemplate(true);
    const loaded = await loadTemplateReviewBySlug(templateReviewSlug);
    setIsApplyingTemplate(false);
    if (loaded.ok === false) {
      setTemplateReviewApplyError(loaded.message);
      return;
    }
    const { template } = loaded;
    const doc = template.body;
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
      setTemplateReviewApplyError(
        messages.create.templateReview.errors.applyFailed,
      );
      return;
    }
    const sectionsRaw = (doc as { sections?: unknown }).sections;
    const sections = Array.isArray(sectionsRaw)
      ? (sectionsRaw as Record<string, unknown>[])
      : [];
    if (sections.length === 0) {
      setTemplateReviewApplyError(
        messages.create.templateReview.errors.applyFailed,
      );
      return;
    }

    // Atomic read-modify-write: strip prior custom-rule picks and merge template
    // body in one replaceState so method ids are never lost across React batching
    // (reset + update separately could leave selections undefined in Strict Mode).
    replaceState((prev) => {
      const base = stripCustomRuleSelectionFields(prev);
      const customizePrefill = buildTemplateCustomizePrefill(
        doc,
        templateReviewSlug ?? undefined,
      );
      const hasValuesSeed =
        customizePrefill.selectedCoreValueIds !== undefined;

      const sectionsWithoutValues = hasValuesSeed
        ? sections.filter((s) => {
            const name = (s as { categoryName?: unknown }).categoryName;
            if (typeof name !== "string") return true;
            const key = name.toLowerCase().replace(/[^a-z]+/g, "");
            return key !== "values" && key !== "corevalues";
          })
        : sections;

      const pinPatch =
        methodSectionsPinsForHydratedSelections(customizePrefill);

      const seeded: CreateFlowState = {
        ...base,
        ...(hasValuesSeed
          ? {
              selectedCoreValueIds: customizePrefill.selectedCoreValueIds,
              coreValuesChipsSnapshot:
                customizePrefill.coreValuesChipsSnapshot,
            }
          : {}),
        ...(customizePrefill.selectedCommunicationMethodIds !== undefined
          ? {
              selectedCommunicationMethodIds:
                customizePrefill.selectedCommunicationMethodIds,
            }
          : {}),
        ...(customizePrefill.selectedMembershipMethodIds !== undefined
          ? {
              selectedMembershipMethodIds:
                customizePrefill.selectedMembershipMethodIds,
            }
          : {}),
        ...(customizePrefill.selectedDecisionApproachIds !== undefined
          ? {
              selectedDecisionApproachIds:
                customizePrefill.selectedDecisionApproachIds,
            }
          : {}),
        ...(customizePrefill.selectedConflictManagementIds !== undefined
          ? {
              selectedConflictManagementIds:
                customizePrefill.selectedConflictManagementIds,
            }
          : {}),
        sections: sectionsWithoutValues,
        methodSectionsPinCommitted: pinPatch,
        templateReviewBackSlug: templateReviewSlug,
      };

      if (fromCreateWizard) {
        return {
          ...seeded,
          pendingTemplateAction: undefined,
        };
      }

      return {
        ...seeded,
        title: undefined,
        communityContext: undefined,
        communityAvatarUrl: undefined,
        currentStep: undefined,
        templateReviewEntryFromCreateFlow: undefined,
        setupTraits: undefined,
        pendingTemplateAction: {
          slug: templateReviewSlug,
          mode: "useWithoutChanges",
        },
      };
    });
    router.push(
      fromCreateWizard
        ? createFlowStepPath("confirm-stakeholders")
        : createFlowStepPath("community-name"),
    );
  }, [
    fromCreateWizard,
    markCreateFlowInteraction,
    replaceState,
    router,
    templateReviewSlug,
  ]);

  return {
    isTemplateReviewRoute,
    templateReviewSlug,
    isApplyingTemplate,
    templateReviewApplyError,
    setTemplateReviewApplyError,
    handleCustomize,
    handleUseWithoutChanges,
  };
}
