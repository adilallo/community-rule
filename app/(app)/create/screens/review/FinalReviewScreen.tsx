"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Rule, { type Category } from "../../../../components/cards/Rule";
import Alert from "../../../../components/modals/Alert";
import { TemplateChipDetailModal } from "../../../../components/cards/TemplateReviewCard/TemplateChipDetailModal";
import {
  useMessages,
  useTranslation,
} from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import type { CreateFlowState } from "../../types";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import {
  CREATE_FLOW_REVIEW_RULE_LAYOUT_CLASS,
  CreateFlowLockupCardStepShell,
} from "../../components/CreateFlowLockupCardStepShell";
import {
  buildFinalReviewCategoryRowsDetailed,
  type FinalReviewCategoryNames,
  type FinalReviewCategoryRowDetailed,
} from "../../../../../lib/create/buildFinalReviewCategories";
import {
  finalReviewChipWarningKind,
  finalReviewMissingWordsLabels,
} from "../../../../../lib/create/finalReviewChipWarnings";
import { applyFinalReviewChipEditPatch } from "../../../../../lib/create/applyFinalReviewChipEditPatch";
import type {
  TemplateChipDetail,
  TemplateFacetGroupKey,
} from "../../../../../lib/create/templateReviewMapping";
import {
  FinalReviewChipEditModal,
  type FinalReviewChipEditPatch,
  type FinalReviewChipEditTarget,
} from "../../components/FinalReviewChipEditModal";
import { FinalReviewCommunityContextEditModal } from "../../components/FinalReviewCommunityContextEditModal";
import { FinalReviewEmptySectionsNotice } from "../../components/FinalReviewEmptySectionsNotice";
import { FinalReviewTitleEditModal } from "../../components/FinalReviewTitleEditModal";
import { useCommunityAvatarDisplayUrl } from "../../hooks/useCommunityAvatarDisplayUrl";
import { usePreviewSurfaceColor } from "../../hooks/usePreviewSurfaceColor";
import { useCreateFlowNavigation } from "../../hooks/useCreateFlowNavigation";
import { CREATE_ROUTES } from "../../utils/createFlowPaths";
import { hasBrowserCreateFlowDraft } from "../../utils/createRuleEntry";
import { findCard, useMethodCardEditor } from "../../hooks/useMethodCardEditor";
import { createFlowStepForFacetGroup } from "../../utils/facetGroupToCreateFlowStep";
import { createFlowStateHasProgress } from "../../../../../lib/create/draftHydrationUtils";
import { isPreviewSurfaceColor } from "../../../../../lib/create/previewSurfaceColor";
import {
  isStoredAnonymousDraftNewer,
  readAnonymousCreateFlowStateUntracked,
} from "../../utils/anonymousDraftStorage";
import { missingPartsSentence } from "../../../../../lib/create/missingParts";
import {
  persistDraftPreviewSurfaceColor,
  readDraftPreviewSurfaceColor,
} from "../../utils/resolvePreviewSurfaceFallback";

function bindingArbitrationNeedsSeparateYes(state: CreateFlowState): boolean {
  const membership = state.selectedMembershipMethodIds ?? [];
  const conflict = state.selectedConflictManagementIds ?? [];
  const joinsWithoutAYes =
    membership.includes("open-admission") ||
    membership.includes("membership-by-token");
  return joinsWithoutAYes && conflict.includes("binding-arbitration");
}

function categoryNamesFromMessages(
  categories: readonly { name: string }[],
): FinalReviewCategoryNames {
  const get = (i: number): string =>
    typeof categories[i]?.name === "string" ? categories[i].name : "";
  return {
    values: get(0),
    communication: get(1),
    membership: get(2),
    decisions: get(3),
    conflict: get(4),
  };
}

