"use client";

/**
 * Figma: "Card / Rule Preview" (27214:439500)
 */

import Image from "next/image";
import { useMemo, type CSSProperties } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { buildPublishPayload } from "../../../../lib/create/buildPublishPayload";
import { communityInitialsFromTitle } from "../../../../lib/create/communityInitials";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { useCreateFlow } from "../context/CreateFlowContext";
import { useCommunityAvatarDisplayUrl } from "../hooks/useCommunityAvatarDisplayUrl";
import { usePreviewSurfaceColor } from "../hooks/usePreviewSurfaceColor";

const MAX_ENTRIES = 2;

/** `next/image` cannot load blob previews, and asks for uploads without the session. */
const NATIVE_IMAGE_URL =
  /^(blob:|data:|https?:\/\/localhost|\/api\/uploads\/)/;

/** Final review already keeps the color on the draft; this page only reads it. */
const keepNothing = () => {};

export function InviteRulePreview({ className = "" }: { className?: string }) {
  const { state } = useCreateFlow();
  const t = useTranslation("create.reviewAndComplete");
  const logoUrl = useCommunityAvatarDisplayUrl(state.communityAvatarUrl);
  const surfaceColor = usePreviewSurfaceColor(
    logoUrl,
    state.previewSurfaceColor,
    keepNothing,
  );

  const section = useMemo(() => {
    const payload = buildPublishPayload(state);
    if (!payload.ok) return undefined;
    return parsePublishedDocumentForCommunityRuleDisplay(payload.document)[0];
  }, [state]);

  const title = state.title?.trim() || t("finalReview.ruleCardTitleFallback");
  const description = state.communityContext?.trim();
  const logo = logoUrl
    ? {
        src: logoUrl,
        alt: "",
        width: 48,
        height: 48,
        className:
          "size-12 shrink-0 rounded-full bg-[var(--color-gray-000)] object-cover",
      }
    : null;

  return (
    <div
      className={`w-full min-w-0 max-w-[564px] flex-col gap-[var(--space-300)] ${className}`}
    >
      <p className="text-small-label text-[var(--color-content-default-tertiary)]">
        {t("confirmStakeholders.previewCaption")}
      </p>
      <div
        className={`relative flex w-full flex-col gap-[var(--space-300)] overflow-hidden rounded-[var(--radius-400)] bg-[var(--rule-surface)] p-[var(--space-500)] text-[var(--color-content-invert-primary)] ${
          surfaceColor ? "" : "invisible"
        }`}
        style={{ "--rule-surface": surfaceColor } as CSSProperties}
      >
        <div className="flex w-full items-center gap-[var(--space-300)]">
          {logo ? (
            NATIVE_IMAGE_URL.test(logo.src) ? (
              // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
              <img {...logo} />
            ) : (
              // eslint-disable-next-line jsx-a11y/alt-text
              <Image {...logo} />
            )
          ) : (
            <span
              aria-hidden
              className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-default-primary)] text-medium-label text-[var(--color-content-default-primary)]"
            >
              {communityInitialsFromTitle(title)}
            </span>
          )}
          <p className="min-w-0 break-words font-bricolage-grotesque text-x-small-heading">
            {title}
          </p>
        </div>
        {description ? (
          <p className="line-clamp-2 max-w-[490px] break-words text-small-paragraph">
            {description}
          </p>
        ) : null}
        {section ? (
          <div className="flex w-full flex-col gap-[var(--space-300)] border-l border-[var(--color-content-invert-primary)] pl-[var(--space-300)]">
            <p className="text-small-label">{section.categoryName}</p>
            {section.entries.slice(0, MAX_ENTRIES).map((entry) => {
              const text =
                entry.body.trim() ||
                entry.blocks?.find(
                  (block) => block.body.trim() && !block.imageUrl,
                )?.body;
              return (
                <div
                  key={entry.title}
                  className="flex max-w-[490px] flex-col gap-[var(--space-100)]"
                >
                  <p className="break-words text-medium-label">{entry.title}</p>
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
        {section ? (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[72px] bg-gradient-to-t from-[var(--rule-surface)] to-transparent"
          />
        ) : null}
      </div>
    </div>
  );
}
