import type { ChipOption } from "../../controls/MultiSelect/MultiSelect.types";
import type { RuleSizeValue } from "../../../../lib/propNormalization";

export interface Category {
  name: string;
  chipOptions: ChipOption[];
  /** Overrides MultiSelect’s “Select {label}” name when chips open a Rule part. */
  chipSelectAriaLabel?: string;
  /** When `false`, hide the row’s + affordance. Default: show when the Rule allows adds. */
  hasAddButton?: boolean;
  /** Label on the add control. Empty string keeps the icon-only circle. */
  addButtonText?: string;
  /** Accessible name for the add control (includes the section). */
  addButtonAriaLabel?: string;
  /**
   * When `label`, chips are named by their label instead of Select/Deselect.
   */
  chipAriaMode?: "toggle" | "label";
  /** Figma Has Flag: a line under the chips, after a warning icon. */
  flag?: string;
  /** The same row without the icon. */
  note?: string;
  onChipClick?: (categoryName: string, chipId: string) => void;
  onAddClick?: (categoryName: string) => void;
  onCustomChipConfirm?: (
    categoryName: string,
    chipId: string,
    value: string,
  ) => void;
  onCustomChipClose?: (categoryName: string, chipId: string) => void;
}

/** Figma Has Bottom Links row (Profile) and Invite Link. */
export interface RuleBottomLink {
  id: string;
  label: string;
  /** Names the card too, where several cards show the same label. */
  ariaLabel?: string;
  href?: string;
  onClick?: () => void;
  /** Ignore clicks while the action is already in flight. */
  disabled?: boolean;
}

export interface RuleProps {
  title: string;
  description?: string;
  /**
   * When set, the description row (or {@link descriptionEmptyHint} when there
   * is no body text) is clickable — caller handles modal / navigation.
   */
  onDescriptionClick?: () => void;
  /**
   * When {@link onDescriptionClick} is set, forwarded to the control’s
   * `aria-label` (keyboard / SR).
   */
  descriptionEditAriaLabel?: string;
  /** Shown when {@link onDescriptionClick} is set and `description` is empty. */
  descriptionEmptyHint?: string;
  /**
   * When set, the title in the card header is clickable — caller handles modal /
   * navigation (e.g. edit published rule).
   */
  onTitleClick?: () => void;
  /** When {@link onTitleClick} is set, forwarded to the control’s `aria-label`. */
  titleEditAriaLabel?: string;
  /**
   * Makes the title a link and leaves the rest of the card inert. For a card
   * that holds other controls, which cannot sit inside a link.
   */
  titleHref?: string;
  icon?: React.ReactNode;
  backgroundColor?: string;
  className?: string;
  onClick?: () => void;
  /**
   * When set, the card is a real link (focusable, Enter, open in a new tab)
   * instead of a click-only `role="button"` surface. Ignored with
   * {@link hasBottomLinks}; use {@link titleHref} there.
   */
  href?: string;
  /** With {@link href}: fetch that page only when the card is reached. */
  prefetchOnReach?: boolean;
  /**
   * Accessible name for a card that is one link or button. Defaults to the
   * visible title. Do not use a “Learn more about … governance pattern” name.
   */
  ariaLabel?: string;
  expanded?: boolean;
  /**
   * Figma: Breakpoint (M or L). For a card that changes size with the page,
   * pass `size="M"` and `className="lg:rule-l"`.
   * @default "L"
   */
  size?: RuleSizeValue;
  categories?: Category[];
  logoUrl?: string;
  logoAlt?: string;
  /** Draws the community's mark when there is no logo or it cannot be read. */
  communityName?: string;
  /** Hide the per-category "+" add chip affordance (e.g. read-only template review). */
  hideCategoryAddButton?: boolean;
  /**
   * When false, the card is a static article (Home hero). Default follows
   * {@link hasBottomLinks}: interactive unless bottom links are shown.
   */
  interactive?: boolean;
  /**
   * Figma `Card / Rule` variant: description + optional status chip + text links
   * (e.g. Duplicate / Delete, or Continue / Start new rule). When set, the card
   * is not a single interactive button — links handle their own actions.
   */
  hasBottomLinks?: boolean;
  /** Uppercase chip (e.g. IN PROGRESS); omit when no left badge. */
  bottomStatusLabel?: string;
  bottomLinks?: RuleBottomLink[];
  /**
   * Figma Has Recommended Tag: the tag above the title on collapsed cards.
   * Ignored when `expanded`.
   */
  hasRecommendedTag?: boolean;
  /** Group size in plain text under the title, e.g. "For 2 to 12 members". */
  sizeLabel?: string;
  /**
   * Title level of a pressable card, `h3` when left out. `h2` when the cards
   * come right under the page title. On a card without
   * {@link hasBottomLinks}, a name with `onTitleClick` is a heading only when
   * this is set.
   */
  titleAs?: "h2" | "h3";
  /**
   * Runtime CSS color for the card fill. When set, it overrides
   * {@link backgroundColor}, and the status tag's words take the same color.
   */
  surfaceColor?: string;
  /**
   * Figma Has Name Field: inline community name, optional logo upload, and
   * labeled description. Used on the template-path final review.
   */
  hasNameField?: boolean;
  nameValue?: string;
  nameLabel?: string;
  namePlaceholder?: string;
  onNameChange?: (_value: string) => void;
  descriptionLabel?: string;
  descriptionPlaceholder?: string;
  descriptionHelperText?: string;
  onDescriptionChange?: (_value: string) => void;
  onLogoClick?: () => void;
  logoUploadAriaLabel?: string;
}

export interface RuleViewProps {
  title: string;
  description?: string;
  onDescriptionClick?: () => void;
  descriptionEmptyHint?: string;
  descriptionEditAriaLabel?: string;
  onTitleClick?: () => void;
  titleEditAriaLabel?: string;
  titleHref?: string;
  icon?: React.ReactNode;
  backgroundColor: string;
  className: string;
  onClick?: () => void;
  href?: string;
  prefetchOnReach?: boolean;
  onKeyDown?: (_event: React.KeyboardEvent<HTMLDivElement>) => void;
  expanded: boolean;
  size: RuleSizeValue;
  categories?: Category[];
  logoUrl?: string;
  logoAlt?: string;
  communityName?: string;
  hideCategoryAddButton?: boolean;
  interactive?: boolean;
  hasBottomLinks?: boolean;
  bottomStatusLabel?: string;
  bottomLinks?: RuleBottomLink[];
  hasRecommendedTag?: boolean;
  sizeLabel?: string;
  titleAs?: "h2" | "h3";
  surfaceColor?: string;
  /** Interactive card aria-label; supplied by the container from `ruleCard` messages. */
  cardAriaLabel: string;
  recommendedLabel: string;
  hasNameField?: boolean;
  nameValue?: string;
  nameLabel?: string;
  namePlaceholder?: string;
  onNameChange?: (_value: string) => void;
  descriptionLabel?: string;
  descriptionPlaceholder?: string;
  descriptionHelperText?: string;
  onDescriptionChange?: (_value: string) => void;
  onLogoClick?: () => void;
  logoUploadAriaLabel?: string;
}
