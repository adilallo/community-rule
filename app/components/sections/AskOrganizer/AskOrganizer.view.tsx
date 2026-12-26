"use client";

import ContentLockup from "../../type/ContentLockup";
import Button from "../../buttons/Button";
import { ASK_ORGANIZER_HASH } from "../../../../lib/sharePaths";
import type { AskOrganizerViewProps } from "./AskOrganizer.types";

function AskOrganizerView({
  title,
  subtitle,
  description,
  buttonText,
  ctaAriaLabel,
  className,
  buttonClassName,
  palette,
  labelledBy,
  onContactClick,
}: AskOrganizerViewProps) {
  return (
    <section
      id={ASK_ORGANIZER_HASH}
      className={`page-container scroll-mt-28 py-[var(--space-1000)] md:py-[80px] ${className}`.trim()}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ctaAriaLabel}
      tabIndex={-1}
      data-figma-node="17487-12261"
    >
      <div className="flex w-full min-w-0 flex-col items-center gap-[var(--space-1000)]">
        <ContentLockup
          title={title}
          subtitle={subtitle}
          description={description}
          variant="ask"
          palette={palette}
          titleId={labelledBy}
          headingLevel="h2"
        />
        <Button
          size="small"
          buttonType="filled"
          palette={palette}
          className={`md:button-l xl:button-xl ${buttonClassName}`.trim()}
          onClick={onContactClick}
          ariaLabel={ctaAriaLabel}
          data-testid="ask-organizer-cta"
        >
          {buttonText}
        </Button>
      </div>
    </section>
  );
}

export default AskOrganizerView;
