import type { BlogPost } from "../../../../lib/content";

export type ContentThumbnailTemplateVariantValue =
  | "vertical"
  | "horizontal"
  | "responsive";

export type ContentThumbnailTemplateSizingValue = "fluid" | "fixed";

export interface ContentThumbnailTemplateProps {
  post: BlogPost;
  className?: string;
  /**
   * vertical | horizontal — single layout. responsive — horizontal below md
   * (640px), vertical from md up (Learn grid); one card, swapped via <picture>.
   */
  variant?: ContentThumbnailTemplateVariantValue;
  /**
   * fluid — fill parent (Learn grid). fixed — Figma px dimensions (Related Articles).
   */
  sizing?: ContentThumbnailTemplateSizingValue;
  slugOrder?: string[];
  /** Overrides the default `/blog/[slug]` destination. */
  href?: string;
  /** Author and date. Learn hides these until byline dates are approved. */
  showByline?: boolean;
  /** Tag mark above the title. Decorative on catalog cards. */
  showLeadingImage?: boolean;
  /** Alt for the tag mark. Empty when the mark repeats the title. */
  leadingImageAlt?: string;
  /** Tag mark source. Falls back to the catalog tag for the post slug. */
  leadingImageSrc?: string;
}

export interface ContentThumbnailTemplateViewProps {
  post: BlogPost;
  className: string;
  variant: ContentThumbnailTemplateVariantValue;
  sizing: ContentThumbnailTemplateSizingValue;
  backgroundImage: string;
  /** Wide-viewport image source for variant="responsive" (≥smd). */
  backgroundImageSmd?: string;
  href: string;
  showByline: boolean;
  showLeadingImage: boolean;
  leadingImageAlt?: string;
  leadingImageSrc?: string;
}
