"use client";

import { memo } from "react";
import Image from "next/image";
import QuoteCitationDecor from "./QuoteCitationDecor";
import QuoteDecor from "./QuoteDecor";
import QuoteStatementDecor from "./QuoteStatementDecor";
import type { QuoteBlockViewProps } from "./QuoteBlock.types";

function QuoteBlockView({
  className,
  quote,
  quoteSecondary,
  statementStacked,
  author,
  source,
  quoteId,
  authorId,
  config,
  imageError,
  currentAvatarSrc,
  onImageError,
}: QuoteBlockViewProps) {
  if (config.statementLayout) {
    const statementTextClass =
      "font-bricolage-grotesque text-x-small-heading text-[var(--color-surface-default-tertiary)] md:text-xx-large-heading";

    return (
      <section
        data-figma-node="21967-24638"
        className={`${config.container} ${className}`.trim()}
        aria-labelledby={quoteId}
        role="region"
      >
        <div className="relative box-border flex w-full shrink-0 flex-col items-center justify-center gap-[var(--space-800)] overflow-hidden rounded-[var(--space-500)] bg-[var(--color-surface-invert-brand-primary)] px-[var(--space-600)] py-[var(--space-1800)] md:px-[var(--space-1800)] md:py-[var(--space-2400)]">
          <QuoteStatementDecor />
          <div className="relative z-10 flex w-full min-w-0 shrink-0 flex-col items-center text-center">
            <p
              id={quoteId}
              className={
                statementStacked
                  ? `${statementTextClass} mb-0 flex w-full min-w-0 flex-col gap-[1lh] text-center`
                  : `${statementTextClass} mb-0 flex w-full min-w-0 flex-col gap-9 text-center md:gap-[length:var(--text-xx-large-heading--line-height)] lg:block lg:gap-0`
              }
            >
              <span className={statementStacked ? "block" : "block lg:inline"}>
                {quote}
              </span>
              {quoteSecondary ? (
                <>
                  {statementStacked ? (
                    " "
                  ) : (
                    <span className="hidden lg:inline"> </span>
                  )}
                  <span
                    className={statementStacked ? "block" : "block lg:inline"}
                  >
                    {quoteSecondary}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      data-figma-node={config.figmaNode}
      className={`${config.container} ${className}`.trim()}
      aria-labelledby={quoteId}
      role="region"
    >
      <div
        className={`${config.card} ${config.surface} relative overflow-hidden`}
      >
        {/* DECORATIONS (behind content) */}
        {config.shapes === "citation" ? (
          <QuoteCitationDecor
            className={`pointer-events-none absolute left-0 top-0 size-full ${config.decor}`}
          />
        ) : null}
        {config.shapes === "portrait" && (
          <QuoteDecor
            className={`pointer-events-none absolute left-0 top-0 ${config.decor}`}
          />
        )}

        <div className={`flex flex-col ${config.gap} relative z-10`}>
          <div className={`flex flex-col ${config.avatarGap}`}>
            {config.hasAvatar ? (
              <div className="relative">
                {!imageError ? (
                  <Image
                    src={currentAvatarSrc}
                    alt=""
                    width={64}
                    height={64}
                    className={config.avatar}
                    loading="eager"
                    priority
                    onError={onImageError}
                  />
                ) : (
                  <div
                    className={`flex items-center justify-center bg-[var(--color-gray-300)] rounded-full ${config.avatar} text-[var(--color-gray-600)] font-bold`}
                  >
                    <span className="text-sm md:text-base lg:text-lg xl:text-xl">
                      {author
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
            ) : null}

            <blockquote
              id={quoteId}
              aria-labelledby={authorId}
              className="relative"
            >
              <p
                data-qopen="&ldquo;"
                data-qclose="&rdquo;"
                className={`relative font-bricolage-grotesque font-medium ${config.quote} text-[var(--color-content-invert-primary)] before:absolute before:top-0 before:right-full before:content-[attr(data-qopen)] after:content-[attr(data-qclose)]`}
              >
                {quote}
              </p>
            </blockquote>
          </div>
          <footer className="flex flex-col gap-[var(--space-200)] md:gap-[var(--space-300)] xl:gap-[var(--space-500)]">
            <cite
              id={authorId}
              className="text-medium-label text-[var(--color-content-invert-primary)] not-italic"
            >
              {author}
            </cite>
            {source && (
              <p className="text-medium-label text-[var(--color-content-invert-primary)]">
                {source}
              </p>
            )}
          </footer>
        </div>
      </div>
    </section>
  );
}

QuoteBlockView.displayName = "QuoteBlockView";

export default memo(QuoteBlockView);
