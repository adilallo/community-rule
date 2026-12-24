import type { ChipOption } from "../../controls/MultiSelect/MultiSelect.types";
import type { RuleSizeValue } from "../../../../lib/propNormalization";

export interface Category {
  name: string;
  chipOptions: ChipOption[];
  /** Overrides MultiSelect’s “Select {label}” name when chips open a Rule part. */
  chipSelectAriaLabel?: string;
  /** When `false`, hide the row’s + affordance. Default: show when the Rule allows adds. */
  addButton?: boolean;
  /** Label on the add control. Empty string keeps the icon-only circle. */
  addButtonText?: string;
  /** Accessible name for the add control (includes the section). */
  addButtonAriaLabel?: string;
  /**
   * When `label`, chips are named by their label instead of Select/Deselect.
   */
  chipAriaMode?: "toggle" | "label";
  /** Figma Has Flag: short line after the add chip in the same row. */
  flag?: string;
  onChipClick?: (categoryName: string, chipId: string) => void;
  onAddClick?: (categoryName: string) => void;
  onCustomChipConfirm?: (
    categoryName: string,
    chipId: string,
    value: string,
  ) => void;
  onCustomChipClose?: (categoryName: string, chipId: string) => void;
}

/** Bottom row for `Card / Rule` when Figma **Has bottom link** is on (profile, etc.). */
export interface RuleBottomLink {
  id: string;
  label: string;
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
  icon?: React.ReactNode;
  backgroundColor?: string;
  className?: string;
  onClick?: () => void;
  /**
   * When set, the card is a real link (focusable, Enter, open in a new tab)
   * instead of a click-only `role="button"` surface. Combined with
   * {@link hasBottomLinks}, the link is a stretched overlay so Invite /
   * Duplicate / Delete stay separate controls.
   */
  href?: string;
  /**
   * Accessible name for the card or its overlay link. Defaults to the
   * visible title. Do not use a “Learn more about … governance pattern” name.
   */
  ariaLabel?: string;
  expanded?: boolean;
  size?: RuleSizeValue;
  categories?: Category[];
  logoUrl?: string;
  logoAlt?: string;
  communityInitials?: string;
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
   * When set and the card is collapsed (`expanded` false), show the
   * “RECOMMENDED” tag above the title (e.g. templates index). Ignored when
   * `expanded` — Figma `22142:898446` compact `Card / Rule` only.
   */
  recommended?: boolean;
  /** Figma Card / Tag above the title, e.g. "For 2 to 12 members". */
  sizeLabel?: string;
  /**
   * Marketing **GovernanceTemplateGrid** / RuleStack shell (Figma [22085:860413](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=22085-860413&m=dev); card shell **18375:22616**).
   */
  templateGridFigmaShell?: boolean;
  /** When true, expanded cards fill their container instead of a fixed Figma width. */
  fluidWidth?: boolean;
  /**
   * Expanded cards: pin the description under the category rows (review preview).
   * Default keeps the description between the header and the categories.
   */
  descriptionAtBottom?: boolean;
  /**
   * Runtime CSS color for the card fill. When set, it overrides
   * {@link backgroundColor}.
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
  icon?: React.ReactNode;
  backgroundColor: string;
  className: string;
  onClick?: () => void;
  href?: string;
  onKeyDown?: (_event: React.KeyboardEvent<HTMLDivElement>) => void;
  expanded: boolean;
  size: RuleSizeValue;
  categories?: Category[];
  logoUrl?: string;
  logoAlt?: string;
  communityInitials?: string;
  hideCategoryAddButton?: boolean;
  interactive?: boolean;
  hasBottomLinks?: boolean;
  bottomStatusLabel?: string;
  bottomLinks?: RuleBottomLink[];
  recommended?: boolean;
  sizeLabel?: string;
  templateGridFigmaShell?: boolean;
  fluidWidth?: boolean;
  descriptionAtBottom?: boolean;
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
