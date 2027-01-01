"use client";

/**
 * Figma: "Card / Rule Preview" (27214:439500)
 */

import { useSearchParams } from "next/navigation";
import { useMemo, type CSSProperties } from "react";
import CommunityLogo from "../../../components/asset/CommunityLogo";
import { useTranslation } from "../../../contexts/MessagesContext";
import { buildPublishPayload } from "../../../../lib/create/buildPublishPayload";
import { readableSurfaceColor } from "../../../../lib/create/previewSurfaceColor";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { useCreateFlow } from "../context/CreateFlowContext";
import { useCommunityAvatarDisplayUrl } from "../hooks/useCommunityAvatarDisplayUrl";
import { usePreviewSurfaceColor } from "../hooks/usePreviewSurfaceColor";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
} from "../utils/flowSteps";

const MAX_ENTRIES = 2;

export function InviteRulePreview({ className = "" }: { className?: string }) {
  const { state } = useCreateFlow();
  const t = useTranslation("create.reviewAndComplete");
  const logoUrl = useCommunityAvatarDisplayUrl(state.communityAvatarUrl);
  const searchParams = useSearchParams();
  // A finished Rule's page can show a draft it was not opened for.
  const isOwnDraft =
    searchParams?.get(CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY) !==
      CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE ||
    Boolean(state.editingPublishedRuleId?.trim());
  const surfaceColor = usePreviewSurfaceColor(
    logoUrl,
    // Final review keeps the color. A draft can get here without it.
    isOwnDraft && !readableSurfaceColor(state.previewSurfaceColor),
  );

  const section = useMemo(() => {
    const payload = buildPublishPayload(state);
    if (!payload.ok) return undefined;
    return parsePublishedDocumentForCommunityRuleDisplay(payload.document)[0];
  }, [state]);

  const title = state.title?.trim() || t("finalReview.ruleCardTitleFallback");
  const description = state.communityContext?.trim();

  return (
    <div
      className={`w-full min-w-0 max-w-[564px] md:max-lg:max-w-none flex-col gap-[var(--space-300)] ${className}`}
    >
      <p className="text-small-label text-[var(--color-content-default-tertiary)]">
        {t("confirmStakeholders.previewCaption")}
      </p>
      <div
        className={`flex w-full flex-col gap-[var(--space-300)] rounded-[var(--radius-400)] bg-[var(--rule-surface)] p-[var(--space-500)] text-[var(--color-content-invert-primary)] ${
          surfaceColor ? "" : "invisible"
        }`}
        style={{ "--rule-surface": surfaceColor } as CSSProperties}
      >
        <div className="flex w-full items-center gap-[var(--space-300)]">
          <CommunityLogo src={logoUrl} name={title} className="size-12" />
          <p className="min-w-0 break-words font-bricolage-grotesque text-x-small-heading">
            {title}
          </p>
        </div>
        {description ? (
          <p className="line-clamp-2 max-w-[490px] break-words text-small-paragraph text-[color:var(--color-content-invert-tertiary)]">
            {description}
          </p>
        ) : null}
        {section ? (
          <div className="flex w-full flex-col gap-[var(--space-300)] border-l border-[var(--color-content-invert-primary)] pl-[var(--space-300)] [mask-image:linear-gradient(to_top,rgb(0_0_0/28%),#000_52px)]">
            <p className="text-medium-label text-[color:var(--color-content-invert-secondary)]">
              {section.categoryName}
            </p>
            {section.entries.slice(0, MAX_ENTRIES).map((entry, index) => {
              const text =
                entry.body.trim() ||
                entry.blocks?.find(
                  (block) => block.body.trim() && !block.imageUrl,
                )?.body;
              return (
                <div
                  key={entry.title}
                  className={`flex max-w-[490px] flex-col gap-[var(--space-100)] ${
                    index > 0 ? "max-md:hidden" : ""
                  }`}
                >
                  <p className="break-words text-small-label">{entry.title}</p>
                  {text ? (
                    <p className="line-clamp-2 break-words text-small-paragraph">
                      {text}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
