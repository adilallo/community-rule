"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Rule from "../../../../components/cards/Rule";
import Button from "../../../../components/buttons/Button";
import InlineTextButton from "../../../../components/buttons/InlineTextButton";
import { useMessages, useTranslation } from "../../../../contexts/MessagesContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCommunityAvatarDisplayUrl } from "../../hooks/useCommunityAvatarDisplayUrl";
import { useCreateFlowLgUp } from "../../hooks/useCreateFlowLgUp";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import {
  CREATE_FLOW_MD_UP_GRID_CELL_CLASS,
  CREATE_FLOW_TWO_COLUMN_MAX_WIDTH_CLASS,
} from "../../components/createFlowLayoutTokens";
import {
  getAssetPath,
  vectorMarkPath,
} from "../../../../../lib/assetUtils";
import { CREATE_ROUTES, createFlowStepPath } from "../../utils/createFlowPaths";
import { CREATE_FLOW_REVIEW_RETURN_QUERY_KEY } from "../../utils/flowSteps";
import type { CreateFlowStep } from "../../types";
import { tickedSetupTraitIds } from "../../../../../lib/create/setupTraits";

function firstId(ids: readonly string[] | undefined): string | undefined {
  return ids?.find((id) => id.length > 0);
}

function chipLabel(
  id: string | undefined,
  rows: readonly { id: string; label: string }[] | undefined,
  snapshots: readonly { id: string; label: string }[] | undefined,
): string | undefined {
  if (!id) return undefined;
  const fromSnap = snapshots?.find((row) => row.id === id)?.label.trim();
  if (fromSnap) return fromSnap;
  return rows?.find((row) => row.id === id)?.label;
}

function reviewSizeValue(
  id: string | undefined,
  sizes: readonly { id: string; label: string }[],
  peopleTemplate: string,
): string | undefined {
  if (!id) return undefined;
  const row = sizes.find((item) => item.id === id);
  if (!row) return undefined;
  if (id === "oneMember") return row.label;
  return peopleTemplate.replace("{label}", row.label);
}

function CommunityReviewAnswerRow({
  label,
  value,
  editLabel,
  editAria,
  onEdit,
}: {
  label: string;
  value: string;
  editLabel: string;
  editAria: string;
  onEdit: () => void;
}) {
  return (
    <div className="flex w-full items-start justify-between gap-[var(--space-400)] py-[var(--space-300)]">
      <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-100)]">
        <p className="text-small-label text-[color:var(--color-content-default-secondary)]">
          {label}
        </p>
        <p className="text-medium-paragraph text-[color:var(--color-content-default-primary)]">
          {value}
        </p>
      </div>
      <InlineTextButton onClick={onEdit} ariaLabel={editAria}>
        {editLabel}
      </InlineTextButton>
    </div>
  );
}

