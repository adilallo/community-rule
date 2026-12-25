"use client";

import { memo, useState } from "react";
import { ASSETS, getAssetPath } from "../../../../lib/assetUtils";
import { logger } from "../../../../lib/logger";
import QuoteBlockView from "./QuoteBlock.view";
import type {
  QuoteBlockProps,
  QuoteBlockVariantValue,
  VariantConfig,
} from "./QuoteBlock.types";

const PORTRAIT: VariantConfig = {
  figmaNode: "18463-8351",
  container: "md:page-container md:section-space",
  card: "px-[var(--space-500)] py-[var(--space-1800)] md:rounded-[var(--radius-300)] md:px-[var(--space-1200)] lg:rounded-[var(--radius-400)] lg:pl-[120px] lg:pr-[320px] xl:rounded-[20px]",
  surface: "bg-[var(--color-surface-invert-brand-secondary)]",
  decor: "text-[color:var(--color-surface-invert-brand-primary)]",
  gap: "gap-[var(--space-600)] md:gap-[var(--space-1200)] lg:gap-[var(--space-1800)] xl:gap-[105px]",
  avatarGap: "gap-[var(--space-500)] lg:gap-[18px] xl:gap-[var(--space-800)]",
  avatar: "size-[64px] md:size-[120px] lg:size-[150px] xl:size-[200px]",
  quote:
    "text-xx-small-display md:text-small-display lg:text-large-display xl:text-x-large-display",
  author:
    "text-x-small-uppercase md:text-large-uppercase lg:text-x-large-uppercase xl:text-xx-large-uppercase",
  source:
    "text-x-small-uppercase md:text-large-uppercase lg:text-x-large-uppercase xl:text-xx-large-uppercase",
  shapes: "portrait",
  hasAvatar: true,
  quoteIndent: "pl-[0.6em] -indent-[0.6em]",
  isCaps: false,
};

const VARIANTS: Record<QuoteBlockVariantValue, VariantConfig> = {
  standard: PORTRAIT,
  citation: {
    ...PORTRAIT,
    figmaNode: "23983-53436",
    card: PORTRAIT.card.replace(
      "lg:pr-[320px]",
      "lg:pr-[120px] lg2:pr-[320px]",
    ),
    surface: "bg-[#bba3e3]",
    decor: "text-[color:var(--color-surface-invert-brand-lavender)]",
    shapes: "citation",
    hasAvatar: false,
    quoteIndent: "-indent-[0.45em]",
    isCaps: true,
  },
  statement: {
    figmaNode: "21967-24638",
    container:
      "page-container flex flex-col items-center py-[var(--space-1000)] md:py-[80px]",
    card: "",
    surface: "",
    decor: "",
    gap: "",
    avatarGap: "",
    avatar: "",
    quote: "",
    author: "",
    source: "",
    shapes: "none",
    hasAvatar: false,
    quoteIndent: "",
    isCaps: false,
    statementLayout: true,
  },
};

/** Figma: "Section / Quote Block" (18463-8351) `standard` and `citation`; **`statement`** = Section/Quote (22137‑890679; **`lg`** single paragraph **21967‑24638** — About + use cases). */
const QuoteBlockContainer = memo<QuoteBlockProps>(
  ({
    variant: variantProp = "standard",
    className = "",
    quote = "The rules of decision-making must be open and available to everyone, and this can happen only if they are formalized.",
    quoteSecondary,
    statementStacked = false,
    author = "Jo Freeman",
    source = "The Tyranny of Structurelessness",
    avatarSrc = getAssetPath(ASSETS.QUOTE_AVATAR),
    id,
    fallbackAvatarSrc = getAssetPath(ASSETS.QUOTE_AVATAR),
    onError,
  }) => {
    const [imageError, setImageError] = useState(false);

    const config = VARIANTS[variantProp];

    // Use provided ID or generate a stable one based on content
    const baseId =
      id ||
      (variantProp === "statement"
        ? "statement-quote"
        : `quote-${author.toLowerCase().replace(/\s+/g, "-")}`);
    const quoteId = `${baseId}-content`;
    const authorId = `${baseId}-author`;

    const handleImageError = (error: unknown) => {
      logger.warn(
        `QuoteBlock: Failed to load avatar image for ${author}:`,
        error,
      );
      setImageError(true);

      if (onError) {
        onError({
          type: "image_load_error",
          message: `Failed to load avatar for ${author}`,
          author,
          avatarSrc,
          error,
        });
      }
    };

    // Validate required props
    if (variantProp === "statement") {
      if (!quote?.trim() || !quoteSecondary?.trim()) {
        logger.error(
          "QuoteBlock: statement variant requires non-empty quote and quoteSecondary",
        );
        if (onError) {
          onError({
            type: "missing_props",
            message:
              "QuoteBlock statement variant requires quote and quoteSecondary",
            quote: !!(quote?.trim() && quoteSecondary?.trim()),
          });
        }
        return null;
      }
    } else if (!quote || !author) {
      logger.error("QuoteBlock: Missing required props (quote or author)");
      if (onError) {
        onError({
          type: "missing_props",
          message: "QuoteBlock requires quote and author props",
          quote: !!quote,
          author,
        });
      }
      return null; // Don't render if missing required props
    }

    // Determine which avatar to use
    const currentAvatarSrc = imageError ? fallbackAvatarSrc : avatarSrc;

    return (
      <QuoteBlockView
        className={className}
        quote={quote}
        quoteSecondary={quoteSecondary}
        statementStacked={statementStacked}
        author={author}
        source={source}
        quoteId={quoteId}
        authorId={authorId}
        config={config}
        imageError={imageError}
        currentAvatarSrc={currentAvatarSrc}
        onImageError={handleImageError}
      />
    );
  },
);

QuoteBlockContainer.displayName = "QuoteBlock";

export default QuoteBlockContainer;
