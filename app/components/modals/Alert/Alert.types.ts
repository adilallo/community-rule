import type { ReactNode } from "react";
import type {
  AlertSizeValue,
  AlertStatusValue,
  AlertTypeValue,
} from "../../../../lib/propNormalization";
import type { IconName } from "../../asset/icon/Icon";

export interface AlertProps {
  title: string;
  /** Text. A link inside the sentence is a button the caller underlines. */
  description?: ReactNode;
  /**
   * Alert status. `neutral` has an edge and no fill, for light surfaces, and is
   * drawn as a banner only.
   */
  status?: AlertStatusValue;
  /**
   * `toast` runs from one edge of the screen to the other and brings its own
   * page margins, so its row has none. `banner` fills the place it is put in.
   */
  type?: AlertTypeValue;
  /**
   * Figma Size. Left out, a page message is S on phones and M from 640.
   */
  size?: AlertSizeValue;
  /**
   * Whether to show the leading icon (Figma prop).
   * @default true
   */
  hasLeadingIcon?: boolean;
  /** Replaces the icon the status gives. */
  leadingIconName?: IconName;
  /**
   * Whether to show body text/description (Figma prop).
   * @default true
   */
  hasBodyText?: boolean;
  /**
   * Trailing dismiss control (Figma `hasTrailingIcon`).
   * When omitted, defaults to `true` when `onClose` is provided, else `false`.
   */
  hasTrailingIcon?: boolean;
  onClose?: () => void;
  /** Underlined, and in a toast on the right, level with the message (Undo). */
  actionLabel?: string;
  onAction?: () => void;
  /** Makes the action of a `neutral` alert a link, in place of `onAction`. */
  actionHref?: string;
  /**
   * For a message that comes with the page. Screen readers then read it in
   * place instead of announcing it.
   * @default false
   */
  quiet?: boolean;
  className?: string;
}

export interface AlertViewProps {
  title: string;
  description?: ReactNode;
  hasLeadingIcon: boolean;
  hasBodyText: boolean;
  hasTrailingIcon: boolean;
  className: string;
  surfaceClasses: string;
  contentClasses: string;
  actionBesideText: boolean;
  /** An edged button that stays beside the text, in place of underlined words. */
  isActionButton: boolean;
  actionClasses: string;
  titleClasses: string;
  descriptionClasses: string;
  iconName: IconName;
  iconClasses: string;
  closePalette: "default" | "inverse";
  closeIconClasses: string;
  onClose?: () => void;
  closeAlertAriaLabel: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  quiet: boolean;
}
