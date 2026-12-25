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
   * vertical | horizontal — single layout. responsive — horizontal on narrow
   * screens, vertical from `verticalFrom` up; one card, swapped via <picture>.
   */
  variant?: ContentThumbnailTemplateVariantValue;
  /** Where the responsive card turns vertical: md (640px) or lg (1024px). */
  verticalFrom?: "md" | "lg";
  /**
   * fluid — fill parent (Learn grid). fixed — Figma px dimensions (Related Articles).
   */
  sizing?: ContentThumbnailTemplateSizingValue;
  slugOrder?: string[];
  /** Overrides the default `/blog/[slug]` destination. */
  href?: string;
  /** Author and date. Learn hides these until byline dates are approved. */
  showByline?: boolean;
  /** Exact date text for the byline, in place of month and year. */
  dateLabel?: string;
  /** Short pill beside the tag mark, such as "Start here". */
  badge?: string;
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
  verticalFrom: "md" | "lg";
  sizing: ContentThumbnailTemplateSizingValue;
  backgroundImage: string;
  /** Wide-viewport image source for variant="responsive". */
  backgroundImageWide?: string;
  href: string;
  showByline: boolean;
  showLeadingImage: boolean;
  dateLabel?: string;
  badge?: string;
  leadingImageAlt?: string;
  leadingImageSrc?: string;
}
