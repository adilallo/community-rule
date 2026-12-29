"use client";

import { memo } from "react";
import { SentenceWithList } from "../SentenceWithList";
import type { HeaderLockupViewProps } from "./HeaderLockup.types";

const SIZE_CLASS = {
  L: {
    gap: "gap-[var(--space-200)]",
    title: "text-x-large-heading",
    description: "text-large-paragraph",
  },
  M: {
    gap: "gap-[var(--space-200)]",
    title: "text-medium-heading",
    description: "text-medium-paragraph",
  },
  S: {
    gap: "gap-[var(--space-100)]",
    title: "text-x-small-heading",
    description: "text-small-paragraph",
  },
} as const;

function HeaderLockupView({
  title,
  description,
  justification,
  size,
  palette,
  titleId,
  className,
}: HeaderLockupViewProps) {
  const isLeft = justification === "left";
  const isInverse = palette === "inverse";
  const styles = SIZE_CLASS[size];
  const hasDescription =
    description != null &&
    !(typeof description === "string" && description.length === 0);
  // Rich content can hold block elements, which a paragraph cannot.
  const Description = typeof description === "string" ? "p" : "div";

  return (
    <div
      className={`flex w-full min-w-0 flex-col py-[var(--space-300)] ${styles.gap} ${
        isLeft
          ? "text-left"
          : `text-center ${size === "S" ? "" : "px-[var(--space-400)]"}`
      } ${className}`.trimEnd()}
      data-figma-node="17860-41767"
    >
      <h1
        id={titleId}
        className={`min-w-0 whitespace-pre-wrap font-bricolage-grotesque ${styles.title} ${
          isInverse
            ? "text-[color:var(--color-content-invert-primary)]"
            : "text-[color:var(--color-content-default-primary)]"
        }`}
      >
        <SentenceWithList text={title} />
      </h1>
      {hasDescription ? (
        <Description
          className={`min-w-0 whitespace-pre-wrap ${styles.description} ${
            isLeft && size === "L" ? "measure-large" : ""
          } ${
            isInverse
              ? "text-[color:var(--color-content-invert-tertiary)]"
              : "text-[color:var(--color-content-default-tertiary)]"
          }`}
        >
          {description}
        </Description>
      ) : null}
    </div>
  );
}

HeaderLockupView.displayName = "HeaderLockupView";

export default memo(HeaderLockupView);
