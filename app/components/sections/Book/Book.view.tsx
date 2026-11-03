"use client";

import { memo } from "react";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";
import Button from "../../buttons/Button";
import ContentLockup from "../../type/ContentLockup";
import type { BookViewProps } from "./Book.types";

/**
 * Figma: "Sections / Book" outer **22135:889706** (1440+: **Content Card Horizontal** 22135:890130): card `max-width` **1280px**, inner padding **scale/048**, gutter **scale/032** (`Content Lockup`: Small/Display 32 lh 1.1 Medium; body X Large / Paragraph **24 lh 32**). Section inset lg **scale/160** / **064** unchanged.
 */
function BookView({
  title,
  description,
  buttonText,
  buttonHref,
  imageSrc,
  imageAlt,
  headingId,
  className = "",
}: BookViewProps) {
  const coverSrc =
    imageSrc ?? getAssetPath(ASSETS.STRUCTURE_BEFORE_CRISIS_COVER);

  return (
    <section
      aria-labelledby={headingId}
      className={`px-[var(--space-200)] py-[var(--space-1800)] md:px-[var(--space-1800)] lg:px-[var(--space-4000)] lg:py-[var(--space-1800)] ${className}`.trim()}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center">
        <div className="flex w-full flex-col items-center gap-[var(--space-800)] rounded-[var(--radius-500)] bg-[var(--color-surface-default-secondary)] p-[var(--space-1200)] shadow-[0_0_48px_rgba(0,0,0,0.1)] md:flex-row md:items-center lg:gap-[var(--space-1000)] lg:p-[var(--space-1800)] xl:mx-auto xl:max-w-[1280px] xl:gap-[var(--space-800)] xl:p-[var(--space-1200)]">
          <div className="relative aspect-[375/580] w-full shrink-0 overflow-hidden rounded-[4px] shadow-[0_0_24px_rgba(0,0,0,0.25)] md:aspect-auto md:h-[495px] md:w-[320px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- marketing cover art */}
            <img
              src={coverSrc}
              alt={imageAlt ?? ""}
              className="size-full object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-400)] lg:gap-[var(--space-600)] xl:gap-[var(--space-500)]">
            <ContentLockup
              variant="book"
              alignment="left"
              titleId={headingId}
              title={title}
              description={description}
            />
            <Button
              buttonType="filled"
              palette="default"
              size="small"
              href={buttonHref}
              className="self-start"
            >
              {buttonText}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

BookView.displayName = "BookView";

export default memo(BookView);
