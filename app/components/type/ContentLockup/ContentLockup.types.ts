import type { ReactNode } from "react";

export type ContentLockupVariantValue =
  | "hero"
  | "feature"
  | "learn"
  | "about"
  | "book"
  | "ask"
  | "ask-inverse"
  | "modal"
  | "login";

export type ContentLockupAlignmentValue = "center" | "left";

export type ContentLockupHeadingLevel = "h1" | "h2";

export interface ContentLockupProps {
  title?: string;
  subtitle?: string;
  description?: string;
  ctaText?: string;
  ctaHref?: string;
  buttonClassName?: string;
  /**
   * Content lockup variant.
   */
  variant?: ContentLockupVariantValue;
  linkText?: string;
  linkHref?: string;
  /**
   * Feature lockup: put `linkText` in the subtitle paragraph instead of
   * a separate line under it.
   */
  linkInline?: boolean;
  /**
   * Text alignment.
   */
  alignment?: ContentLockupAlignmentValue;
  /**
   * Optional id to attach to the primary title heading.
   * Useful when a parent section uses aria-labelledby.
   */
  titleId?: string;
  /** Replaces the default title string when inline title markup is required. */
  titleContent?: ReactNode;
  /**
   * Heading tag for the title. FeatureGrid and AskOrganizer use `h2` so each
   * page keeps a single `h1`.
   * @default "h1"
   */
  headingLevel?: ContentLockupHeadingLevel;
}

export interface VariantStyle {
  container: string;
  textContainer: string;
  titleGroup: string;
  titleContainer: string;
  title: string;
  subtitle: string;
  description?: string;
  shape: string;
}

export interface ContentLockupViewProps {
  title?: string;
  subtitle?: string;
  description?: string;
  ctaText?: string;
  ctaHref?: string;
  buttonClassName: string;
  variant:
    | "hero"
    | "feature"
    | "learn"
    | "about"
    | "book"
    | "ask"
    | "ask-inverse"
    | "modal"
    | "login";
  linkText?: string;
  linkHref?: string;
  linkInline: boolean;
  alignment: "center" | "left";
  titleId?: string;
  titleContent?: ReactNode;
  headingLevel: ContentLockupHeadingLevel;
  styles: VariantStyle;
}