export function FinalReviewScreen({
  variant = "default",
}: {
  variant?: "default" | "editPublished";
} = {}) {
  const { state, updateState, replaceState, markCreateFlowInteraction } =
    useCreateFlow();
  const router = useRouter();
  const { goToStep } = useCreateFlowNavigation();
  const [openedWithDraft] = useState(() => createFlowStateHasProgress(state));
  const mdUp = useCreateFlowMdUp();
  const t = useTranslation("create.reviewAndComplete.finalReview");
  const m = useMessages();

  /**
   * Checked once, on arrival: Finish clears the draft while this screen is
   * still up. A logged-in person's draft kept on the server still loads from
   * the first step, and opens the step it was left on.
   */
  useEffect(() => {
    if (variant === "editPublished") return;
    if (openedWithDraft || hasBrowserCreateFlowDraft()) return;
    router.replace(CREATE_ROUTES.createFirstStep);
  }, [variant, openedWithDraft, router]);

  /**
   * A chip opens one of three dialogs: a value its own
   * ({@link FinalReviewChipEditModal}), a card the decks' editor
   * ({@link useMethodCardEditor}), and an entry no card or value matches the
   * read-only {@link TemplateChipDetailModal}.
   */
  const { openCard, showRemoved, dialogs } = useMethodCardEditor("review");
  const [activeEditTarget, setActiveEditTarget] =
    useState<FinalReviewChipEditTarget | null>(null);
  const [activeReadOnlyDetail, setActiveReadOnlyDetail] =
    useState<TemplateChipDetail | null>(null);
  const [communityContextModalOpen, setCommunityContextModalOpen] =
    useState(false);
  const [titleModalOpen, setTitleModalOpen] = useState(false);

  const handleSave = useCallback(
    (patch: FinalReviewChipEditPatch) => {
      markCreateFlowInteraction();
      updateState(applyFinalReviewChipEditPatch(state, patch));
    },
    [markCreateFlowInteraction, updateState, state],
  );

  const { categories: finalReviewCategories } = useMemo(() => {
    const copy = m.create.reviewAndComplete.finalReview;
    const names = categoryNamesFromMessages(copy.categories);
    const rowsToRender: readonly FinalReviewCategoryRowDetailed[] =
      buildFinalReviewCategoryRowsDetailed(state, names);

    const lookup = new Map<
      string,
      { target: FinalReviewChipEditTarget | null; readOnly: TemplateChipDetail }
    >();

    const cats: Category[] = rowsToRender.map((row) => {
      const effectiveGroupKey: TemplateFacetGroupKey | null = row.groupKey;
      const reviewReturn =
        variant === "editPublished"
          ? ("edit-rule" as const)
          : ("final-review" as const);
      const isEmpty = row.entries.length === 0;
      const flag =
        isEmpty && effectiveGroupKey && effectiveGroupKey !== "coreValues"
          ? copy.flags.noCard
          : undefined;
      let note = "";
      if (effectiveGroupKey === "coreValues") {
        if (isEmpty) note = copy.flags.noValues;
      } else if (effectiveGroupKey) {
        note = missingPartsSentence(
          effectiveGroupKey,
          row.entries.map((entry) => entry.overrideKey ?? entry.label),
          m.create.customRule.recommendations.missingParts,
          { decisionDetailsById: state.decisionApproachDetailsById },
        );
      }
      const addButtonText =
        effectiveGroupKey === "coreValues" ? copy.addValue : copy.addCard;
      const addButtonAriaLabel =
        effectiveGroupKey === "coreValues"
          ? copy.addValueAria
          : copy.addCardAria.replace("{section}", row.name.toLowerCase());

      const chipOptions = row.entries.map((entry, idx) => {
        const chipId = `${row.name}-${entry.overrideKey ?? idx}`;
        const readOnly: TemplateChipDetail = {
          chipId,
          chipLabel: entry.label,
          categoryName: row.name,
          groupKey: entry.groupKey,
          body: "",
        };
        const target: FinalReviewChipEditTarget | null =
          entry.groupKey && entry.overrideKey
            ? {
                overrideKey: entry.overrideKey,
                chipLabel: entry.label,
              }
            : null;
        lookup.set(chipId, { target, readOnly });
        const warningKind = finalReviewChipWarningKind(
          state,
          entry.groupKey,
          entry.overrideKey,
        );
        return {
          id: chipId,
          label: entry.label,
          state: "selected" as const,
          hasWarning: warningKind != null,
          warningKind: warningKind ?? undefined,
        };
      });
      const signalsFlag =
        effectiveGroupKey === "coreValues" &&
        chipOptions.some((chip) => chip.warningKind === "signals")
          ? copy.noSignalsFlag
          : undefined;
      return {
        name: row.name,
        chipOptions,
        hasAddButton: effectiveGroupKey != null,
        addButtonText,
        addButtonAriaLabel,
        chipAriaMode: "label" as const,
        flag: flag ?? signalsFlag,
        note,
        onChipClick: (_categoryName: string, chipId: string) => {
          const hit = lookup.get(chipId);
          if (!hit) return;
          markCreateFlowInteraction();
          const { groupKey } = hit.readOnly;
          if (!hit.target || !groupKey) {
            setActiveReadOnlyDetail(hit.readOnly);
          } else if (groupKey === "coreValues") {
            setActiveEditTarget(hit.target);
          } else {
            openCard(groupKey, hit.target.overrideKey);
          }
        },
        onAddClick:
          effectiveGroupKey != null
            ? () => {
                markCreateFlowInteraction();
                goToStep(createFlowStepForFacetGroup(effectiveGroupKey), {
                  reviewReturn,
                });
              }
            : undefined,
      };
    });
    return { categories: cats };
  }, [
    m.create.reviewAndComplete.finalReview,
    m.create.customRule.recommendations.missingParts,
    state,
    markCreateFlowInteraction,
    openCard,
    goToStep,
    variant,
  ]);

  const ruleCardTitle = useMemo(() => {
    const raw = typeof state.title === "string" ? state.title.trim() : "";
    return raw.length > 0 ? raw : t("ruleCardTitleFallback");
  }, [state.title, t]);

  /**
   * Match {@link CommunityReviewScreen}: the card body is the free-text
   * `community-context` field only — not `summary`.
   */
  const ruleCardDescription = useMemo(() => {
    const raw =
      typeof state.communityContext === "string"
        ? state.communityContext.trim()
        : "";
    return raw.length > 0 ? raw : undefined;
  }, [state.communityContext]);

  const rawCommunityContextForModal =
    typeof state.communityContext === "string" ? state.communityContext : "";

  const rawTitleForModal = typeof state.title === "string" ? state.title : "";

  const descriptionEmptyHint = t("communityContextEditModal.emptyHint");

  const missingWordsLabels = useMemo(
    () => finalReviewMissingWordsLabels(state),
    [state],
  );

  const avatarUrl = useCommunityAvatarDisplayUrl(state.communityAvatarUrl);
  const storedFallback =
    typeof state.previewSurfaceColor === "string"
      ? state.previewSurfaceColor
      : undefined;
  const persistFallback = useCallback(
    (color: string) => {
      replaceState((prev) => {
        const stored = readAnonymousCreateFlowStateUntracked();
        if (
          isStoredAnonymousDraftNewer() &&
          createFlowStateHasProgress(stored)
        ) {
          return stored;
        }
        const base = createFlowStateHasProgress(prev)
          ? prev
          : createFlowStateHasProgress(stored)
            ? stored
            : prev;
        if (!createFlowStateHasProgress(base)) {
          return prev;
        }
        const result = persistDraftPreviewSurfaceColor(color, base);
        if (result.ok === false && result.reason === "stale") {
          const latest = readAnonymousCreateFlowStateUntracked();
          return createFlowStateHasProgress(latest) ? latest : prev;
        }
        const keep =
          (base.previewSurfaceColor &&
          isPreviewSurfaceColor(base.previewSurfaceColor)
            ? base.previewSurfaceColor
            : undefined) ??
          readDraftPreviewSurfaceColor() ??
          color;
        return base.previewSurfaceColor === keep
          ? base
          : { ...base, previewSurfaceColor: keep };
      });
    },
    [replaceState],
  );
  const surfaceColor = usePreviewSurfaceColor(
    avatarUrl,
    storedFallback,
    persistFallback,
  );

  return (
    <CreateFlowLockupCardStepShell
      lockupTitle={
        variant === "editPublished" ? t("editPublishedTitle") : t("title")
      }
      lockupDescription={
        variant === "editPublished"
          ? t("editPublishedDescription")
          : t("description")
      }
      pinLockup
      hasProgressBar={variant !== "editPublished"}
      notices={
        <>
          {missingWordsLabels.length > 0 ? (
            <Alert
              type="banner"
              status="warning"
              title={t("missingWordsWarning.title")}
              description={t("missingWordsWarning.description").replace(
                "{labels}",
                missingWordsLabels.join(", "),
              )}
              hasTrailingIcon={false}
            />
          ) : null}
          {bindingArbitrationNeedsSeparateYes(state) ? (
            <Alert
              type="banner"
              status="warning"
              title={t("bindingArbitrationWarning.title")}
              description={t("bindingArbitrationWarning.description")}
              hasTrailingIcon={false}
            />
          ) : null}
          {variant === "editPublished" ? null : (
            <FinalReviewEmptySectionsNotice />
          )}
        </>
      }
    >
      <Rule
        title={ruleCardTitle}
        description={ruleCardDescription}
        onTitleClick={() => setTitleModalOpen(true)}
        titleEditAriaLabel={t("titleEditModal.ariaEditTitle").replace(
          "{name}",
          ruleCardTitle,
        )}
        onDescriptionClick={() => setCommunityContextModalOpen(true)}
        descriptionEmptyHint={descriptionEmptyHint}
        descriptionEditAriaLabel={t(
          "communityContextEditModal.ariaEditDescription",
        ).replace("{description}", ruleCardDescription ?? descriptionEmptyHint)}
        size={mdUp ? "L" : "M"}
        expanded={true}
        backgroundColor="bg-transparent"
        surfaceColor={surfaceColor}
        logoUrl={avatarUrl ?? undefined}
        logoAlt={ruleCardTitle}
        communityName={ruleCardTitle}
        categories={finalReviewCategories}
        className={`${CREATE_FLOW_REVIEW_RULE_LAYOUT_CLASS} ${surfaceColor ? "" : "invisible"}`}
      />
      <FinalReviewChipEditModal
        isOpen={activeEditTarget !== null}
        onClose={() => setActiveEditTarget(null)}
        target={activeEditTarget}
        state={state}
        onSave={handleSave}
        replaceState={replaceState}
        onRemoved={(pick) =>
          showRemoved({ ...pick, find: () => findCard("", pick.name) })
        }
        onInteract={markCreateFlowInteraction}
        onEditTargetChange={setActiveEditTarget}
      />
      {dialogs}
      <TemplateChipDetailModal
        isOpen={activeReadOnlyDetail !== null}
        onClose={() => setActiveReadOnlyDetail(null)}
        detail={activeReadOnlyDetail}
      />
      <FinalReviewTitleEditModal
        isOpen={titleModalOpen}
        onClose={() => setTitleModalOpen(false)}
        initialValue={rawTitleForModal}
        onSave={(value) => {
          markCreateFlowInteraction();
          updateState({ title: value });
        }}
      />
      <FinalReviewCommunityContextEditModal
        isOpen={communityContextModalOpen}
        onClose={() => setCommunityContextModalOpen(false)}
        initialValue={rawCommunityContextForModal}
        onSave={(value) => {
          markCreateFlowInteraction();
          updateState({ communityContext: value, summary: value });
        }}
      />
    </CreateFlowLockupCardStepShell>
  );
}
