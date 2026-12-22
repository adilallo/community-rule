"use client";

/**
 * Figma: "Type / ContentLockup" (see registry)
 */

import { memo } from "react";
import ContentLockupView from "./ContentLockup.view";
import type { ContentLockupProps, VariantStyle } from "./ContentLockup.types";

const ContentLockupContainer = memo<ContentLockupProps>(
  ({
    title,
    subtitle,
    description,
    ctaText,
    ctaHref,
    buttonClassName = "",
    variant: variantProp = "hero",
    linkText,
    linkHref,
    alignment: alignmentProp = "center",
    titleId,
    titleContent,
    headingLevel: headingLevelProp = "h1",
  }) => {
    const variant = variantProp;
    const alignment = alignmentProp;
    // Variant-specific styling
    const variantStyles: Record<string, VariantStyle> = {
      hero: {
        container:
          "flex flex-col gap-[var(--space-150)] sm:gap-[var(--space-300)] md:gap-[var(--space-500)] lg:gap-[var(--space-500)] relative z-10",
        textContainer:
          "flex flex-col md:gap-[var(--space-100)] lg:gap-[var(--space-200)] xl:gap-[var(--space-500)]",
        titleGroup: "flex flex-col xl:gap-0",
        titleContainer:
          "flex gap-[var(--space-200)] xl:gap-[var(--space-250)] items-center",
        title:
          "font-bricolage-grotesque font-medium max-sm:text-[32px] max-sm:leading-[110%] sm:text-large-display md:text-medium-display lg:text-x-large-display xl:text-xx-large-display text-[var(--color-content-invert-primary)] [font-variation-settings:'opsz'_14,'wdth'_100]",
        subtitle:
          "font-bricolage-grotesque font-medium max-sm:text-[32px] max-sm:leading-[110%] sm:text-large-display md:text-medium-display lg:text-x-large-display xl:text-xx-large-display text-[var(--color-content-invert-primary)] [font-variation-settings:'opsz'_14,'wdth'_100]",
        description:
          "text-small-paragraph sm:text-large-paragraph lg:text-x-large-paragraph xl:text-xx-large-paragraph text-[var(--color-content-invert-primary)]",
        shape:
          "w-[27.2px] h-[27.2px] md:w-[34px] md:h-[34px] lg:w-[50px] lg:h-[50px]",
      },
      feature: {
        container: "flex flex-col gap-[var(--space-400)] md:gap-[var(--space-500)] relative z-10",
        textContainer: "flex flex-col gap-[var(--space-100)] md:gap-[var(--space-150)]",
        titleGroup: "flex flex-col gap-[var(--space-100)] md:gap-[var(--space-150)]",
        titleContainer: "flex items-center",
        title:
          "font-bricolage-grotesque font-medium text-[18px] leading-[22px] md:text-[length:var(--sizing-600)] md:leading-[32px] text-[var(--color-content-default-primary)]",
        subtitle:
          "text-small-paragraph md:text-medium-paragraph text-[var(--color-content-default-secondary)]",
        description:
          "font-normal text-[16px] leading-[140%] lg:text-[18px] lg:leading-[150%] xl:text-[20px] xl:leading-[160%] text-[var(--color-content-default-secondary)]",
        shape:
          "w-[20px] h-[20px] md:w-[24px] md:h-[24px] lg:w-[28px] lg:h-[28px]",
      },
      about: {
        container:
          "flex flex-col gap-[var(--space-500)] lg:gap-[var(--space-400)] relative z-10",
        textContainer:
          "flex flex-col gap-[var(--space-200)] lg:gap-[var(--space-100)]",
        titleGroup:
          "flex flex-col gap-[var(--space-200)] lg:gap-[var(--space-100)]",
        titleContainer:
          "flex flex-wrap items-center gap-[var(--space-250)] xl:gap-[var(--space-300)]",
        title:
          "font-bricolage-grotesque font-medium text-[32px] leading-[1.1] md:text-large-display xl:text-x-large-display text-[var(--color-content-default-primary,white)]",
        subtitle:
          "font-bricolage-grotesque font-medium text-[32px] leading-[1.1] lg:text-[18px] lg:leading-[22px] xl:text-[32px] xl:leading-[1.1] text-[var(--color-content-default-primary,white)]",
        description:
          "text-x-large-paragraph text-[var(--color-content-default-secondary)] whitespace-pre-line lg:text-small-paragraph xl:text-x-large-paragraph",
        shape:
          "w-[20px] h-[20px] md:w-[28px] md:h-[28px]",
      },
      book: {
        container:
          "flex flex-col gap-[var(--space-400)] lg:gap-[var(--space-500)] relative z-10",
        textContainer:
          "flex flex-col gap-[var(--space-100)] lg:gap-[var(--space-200)]",
        titleGroup: "flex flex-col gap-0",
        titleContainer: "flex flex-wrap items-center gap-[var(--space-200)]",
        title:
          "font-bricolage-grotesque font-medium text-[18px] leading-[22px] lg:text-[length:var(--space-500)] lg:leading-[24px] xl:text-[length:var(--space-800)] xl:leading-[1.1] text-[var(--color-content-default-primary)]",
        subtitle:
          "font-bricolage-grotesque font-medium text-[18px] leading-[22px] lg:text-[length:var(--space-500)] lg:leading-[24px] xl:text-[length:var(--space-800)] xl:leading-[1.1] text-[var(--color-content-default-primary)]",
        description:
          "text-small-paragraph text-[var(--color-content-default-secondary)] whitespace-pre-line lg:text-medium-paragraph xl:text-x-large-paragraph",
        shape:
          "w-[20px] h-[20px] md:w-[28px] md:h-[28px]",
      },
      learn: {
        container:
          "flex flex-col gap-[var(--space-300)] relative z-10 pt-[var(--space-400)] pb-[var(--space-400)] px-[var(--space-500)] sm:pt-[var(--space-1000)] sm:pb-0 md:pt-[var(--space-1400)] md:px-[var(--space-800)] lg:pt-[var(--space-1400)] lg:px-[var(--space-1800)]",
        textContainer:
          "flex flex-col gap-[var(--space-300)] md:gap-[var(--space-400)]",
        titleGroup:
          "flex flex-col gap-[var(--space-300)] md:gap-[var(--space-400)] lg:gap-[var(--space-200)]",
        titleContainer: "flex gap-[var(--space-200)] items-center",
        title:
          "font-bricolage-grotesque font-medium max-md:text-[28px] max-md:leading-[36px] tracking-[0] md:text-medium-display lg:text-large-display text-[var(--color-content-default-primary)]",
        subtitle:
          "font-sans text-medium-paragraph tracking-[0] lg:text-x-large-label text-[var(--color-content-default-primary)]",
        description:
          "font-normal text-[16px] leading-[140%] lg:text-[18px] lg:leading-[150%] xl:text-[20px] xl:leading-[160%] text-[var(--color-content-default-secondary)]",
        shape:
          "w-[20px] h-[20px] md:w-[24px] md:h-[24px] lg:w-[28px] lg:h-[28px]",
      },
      ask: {
        container: "flex flex-col gap-[var(--space-200)] relative z-10",
        textContainer: "flex flex-col gap-[var(--space-200)]",
        titleGroup: "flex flex-col gap-[var(--space-200)]",
        titleContainer: "flex gap-[var(--space-200)] items-center",
        title:
          "font-bricolage-grotesque font-medium text-[32px] leading-[1.1] tracking-[0] md:text-medium-display text-[var(--color-content-default-brand-primary)]",
        subtitle:
          "text-large-paragraph tracking-[0] md:text-x-large-paragraph text-[var(--color-content-default-primary)]",
        shape:
          "w-[16px] h-[16px] md:w-[20px] md:h-[20px] lg:w-[24px] lg:h-[24px]",
      },
      "ask-inverse": {
        container: "flex flex-col gap-[var(--space-200)] relative z-10 w-full",
        textContainer: "flex flex-col gap-[var(--space-200)]",
        titleGroup: "flex flex-col gap-[var(--space-200)] w-full",
        titleContainer: "flex gap-[var(--space-200)] items-center",
        title:
          "font-bricolage-grotesque font-medium text-[32px] leading-[1.1] tracking-[0] md:text-medium-display text-[var(--color-content-invert-primary)]",
        subtitle:
          "text-large-paragraph tracking-[0] md:text-x-large-paragraph text-[var(--color-content-invert-secondary)]",
        shape:
          "w-[16px] h-[16px] md:w-[20px] md:h-[20px] lg:w-[24px] lg:h-[24px]",
      },
      modal: {
        container:
          "flex flex-col gap-[var(--space-200)] items-start justify-center py-[12px] relative w-full",
        textContainer: "flex flex-col gap-[var(--space-200)] w-full",
        titleGroup: "flex flex-col gap-[var(--space-200)] w-full",
        titleContainer: "flex items-center justify-start w-full",
        title:
          "font-bricolage-grotesque text-medium-heading tracking-[0] text-[var(--color-content-default-primary)] text-left",
        subtitle:
          "text-medium-paragraph tracking-[0] text-[var(--color-content-default-tertiary)] text-left",
        description:
          "text-medium-paragraph tracking-[0] text-[var(--color-content-default-tertiary)] text-left",
        shape: "w-[16px] h-[16px]",
      },
      login: {
        container:
          "flex flex-col gap-[var(--space-300)] items-start justify-center relative w-full",
        textContainer: "flex flex-col gap-[var(--space-300)] w-full",
        titleGroup: "flex flex-col gap-[var(--space-300)] w-full",
        titleContainer: "flex items-center justify-start w-full",
        title:
          "font-bricolage-grotesque text-x-large-heading tracking-[0] text-[var(--color-content-default-primary)] text-left",
        subtitle:
          "text-large-paragraph tracking-[0] text-[var(--color-content-default-tertiary)] text-left",
        description:
          "min-w-0 whitespace-normal break-words text-large-paragraph tracking-[0] text-[var(--color-content-default-tertiary)] text-left",
        shape: "w-[16px] h-[16px]",
      },
    };

    const styles = variantStyles[variant] || variantStyles.hero;

    return (
      <ContentLockupView
        title={title}
        subtitle={subtitle}
        description={description}
        ctaText={ctaText}
        ctaHref={ctaHref}
        buttonClassName={buttonClassName}
        variant={variant}
        linkText={linkText}
        linkHref={linkHref}
        alignment={alignment}
        titleId={titleId}
        titleContent={titleContent}
        headingLevel={headingLevelProp}
        styles={styles}
      />
    );
  },
);

ContentLockupContainer.displayName = "ContentLockup";

export default ContentLockupContainer;
