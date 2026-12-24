"use client";

/**
 * Figma: "Type / Content Lockup" (17737-2782). `variant` covers the page
 * sections whose lockup Figma draws outside that component.
 */

import { memo } from "react";
import ContentLockupView from "./ContentLockup.view";
import type { ContentLockupProps, VariantStyle } from "./ContentLockup.types";
import type {
  ContentLockupPaletteValue,
  ContentLockupSizeValue,
  ContentLockupVariantValue,
} from "../../../../lib/propNormalization";

const SIZE_CLASS: Record<ContentLockupSizeValue, string> = {
  S: "content-lockup-s",
  M: "content-lockup-m",
  L: "content-lockup-l",
};

const PALETTE_COLORS: Record<
  ContentLockupPaletteValue,
  { icon: string; title: string; text: string; link: string }
> = {
  default: {
    icon: "text-[color:var(--color-content-default-tertiary)]",
    title: "text-[color:var(--color-content-default-primary)]",
    text: "text-[color:var(--color-content-default-secondary)]",
    link: "text-[color:var(--color-content-default-primary)] focus-visible:shadow-[var(--shadow-focus-default)]",
  },
  inverse: {
    icon: "text-[color:var(--color-content-invert-secondary)]",
    title: "text-[color:var(--color-content-invert-primary)]",
    text: "text-[color:var(--color-content-invert-primary)]",
    link: "text-[color:var(--color-content-invert-primary)] focus-visible:shadow-[var(--shadow-focus-invert)]",
  },
};

const LINK_CLASS =
  "rounded-[var(--radius-100)] underline decoration-solid outline-none [text-underline-position:from-font] hover:opacity-90";

const DISPLAY = "font-bricolage-grotesque font-medium";

const HERO_TITLE = `${DISPLAY} text-small-display md:text-medium-display lg:text-[length:44px]/[52px] lg2:text-large-display text-[color:var(--color-content-invert-primary)]`;

const VARIANT_STYLES: Record<
  Exclude<ContentLockupVariantValue, "ask">,
  VariantStyle
> = {
  hero: {
    container: "relative z-10 flex flex-col",
    textContainer: "flex flex-col md:gap-[var(--space-200)]",
    titleGroup: "flex flex-col",
    titleContainer: "flex items-center gap-[var(--space-200)]",
    title: HERO_TITLE,
    subtitle: HERO_TITLE,
    description:
      "text-small-paragraph md:text-large-paragraph lg:text-x-large-paragraph text-[color:var(--color-content-invert-primary)]",
    shape: "size-[21px] shrink-0 md:size-[33px]",
  },
  about: {
    container: "relative z-10 flex flex-col gap-[var(--space-500)]",
    textContainer: "flex flex-col gap-[var(--space-200)]",
    titleGroup: "flex flex-col gap-[var(--space-200)]",
    titleContainer:
      "flex flex-wrap items-center gap-[var(--space-250)] xl:gap-[var(--space-300)]",
    title: `${DISPLAY} text-small-display md:text-large-display xl:text-x-large-display text-[color:var(--color-content-default-primary)]`,
    subtitle: `${DISPLAY} text-small-display lg:text-xx-small-display xl:text-small-display text-[color:var(--color-content-default-primary)]`,
    description:
      "whitespace-pre-line text-x-large-paragraph lg:text-small-paragraph xl:text-x-large-paragraph text-[color:var(--color-content-default-secondary)]",
  },
  book: {
    container:
      "relative z-10 flex flex-col gap-[var(--space-400)] lg:gap-[var(--space-500)]",
    textContainer:
      "flex flex-col gap-[var(--space-100)] lg:gap-[var(--space-200)]",
    titleGroup: "flex flex-col gap-0",
    titleContainer: "flex flex-wrap items-center gap-[var(--space-200)]",
    title: `${DISPLAY} text-xx-small-display lg:text-x-small-display xl:text-small-display text-[color:var(--color-content-default-primary)]`,
    subtitle: `${DISPLAY} text-xx-small-display lg:text-x-small-display xl:text-small-display text-[color:var(--color-content-default-primary)]`,
    description:
      "whitespace-pre-line text-small-paragraph lg:text-medium-paragraph xl:text-x-large-paragraph text-[color:var(--color-content-default-secondary)]",
  },
  learn: {
    container: "relative z-10 flex flex-col gap-[var(--space-500)]",
    textContainer: "flex flex-col",
    titleGroup: "flex flex-col gap-[var(--space-200)]",
    titleContainer: "flex items-center",
    title:
      "font-bricolage-grotesque text-medium-heading md:text-large-heading lg:text-xx-large-heading text-[color:var(--color-content-default-primary)]",
    subtitle:
      "max-w-[938px] text-small-paragraph md:text-x-large-paragraph text-[color:var(--color-content-default-primary)]",
  },
  login: {
    container: "relative flex w-full flex-col items-start justify-center",
    textContainer: "flex w-full flex-col",
    titleGroup: "flex w-full flex-col gap-[var(--space-300)]",
    titleContainer: "flex w-full items-center",
    title:
      "font-bricolage-grotesque text-x-large-heading text-[color:var(--color-content-default-primary)]",
    subtitle:
      "text-large-paragraph text-[color:var(--color-content-default-tertiary)]",
    description:
      "min-w-0 whitespace-normal break-words text-large-paragraph text-[color:var(--color-content-default-tertiary)]",
  },
};

