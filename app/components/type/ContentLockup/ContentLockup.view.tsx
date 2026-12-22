"use client";

import { memo } from "react";
import NextLink from "next/link";
import Button from "../../buttons/Button";
import { contentLockupShapePath, getAssetPath } from "../../../../lib/assetUtils";
import type { ContentLockupViewProps } from "./ContentLockup.types";

function ContentLockupView({
  title,
  subtitle,
  description,
  ctaText,
  ctaHref,
  buttonClassName,
  variant,
  linkText,
  linkHref,
  linkInline,
  alignment,
  titleId,
  titleContent,
  headingLevel,
  styles,
}: ContentLockupViewProps) {
  const TitleTag = headingLevel;

  return (
    <div className={styles.container}>
      {variant === "ask" ||
      variant === "ask-inverse" ||
      variant === "modal" ||
      variant === "login" ? (
        /* Simplified structure for ask, modal, and login variants */
        <div
          className={`${styles.titleGroup} ${
            alignment === "left" || variant === "modal" || variant === "login"
              ? "text-left"
              : "text-center"
          }`}
        >
          <div
            className={`${styles.titleContainer} ${
              alignment === "left" || variant === "modal" || variant === "login"
                ? "justify-start"
                : "justify-center"
            }`}
          >
            {title ? (
              <TitleTag id={titleId} className={styles.title}>
                {title}
              </TitleTag>
            ) : null}
          </div>
          {subtitle ? (
            variant === "ask" || variant === "ask-inverse" ? (
              <p className={styles.subtitle}>{subtitle}</p>
            ) : (
              <h2 className={styles.subtitle}>{subtitle}</h2>
            )
          ) : null}
          {(variant === "modal" || variant === "login") && description && (
            <p className={styles.description}>{description}</p>
          )}
        </div>
      ) : (
        /* Full structure for other variants */
        <div className={styles.textContainer}>
          {/* Title and subtitle group */}
          <div className={styles.titleGroup}>
            {/* Title container */}
            <div className={styles.titleContainer}>
              {titleContent ? (
                <TitleTag
                  id={titleId}
                  className={`${styles.title} ${
                    variant === "hero"
                      ? "flex flex-col items-start"
                      : styles.titleContainer
                  }`}
                >
                  {titleContent}
                </TitleTag>
              ) : title ? (
                <TitleTag id={titleId} className={styles.title}>
                  {title}
                </TitleTag>
              ) : null}
              {variant === "hero" && !titleContent && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- decorative shape SVG */}
                  <img
                    src={getAssetPath(contentLockupShapePath())}
                    alt=""
                    className={styles.shape}
                    role="presentation"
                  />
                </>
              )}
            </div>

            {subtitle ? (
              variant === "feature" ? (
                <p className={styles.subtitle}>
                  {subtitle}
                  {linkInline && linkText && linkHref ? (
                    <>
                      {" "}
                      <NextLink
                        href={linkHref}
                        className="underline decoration-solid [text-underline-position:from-font] text-[var(--color-content-default-primary)] hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-invert-primary)]"
                      >
                        {linkText}
                      </NextLink>
                    </>
                  ) : null}
                </p>
              ) : (
                <h2 className={styles.subtitle}>{subtitle}</h2>
              )
            ) : null}
          </div>

          {/* Description */}
          {description && <p className={styles.description}>{description}</p>}
        </div>
      )}

      {variant === "feature" && linkText && linkHref && !linkInline && (
        <NextLink
          href={linkHref}
          className="w-fit self-start cursor-pointer text-small-paragraph md:text-medium-paragraph text-[var(--color-content-default-primary)] underline decoration-solid [text-underline-position:from-font] hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-invert-primary)]"
        >
          {linkText}
        </NextLink>
      )}

      {/* CTA Button */}
      {ctaText && (
        <div className="flex justify-start">
          {/* Small button for xsm and sm breakpoints */}
          <div className="block md:hidden">
            <Button
              buttonType="filled"
              palette="inverse"
              size="small"
              href={ctaHref}
            >
              {ctaText}
            </Button>
          </div>
          {/* Large button for md and lg breakpoints */}
          <div className="hidden md:block xl:hidden">
            <Button
              buttonType="filled"
              palette="inverse"
              size="large"
              className={buttonClassName}
              href={ctaHref}
            >
              {ctaText}
            </Button>
          </div>
          {/* XLarge button for xl breakpoint */}
          <div className="hidden xl:block">
            <Button
              buttonType="filled"
              palette="inverse"
              size="xlarge"
              href={ctaHref}
            >
              {ctaText}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

ContentLockupView.displayName = "ContentLockupView";

export default memo(ContentLockupView);
