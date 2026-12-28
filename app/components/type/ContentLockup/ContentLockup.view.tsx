"use client";

import { memo } from "react";
import NextLink from "next/link";
import { contentLockupShapePath, getAssetPath } from "../../../../lib/assetUtils";
import type { ContentLockupViewProps } from "./ContentLockup.types";

function ContentLockupView({
  title,
  subtitle,
  description,
  icon,
  buttons,
  variant,
  linkText,
  linkHref,
  linkInline,
  alignment,
  titleId,
  titleContent,
  headingLevel,
  className,
  iconClassName,
  linkClassName,
  styles,
}: ContentLockupViewProps) {
  const TitleTag = headingLevel;
  const link =
    linkText && linkHref ? (
      <NextLink
        href={linkHref}
        className={`${linkClassName} ${linkInline ? "" : "w-fit self-start text-[length:var(--lockup-text)] leading-[var(--lockup-text-line)]"}`.trim()}
      >
        {linkText}
      </NextLink>
    ) : null;

  return (
    <div className={`${styles.container} ${className}`.trim()}>
      {icon ? (
        <div
          className={`size-[var(--lockup-icon)] shrink-0 [&>*]:size-full ${iconClassName}`}
          aria-hidden
        >
          {icon}
        </div>
      ) : null}
      {variant === "ask" || variant === "login" ? (
        <div
          className={`${styles.titleGroup} ${
            alignment === "left" ? "text-left" : "text-center"
          }`}
        >
          <div
            className={`${styles.titleContainer} ${
              alignment === "left" ? "justify-start" : "justify-center"
            }`}
          >
            {title ? (
              <TitleTag id={titleId} className={styles.title}>
                {title}
              </TitleTag>
            ) : null}
          </div>
          {subtitle ? (
            variant === "ask" ? (
              <p
                className={`${styles.subtitle} ${
                  alignment === "left" ? "" : "mx-auto"
                }`.trim()}
              >
                {subtitle}
              </p>
            ) : (
              <h2 className={styles.subtitle}>{subtitle}</h2>
            )
          ) : null}
          {variant === "login" && description ? (
            <p className={styles.description}>{description}</p>
          ) : null}
        </div>
      ) : (
        <div className={styles.textContainer}>
          <div className={styles.titleGroup}>
            <div className={styles.titleContainer}>
              {titleContent ? (
                <TitleTag
                  id={titleId}
                  className={`${styles.title} ${
                    variant === "hero"
                      ? "flex flex-col items-start md:gap-[var(--space-100)] lg:gap-0"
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
              {variant === "hero" && !titleContent ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- decorative shape SVG */}
                  <img
                    src={getAssetPath(contentLockupShapePath())}
                    alt=""
                    className={styles.shape}
                    role="presentation"
                  />
                </>
              ) : null}
            </div>

            {subtitle ? (
              variant === undefined ? (
                <p className={styles.subtitle}>
                  {subtitle}
                  {linkInline && link ? <> {link}</> : null}
                </p>
              ) : variant === "learn" ? (
                <p className={styles.subtitle}>{subtitle}</p>
              ) : (
                <h2 className={styles.subtitle}>{subtitle}</h2>
              )
            ) : null}
          </div>

          {description ? (
            <p className={styles.description}>{description}</p>
          ) : null}
        </div>
      )}

      {variant === undefined && !linkInline ? link : null}
      {buttons ? (
        <div className="flex flex-wrap items-start gap-[var(--space-300)]">
          {buttons}
        </div>
      ) : null}
    </div>
  );
}

ContentLockupView.displayName = "ContentLockupView";

export default memo(ContentLockupView);
