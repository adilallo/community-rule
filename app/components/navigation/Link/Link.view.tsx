"use client";

import NextLink from "next/link";
import { memo } from "react";
import type { MouseEventHandler } from "react";
import Icon from "../../asset/icon";
import type {
  LinkPaletteValue,
  LinkTypeValue,
  LinkViewProps,
} from "./Link.types";

const FIGMA_ROOT = "21861:21428";

const COLOR: Record<LinkPaletteValue, Record<LinkTypeValue, string>> = {
  default: {
    primary:
      "text-[var(--color-link-primary)] hover:text-[var(--color-link-primary-hover)] focus-visible:text-[var(--color-link-primary-focus)] active:text-[var(--color-link-primary-active)]",
    secondary:
      "text-[var(--color-link-secondary)] hover:text-[var(--color-link-secondary-hover)] focus-visible:text-[var(--color-link-secondary-focus)] active:text-[var(--color-link-secondary-active)]",
  },
  inverse: {
    primary:
      "text-[var(--color-link-invert-primary)] hover:text-[var(--color-link-invert-primary-hover)] focus-visible:text-[var(--color-link-invert-primary-focus)] active:text-[var(--color-link-invert-primary-active)]",
    secondary:
      "text-[var(--color-link-invert-secondary)] hover:text-[var(--color-link-invert-secondary-hover)] focus-visible:text-[var(--color-link-invert-secondary-focus)] active:text-[var(--color-link-invert-secondary-active)]",
  },
};

const FOCUS: Record<LinkPaletteValue, string> = {
  default: "focus-visible:outline-[var(--color-border-link-focus)]",
  inverse: "focus-visible:outline-[var(--color-border-link-invert-focus)]",
};

/** Cards set `--link-*` on themselves to draw smaller links. */
const TYPE =
  "text-[length:var(--link-text,var(--text-large-paragraph))] leading-[var(--link-line,var(--text-large-paragraph--line-height))] [font-weight:var(--link-weight,400)]";

function LinkView({
  children,
  className,
  type,
  variant,
  palette,
  leadingIcon,
  trailingIcon,
  href,
  onClick,
  dataFigmaNode = FIGMA_ROOT,
  prefetch,
  replace,
  scroll,
  rel,
  target,
  id,
  "aria-label": ariaLabel,
  "aria-current": ariaCurrent,
}: LinkViewProps) {
  const rootClass = [
    "group inline-flex w-fit max-w-full shrink-0 cursor-pointer items-center gap-[var(--space-200)] rounded-[var(--radius-200)] text-left",
    "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-solid",
    variant === "default" ? "min-h-8" : "",
    TYPE,
    COLOR[palette][type],
    FOCUS[palette],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {leadingIcon ? <Icon name="add" size={16} /> : null}
      <span
        className={`min-w-0 max-w-full decoration-1 underline-offset-[0.25em] [overflow-wrap:anywhere] ${
          variant === "paragraph"
            ? "underline"
            : "group-hover:underline group-focus-visible:underline group-active:underline"
        }`}
      >
        {children}
      </span>
      {trailingIcon ? <Icon name="add" size={16} /> : null}
    </>
  );

  const shared = {
    className: rootClass,
    "data-figma-node": dataFigmaNode,
    id,
    "aria-label": ariaLabel,
    "aria-current": ariaCurrent,
  };

  if (href) {
    return (
      <NextLink
        {...shared}
        href={href}
        prefetch={prefetch}
        replace={replace}
        scroll={scroll}
        rel={rel}
        target={target}
        onClick={onClick as MouseEventHandler<HTMLAnchorElement> | undefined}
      >
        {content}
      </NextLink>
    );
  }

  return (
    <button
      {...shared}
      type="button"
      onClick={onClick as MouseEventHandler<HTMLButtonElement> | undefined}
    >
      {content}
    </button>
  );
}

LinkView.displayName = "LinkView";

export default memo(LinkView);
