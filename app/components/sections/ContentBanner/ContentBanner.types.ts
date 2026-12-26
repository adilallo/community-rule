import type { BlogPost } from "../../../../lib/content";
import type { ContentContainerToneValue } from "../../content/ContentContainer/ContentContainer.types";

export type ContentBannerVariant = "article" | "guide" | "useCase";

/** Rule column for `useCase` variant (Figma 22015:42621). */
export interface ContentBannerRulePreview {
  title: string;
  description: string;
  backgroundColor: string;
  iconPath: string;
  /** The logo is a disc, so the white behind it on tablets is one too. */
  iconRound?: boolean;
  /** The logo is white, so it gets no white behind it. */
  iconWhite?: boolean;
  /** When set, the rule preview links to the completed community rule screen. */
  href?: string;
}

export interface ContentBannerProps {
  post: BlogPost;
  /**
   * `article` — blog post hero with thumbnail/banner imagery and metadata.
   * `guide` — static guide pages (Figma ContentBanner on content page template).
   * `useCase` — use case detail: ContentContainer + Rule preview.
   */
  variant?: ContentBannerVariant;
  /** Article / useCase: replaces slug-based thumbnail icon in ContentContainer. */
  leadingImageSrc?: string;
  leadingImageAlt?: string;
  /** `useCase` only: expanded Rule preview in the right column. */
  rulePreview?: ContentBannerRulePreview;
  /** `useCase` only: ContentContainer text tokens (default `onLight`). */
  contentTone?: ContentContainerToneValue;
  /** `guide` only: wide art with its left half empty for the text. */
  artSrc?: string;
  /** `guide` only: the line under the description. */
  updatedLabel?: string;
}

export interface ContentBannerViewProps {
  variant: ContentBannerVariant;
  post: BlogPost;
  leadingImageSrc?: string;
  leadingImageAlt?: string;
  /** Article variant: horizontal thumbnail below lg (`320×225.5`). */
  backgroundImageHorizontal?: string;
  /** Article variant: section banner at md+ (`1920×672`, Figma Section orientation). */
  backgroundImageSection?: string;
  rulePreview?: ContentBannerRulePreview;
  contentTone?: ContentContainerToneValue;
  /** `useCase` only: aria-label for linked rule preview. */
  ruleCardLinkAriaLabel?: string;
  artSrc?: string;
  updatedLabel?: string;
}
