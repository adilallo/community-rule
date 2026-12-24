import type { ReactNode } from "react";
import type {
  ContentLockupPaletteValue,
  ContentLockupSizeValue,
  ContentLockupVariantValue,
} from "../../../../lib/propNormalization";

export type ContentLockupAlignmentValue = "center" | "left";

export type ContentLockupHeadingLevel = "h1" | "h2" | "h3";

export interface ContentLockupProps {
  title?: string;
  subtitle?: string;
  description?: string;
  /**
   * Figma `Size`. Add `md:content-lockup-m` and the like to `className` to
   * change size at a breakpoint. Read only when `variant` is not set.
   * @default "M"
   */
  size?: ContentLockupSizeValue;
  /**
   * Figma `Palette`: `default` for dark surfaces, `inverse` for light ones.
   * @default "default"
   */
  palette?: ContentLockupPaletteValue;
  /** Icon above the title, 32, 40 or 48 square by size. */
  icon?: ReactNode;
  /** Buttons under the text. */
  buttons?: ReactNode;
  /** The look of one page section, in place of `size`. */
  variant?: ContentLockupVariantValue;
  linkText?: string;
  linkHref?: string;
  /**
   * Put `linkText` at the end of the subtitle instead of on a line under it.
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
  className?: string;
}

export interface VariantStyle {
  container: string;
  textContainer: string;
  titleGroup: string;
  titleContainer: string;
  title: string;
  subtitle: string;
  description?: string;
  shape?: string;
}

export interface ContentLockupViewProps extends Omit<
  ContentLockupProps,
  "size" | "palette"
> {
  linkInline: boolean;
  alignment: ContentLockupAlignmentValue;
  headingLevel: ContentLockupHeadingLevel;
  className: string;
  iconClassName: string;
  linkClassName: string;
  styles: VariantStyle;
}