function askStyles(palette: ContentLockupPaletteValue): VariantStyle {
  const inverse = palette === "inverse";
  return {
    container: "relative z-10 flex w-full flex-col",
    textContainer: "flex flex-col",
    titleGroup: "flex w-full flex-col gap-[var(--space-200)]",
    titleContainer: "flex items-center",
    title: `${DISPLAY} text-small-display md:text-medium-display xl:text-large-display ${
      inverse
        ? "text-[color:var(--color-content-invert-primary)]"
        : "text-[color:var(--color-content-default-brand-primary)]"
    }`,
    subtitle: `text-large-paragraph md:text-x-large-paragraph ${
      inverse
        ? "text-[color:var(--color-content-invert-secondary)]"
        : "text-[color:var(--color-content-default-primary)]"
    }`,
  };
}

function sizeStyles(palette: ContentLockupPaletteValue): VariantStyle {
  const { title, text } = PALETTE_COLORS[palette];
  return {
    container: "relative z-10 flex flex-col gap-[var(--lockup-gap)]",
    textContainer: "flex flex-col gap-[var(--lockup-text-gap)]",
    titleGroup: "flex flex-col gap-[var(--lockup-text-gap)]",
    titleContainer: "flex items-center",
    title: `${DISPLAY} text-[length:var(--lockup-title)] leading-[var(--lockup-title-line)] ${title}`,
    subtitle: `text-[length:var(--lockup-text)] leading-[var(--lockup-text-line)] ${text}`,
    description: `whitespace-pre-line text-[length:var(--lockup-text)] leading-[var(--lockup-text-line)] ${text}`,
  };
}

const ContentLockupContainer = memo<ContentLockupProps>(
  ({
    size = "M",
    palette = "default",
    variant,
    linkInline = false,
    alignment = "center",
    headingLevel = "h1",
    className = "",
    ...rest
  }) => {
    const styles =
      variant === undefined
        ? sizeStyles(palette)
        : variant === "ask"
          ? askStyles(palette)
          : VARIANT_STYLES[variant];

    return (
      <ContentLockupView
        {...rest}
        variant={variant}
        linkInline={linkInline}
        alignment={alignment}
        headingLevel={headingLevel}
        className={`${variant === undefined ? SIZE_CLASS[size] : ""} ${className}`.trim()}
        iconClassName={PALETTE_COLORS[palette].icon}
        linkClassName={`${LINK_CLASS} ${PALETTE_COLORS[palette].link}`}
        styles={styles}
      />
    );
  },
);

ContentLockupContainer.displayName = "ContentLockup";

export default ContentLockupContainer;
