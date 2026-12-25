import type {
  AlertSizeValue,
  AlertStatusValue,
  AlertTypeValue,
  ButtonTypeValue,
  SizeValue,
} from "../../../../lib/propNormalization";
import type { IconName } from "../../asset/icon/Icon";

export interface AlertProps {
  title: string;
  description?: string;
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
  /** Optional trailing action (Figma “Resend”). */
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export interface AlertViewProps {
  title: string;
  description?: string;
  hasLeadingIcon: boolean;
  hasBodyText: boolean;
  hasTrailingIcon: boolean;
  className: string;
  surfaceClasses: string;
  contentClasses: string;
  actionBesideText: boolean;
  actionLook: {
    buttonType: ButtonTypeValue;
    size: SizeValue;
    className?: string;
  };
  /** Whether an action beside the text may drop under it when space is short. */
  isActionWrapping: boolean;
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
}
