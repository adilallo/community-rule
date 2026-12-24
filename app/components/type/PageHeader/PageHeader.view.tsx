"use client";

import { Fragment, memo } from "react";
import Button from "../../buttons/Button";
import type { PageHeaderViewProps } from "./PageHeader.types";

function PageHeaderView({
  title,
  description,
  ctaText,
  ctaHref,
  actions,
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
    : "py-[var(--space-800)] sm2:max-md:py-[var(--space-1200)] md:py-[var(--space-1400)]";

  const sectionFigmaNode =
    sectionMinimal && collapseTitleAtLg
      ? "21004-24825"
      : sectionMinimal
        ? "22085-862431"
        : "21004-22394";

  return (
    <section
      data-figma-node={sectionFigmaNode}
      className={`bg-[var(--color-surface-default-primary)] page-container ${sectionPadding} ${className}`.trim()}
    >
      <div
        className={`flex w-full flex-col gap-[var(--space-600)] ${isCenter ? "items-center" : ""}`}
      >
        <div
          className={`flex w-full flex-col gap-[var(--space-200)] ${lockupAlign}`}
        >
          <h1
            id={titleId}
            className={`font-bricolage-grotesque text-small-display text-[var(--color-content-default-primary)] md:text-large-display ${h1Align} min-w-0 max-w-full break-words`.trim()}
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
            <p className="font-normal text-large-paragraph text-[var(--color-content-default-primary)] md:text-[24px]/[28px]">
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
              size="large"
            >
              {ctaText}
            </Button>
          </div>
        ) : null}
        {actions}
      </div>
    </section>
  );
}

PageHeaderView.displayName = "PageHeaderView";

export default memo(PageHeaderView);
