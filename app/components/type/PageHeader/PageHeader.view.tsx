"use client";

import { Fragment, memo } from "react";
import Button from "../../buttons/Button";
import type { PageHeaderViewProps } from "./PageHeader.types";

function PageHeaderView({
  title,
  description,
  ctaText,
  ctaHref,
  headingAlign = "start",
  sectionMinimal = false,
  singleLineTitleFromLg = false,
  titleId,
  className = "",
}: PageHeaderViewProps) {
  const hasCta = Boolean(ctaText?.trim() && ctaHref?.trim());
  const hasDescription = Boolean(description?.trim());
  const isCenter = headingAlign === "center";
  const titleLines = typeof title === "string" ? [title] : title;
  const collapseTitleAtLg =
    singleLineTitleFromLg && titleLines.length > 1;

  const lockupAlign = isCenter
    ? "items-center text-center"
    : "items-start text-[var(--color-content-default-primary)]";
  const h1Align = isCenter ? "text-center" : "";

  const sectionPadding = sectionMinimal
    ? "py-[var(--space-800)] md:py-[var(--space-1400)]"
    : "py-[var(--space-800)] md:py-[var(--space-800)]";

  const titleTypeClasses = sectionMinimal
    ? "font-bricolage-grotesque text-[32px] font-medium leading-[1.1] text-[var(--color-content-default-primary)] md:text-large-display xl:text-x-large-display"
    : "font-bricolage-grotesque text-[32px] font-medium leading-[1.1] text-[var(--color-content-default-primary)] md:text-medium-display lg:text-large-display";

  const sectionFigmaNode =
    sectionMinimal && collapseTitleAtLg
      ? "21004-24825"
      : sectionMinimal
        ? "22085-862431"
        : "21004-22394";

  return (
    <section
      data-figma-node={sectionFigmaNode}
      className={`bg-[var(--color-surface-default-primary)] px-[var(--space-500)] md:px-[var(--space-1800)] ${sectionPadding} ${className}`.trim()}
    >
      <div
        className={`mx-auto flex w-full max-w-[1440px] flex-col gap-[var(--space-600)] ${isCenter ? "items-center" : ""}`}
      >
        <div
          className={`flex w-full flex-col gap-[var(--space-500)] ${lockupAlign}`}
        >
          <h1
            id={titleId}
            className={`${titleTypeClasses} ${h1Align} min-w-0 whitespace-normal break-words${collapseTitleAtLg ? " lg:whitespace-nowrap" : ""}`.trim()}
          >
            {titleLines.length === 1 ? (
              titleLines[0]
            ) : collapseTitleAtLg ? (
              titleLines.map((line, index) => (
                <Fragment key={`${index}-${line}`}>
                  {index > 0 ? (
                    <span className="hidden lg:inline">{" "}</span>
                  ) : null}
                  <span className="block lg:inline">{line}</span>
                </Fragment>
              ))
            ) : (
              titleLines.map((line, index) => (
                <span key={`${index}-${line}`} className="block">
                  {line}
                </span>
              ))
            )}
          </h1>
          {hasDescription ? (
            <p className="text-[18px] font-normal leading-[28px] text-[var(--color-content-default-primary)] lg:text-x-large-label">
              {description}
            </p>
          ) : null}
        </div>
        {hasCta ? (
          <div
            className={`flex ${isCenter ? "justify-center" : "justify-start"}`}
          >
            <Button
              href={ctaHref}
              buttonType="filled"
              palette="inverse"
              size="large"
            >
              {ctaText}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

PageHeaderView.displayName = "PageHeaderView";

export default memo(PageHeaderView);