/** Create Community review — Figma `19706:12135` (`/create/review`; two columns from `lg:`; column caps in `createFlowLayoutTokens`). */
export function CommunityReviewScreen() {
  const router = useRouter();
  const lgUp = useCreateFlowLgUp();
  const messages = useMessages();
  const t = useTranslation("create.community.review");
  const { state } = useCreateFlow();
  /**
   * Server layout has an empty context; the client layout may already hold a
   * named draft. Defer empty-vs-congrats until after mount so the first paint
   * matches SSR (`null`) instead of swapping HeaderLockup titles.
   */
  const [reviewReady, setReviewReady] = useState(false);
  useEffect(() => {
    setReviewReady(true);
  }, []);

  /**
   * Leftover pin from an older draft: bounce off community review onto the
   * template path. Customize walks the decks; Use without changes opens
   * name, then description and photo. The pin stays so decks skip the engine.
   *
   * Ref guard covers React 18 StrictMode's double-mount in dev so we don't
   * fire `router.replace` twice on the same transition.
   */
  const firedRedirectRef = useRef(false);
  useEffect(() => {
    if (firedRedirectRef.current) return;
    const pending = state.pendingTemplateAction;
    if (!pending) return;
    firedRedirectRef.current = true;
    router.replace(
      createFlowStepPath(
        pending.mode === "customize" ? "core-values" : "community-name",
      ),
    );
  }, [router, state.pendingTemplateAction]);

  const cardTitle =
    typeof state.title === "string" && state.title.trim().length > 0
      ? state.title.trim()
      : "";
  /**
   * No placeholder fallback: if the user skipped `community-context`, leave
   * the card description off rather than render sample copy as real user data.
   */
  const cardDescription =
    typeof state.communityContext === "string" &&
    state.communityContext.trim().length > 0
      ? state.communityContext.trim()
      : undefined;

  const avatarUrl = useCommunityAvatarDisplayUrl(state.communityAvatarUrl);

  const structure = messages.create.community.communityStructure;
  const sizes = messages.create.community.communitySize.communitySizes;
  const setupQuestions = messages.create.community.setupQuestions.questions;
  const nameValue =
    typeof state.title === "string" && state.title.trim().length > 0
      ? state.title.trim()
      : t("rows.notAnswered");
  const descriptionValue =
    typeof state.communityContext === "string" &&
    state.communityContext.trim().length > 0
      ? state.communityContext.trim()
      : t("rows.notAnswered");
  const placeValue =
    typeof state.communityLocation === "string" &&
    state.communityLocation.trim().length > 0
      ? state.communityLocation.trim()
      : t("rows.notAnswered");
  const kindValue =
    chipLabel(
      firstId(state.selectedOrganizationTypeIds),
      structure.organizationTypes,
      state.communityStructureChipSnapshots?.organizationTypes,
    ) ?? t("rows.notAnswered");
  const otherKindIds = (state.selectedOrganizationTypeIds ?? []).slice(1);
  const otherKindValue =
    otherKindIds
      .map(
        (id) =>
          chipLabel(
            id,
            structure.organizationTypes,
            state.communityStructureChipSnapshots?.otherOrganizationTypes,
          ) ?? chipLabel(id, structure.organizationTypes, undefined),
      )
      .filter((label): label is string => Boolean(label))
      .join(", ") || t("rows.notAnswered");
  const scaleValue =
    (state.selectedScaleIds ?? [])
      .map(
        (id) =>
          chipLabel(
            id,
            structure.scaleOptions,
            state.communityStructureChipSnapshots?.scale,
          ),
      )
      .filter((label): label is string => Boolean(label))
      .join(", ") || t("rows.notAnswered");
  const sizeValue =
    reviewSizeValue(
      firstId(state.selectedCommunitySizeIds),
      sizes,
      t("rows.sizePeople"),
    ) ?? t("rows.notAnswered");
  const maturityValue =
    chipLabel(
      firstId(state.selectedMaturityIds),
      structure.maturityOptions,
      state.communityStructureChipSnapshots?.maturity,
    ) ?? t("rows.notAnswered");
  const tickedSetup = new Set<string>(tickedSetupTraitIds(state.setupTraits));
  const setupValue =
    setupQuestions
      .filter((question) => tickedSetup.has(question.id))
      .map((question) => question.label)
      .join("; ") || t("rows.notAnswered");

  const goEdit = (step: CreateFlowStep) => {
    router.push(
      createFlowStepPath(step, {
        [CREATE_FLOW_REVIEW_RETURN_QUERY_KEY]: "review",
      }),
    );
  };

  if (state.pendingTemplateAction || !reviewReady) {
    return null;
  }

  if (!cardTitle) {
    return (
      <CreateFlowStepShell
        variant="centeredNarrow"
        contentTopBelowMd="space-1400"
      >
        <div
          className={`flex flex-col items-start gap-6 ${CREATE_FLOW_MD_UP_GRID_CELL_CLASS}`}
        >
          <CreateFlowHeaderLockup
            title={t("empty.title")}
            description={t("empty.description")}
          />
          <Button
            buttonType="filled"
            palette="default"
            size="xsmall"
            href={CREATE_ROUTES.createFirstStep}
          >
            {t("empty.startLabel")}
          </Button>
        </div>
      </CreateFlowStepShell>
    );
  }

  return (
    <CreateFlowStepShell
      variant="wideGridLoosePadding"
      contentTopBelowMd="space-1400"
    >
      <div
        className={`flex w-full min-w-0 flex-col items-center gap-6 lg:mx-auto lg:w-full lg:grid lg:grid-cols-2 lg:items-center lg:justify-items-center lg:gap-x-[var(--space-1200)] lg:gap-y-6 ${CREATE_FLOW_TWO_COLUMN_MAX_WIDTH_CLASS}`}
      >
        <div
          className={`flex flex-col justify-center lg:min-h-[212px] ${CREATE_FLOW_MD_UP_GRID_CELL_CLASS}`}
        >
          <CreateFlowHeaderLockup
            title={t("header.title")}
            description={t("header.description")}
          />
        </div>
        <div className={`flex flex-col ${CREATE_FLOW_MD_UP_GRID_CELL_CLASS}`}>
          <Rule
            title={cardTitle}
            description={cardDescription}
            size={lgUp ? "L" : "M"}
            expanded={false}
            backgroundColor="bg-[var(--color-teal-teal50,#c9fef9)]"
            logoUrl={
              avatarUrl ?? getAssetPath(vectorMarkPath("mutual-aid"))
            }
            logoAlt={cardTitle}
            className="rounded-[24px]"
          />
          <div className="mt-[var(--space-600)] flex w-full flex-col divide-y divide-[var(--color-border-default-secondary)]">
            <CommunityReviewAnswerRow
              label={t("rows.name")}
              value={nameValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace("{row}", t("rows.name"))}
              onEdit={() => goEdit("community-name")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.description")}
              value={descriptionValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace(
                "{row}",
                t("rows.description"),
              )}
              onEdit={() => goEdit("community-context")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.place")}
              value={placeValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace("{row}", t("rows.place"))}
              onEdit={() => goEdit("community-context")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.kind")}
              value={kindValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace("{row}", t("rows.kind"))}
              onEdit={() => goEdit("community-structure")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.otherKind")}
              value={otherKindValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace(
                "{row}",
                t("rows.otherKind"),
              )}
              onEdit={() => goEdit("community-structure")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.scale")}
              value={scaleValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace("{row}", t("rows.scale"))}
              onEdit={() => goEdit("community-structure")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.size")}
              value={sizeValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace("{row}", t("rows.size"))}
              onEdit={() => goEdit("community-size")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.maturity")}
              value={maturityValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace(
                "{row}",
                t("rows.maturity"),
              )}
              onEdit={() => goEdit("community-structure")}
            />
            <CommunityReviewAnswerRow
              label={t("rows.setup")}
              value={setupValue}
              editLabel={t("rows.edit")}
              editAria={t("rows.editAria").replace("{row}", t("rows.setup"))}
              onEdit={() => goEdit("setup-questions")}
            />
          </div>
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
