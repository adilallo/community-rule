import type { BlogPost } from "../../../../lib/content";
import type { ContentContainerSizeValue } from "../../../../lib/propNormalization";

/** `inverse` — blog hero on imagery; `onLight` — marketing pages on default surface. */
export type ContentContainerToneValue = "inverse" | "onLight";

export interface ContentContainerProps {
  post: BlogPost;
  width?: string;
  /**
   * `xs` — catalog thumbnail. `responsive` — article banner (scales through xl).
   * `useCase` — case-study ContentBanner lockup (Figma 365px / medium-display).
   */
  size?: ContentContainerSizeValue;
  /**
   * Text color tokens. Default `inverse` (royal on dark/imagery).
   */
  tone?: ContentContainerToneValue;
  /** When set, replaces the default slug-based thumbnail icon. */
  leadingImageSrc?: string;
  /** Alt text for `leadingImageSrc`; defaults to post title. */
  leadingImageAlt?: string;
  /** When false, omits the icon row above the title. Default true. */
  showLeadingImage?: boolean;
  /** When false, omits author and date. Default true. */
  showByline?: boolean;
  /** Exact date text. Without it the byline shows the post's month and year. */
  dateLabel?: string;
  /** Short pill beside the icon, such as "Start here". */
  badge?: string;
  /** Heading level of the title. Default `h1` for `useCase`, otherwise `h3`. */
  titleTag?: "h1" | "h3";
}

export interface ContentContainerViewProps {
  post: BlogPost;
  width: string;
  size: ContentContainerSizeValue;
  tone: ContentContainerToneValue;
  iconImage: string;
  iconAlt: string;
  showLeadingImage: boolean;
  showByline: boolean;
  containerClasses: string;
  contentGapClasses: string;
  textGapClasses: string;
  titleClasses: string;
  descriptionClasses: string;
  authorClasses: string;
  dateClasses: string;
  formattedDate: string;
  badge?: string;
  titleTag: "h1" | "h3";
  titleId?: string;
}
