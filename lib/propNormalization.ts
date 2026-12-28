/**
 * Component prop option arrays and value types.
 *
 * The codebase uses lowercase-canonical enum values (see
 * `.cursor/rules/component-props.mdc`). This module is the single source of
 * valid values for each enum prop — Storybook `argTypes` and any runtime guard
 * import the corresponding `*_OPTIONS` array from here, and the matching
 * `*Value` type is derived from it.
 */

// ---------------------------------------------------------------------------
// Generic shared values
// ---------------------------------------------------------------------------

export const PALETTE_OPTIONS = ["default", "inverse"] as const;
export type PaletteValue = (typeof PALETTE_OPTIONS)[number];

export const SIZE_OPTIONS = [
  "xsmall",
  "small",
  "medium",
  "large",
  "xlarge",
] as const;
export type SizeValue = (typeof SIZE_OPTIONS)[number];

export const ALIGNMENT_OPTIONS = ["center", "left"] as const;
export type AlignmentValue = (typeof ALIGNMENT_OPTIONS)[number];

// ---------------------------------------------------------------------------
// Component-specific values
// ---------------------------------------------------------------------------

export const ALERT_STATUS_OPTIONS = [
  "default",
  "positive",
  "warning",
  "danger",
  "neutral",
] as const;
export type AlertStatusValue = (typeof ALERT_STATUS_OPTIONS)[number];

export const ALERT_TYPE_OPTIONS = ["toast", "banner"] as const;
export type AlertTypeValue = (typeof ALERT_TYPE_OPTIONS)[number];

export const ALERT_SIZE_OPTIONS = ["s", "m"] as const;
export type AlertSizeValue = (typeof ALERT_SIZE_OPTIONS)[number];

export const TOOLTIP_POSITION_OPTIONS = ["top", "bottom"] as const;
export type TooltipPositionValue = (typeof TOOLTIP_POSITION_OPTIONS)[number];

export const MENU_SIZE_OPTIONS = [
  "X Small",
  "Small",
  "Medium",
  "Large",
  "X Large",
] as const;
export type MenuSizeValue = (typeof MENU_SIZE_OPTIONS)[number];

export const NAVIGATION_ITEM_VARIANT_OPTIONS = ["default"] as const;
export type NavigationItemVariantValue =
  (typeof NAVIGATION_ITEM_VARIANT_OPTIONS)[number];

export const NAVIGATION_ITEM_SIZE_OPTIONS = ["default", "xsmall"] as const;
export type NavigationItemSizeValue =
  (typeof NAVIGATION_ITEM_SIZE_OPTIONS)[number];

export const CONTENT_LOCKUP_VARIANT_OPTIONS = [
  "hero",
  "about",
  "book",
  "learn",
  "ask",
  "login",
] as const;
export type ContentLockupVariantValue =
  (typeof CONTENT_LOCKUP_VARIANT_OPTIONS)[number];

export const CONTENT_LOCKUP_SIZE_OPTIONS = ["S", "M", "L"] as const;
export type ContentLockupSizeValue =
  (typeof CONTENT_LOCKUP_SIZE_OPTIONS)[number];

export const CONTENT_LOCKUP_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type ContentLockupPaletteValue =
  (typeof CONTENT_LOCKUP_PALETTE_OPTIONS)[number];

export const NUMBERED_LIST_SIZE_OPTIONS = ["M", "S"] as const;
export type NumberedListSizeValue = (typeof NUMBERED_LIST_SIZE_OPTIONS)[number];

export const HEADER_LOCKUP_JUSTIFICATION_OPTIONS = [
  "left",
  "centered",
] as const;
export type HeaderLockupJustificationValue =
  (typeof HEADER_LOCKUP_JUSTIFICATION_OPTIONS)[number];

export const HEADER_LOCKUP_SIZE_OPTIONS = ["L", "M", "S"] as const;
export type HeaderLockupSizeValue =
  (typeof HEADER_LOCKUP_SIZE_OPTIONS)[number];

export const HEADER_LOCKUP_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type HeaderLockupPaletteValue =
  (typeof HEADER_LOCKUP_PALETTE_OPTIONS)[number];

export const TEXT_INPUT_SIZE_OPTIONS = ["small", "medium"] as const;
export type TextInputSizeValue = (typeof TEXT_INPUT_SIZE_OPTIONS)[number];

export const CONTENT_CONTAINER_SIZE_OPTIONS = [
  "xs",
  "responsive",
  "useCase",
] as const;
export type ContentContainerSizeValue =
  (typeof CONTENT_CONTAINER_SIZE_OPTIONS)[number];

export const CONTENT_THUMBNAIL_VARIANT_OPTIONS = [
  "vertical",
  "horizontal",
] as const;
export type ContentThumbnailVariantValue =
  (typeof CONTENT_THUMBNAIL_VARIANT_OPTIONS)[number];

export const QUOTE_BLOCK_VARIANT_OPTIONS = [
  "standard",
  "citation",
  "statement",
] as const;
export type QuoteBlockVariantValue =
  (typeof QUOTE_BLOCK_VARIANT_OPTIONS)[number];

export const STEP_SIZE_OPTIONS = [
  "small",
  "medium",
  "large",
  "xlarge",
] as const;
export type StepSizeValue = (typeof STEP_SIZE_OPTIONS)[number];

export const ACCORDION_SIZE_OPTIONS = ["s", "m", "l"] as const;
export type AccordionSizeValue = (typeof ACCORDION_SIZE_OPTIONS)[number];

export const ASK_ORGANIZER_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type AskOrganizerPaletteValue =
  (typeof ASK_ORGANIZER_PALETTE_OPTIONS)[number];

export const RELATED_ARTICLES_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type RelatedArticlesPaletteValue =
  (typeof RELATED_ARTICLES_PALETTE_OPTIONS)[number];

export const RULE_SIZE_OPTIONS = ["M", "L"] as const;
export type RuleSizeValue = (typeof RULE_SIZE_OPTIONS)[number];

export const CHIP_STATE_OPTIONS = [
  "unselected",
  "selected",
  "disabled",
  "custom",
] as const;
export type ChipStateValue = (typeof CHIP_STATE_OPTIONS)[number];

export const CHIP_TYPE_OPTIONS = ["default", "custom"] as const;
export type ChipTypeValue = (typeof CHIP_TYPE_OPTIONS)[number];

export const CHIP_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type ChipPaletteValue = (typeof CHIP_PALETTE_OPTIONS)[number];

export const CHIP_SIZE_OPTIONS = ["s", "m"] as const;
export type ChipSizeValue = (typeof CHIP_SIZE_OPTIONS)[number];

export const MULTI_SELECT_SIZE_OPTIONS = ["s", "m"] as const;
export type MultiSelectSizeValue = (typeof MULTI_SELECT_SIZE_OPTIONS)[number];

export const MULTI_SELECT_ERROR_LINE_OPTIONS = ["kept", "below"] as const;
export type MultiSelectErrorLineValue =
  (typeof MULTI_SELECT_ERROR_LINE_OPTIONS)[number];

export const INPUT_LABEL_SIZE_OPTIONS = ["s", "m"] as const;
export type InputLabelSizeValue = (typeof INPUT_LABEL_SIZE_OPTIONS)[number];

export const INPUT_LABEL_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type InputLabelPaletteValue =
  (typeof INPUT_LABEL_PALETTE_OPTIONS)[number];

export const MENU_ITEM_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type MenuItemPaletteValue =
  (typeof MENU_ITEM_PALETTE_OPTIONS)[number];

export const MENU_ITEM_SIZE_OPTIONS = MENU_SIZE_OPTIONS;
export type MenuItemSizeValue = MenuSizeValue;

export const BUTTON_TYPE_OPTIONS = ["filled", "outline", "ghost"] as const;
export type ButtonTypeValue = (typeof BUTTON_TYPE_OPTIONS)[number];

export const BUTTON_PALETTE_OPTIONS = ["default", "inverse"] as const;
export type ButtonPaletteValue = (typeof BUTTON_PALETTE_OPTIONS)[number];

export const UPLOAD_STATE_OPTIONS = [
  "default",
  "dragover",
  "uploading",
  "uploaded",
  "disabled",
  "error",
] as const;
export type UploadStateValue = (typeof UPLOAD_STATE_OPTIONS)[number];

export const LOGO_UPLOAD_LAYOUT_OPTIONS = ["panel", "field"] as const;
export type LogoUploadLayoutValue = (typeof LOGO_UPLOAD_LAYOUT_OPTIONS)[number];

export const INCREMENTER_BLOCK_STATE_OPTIONS = ["default", "disabled"] as const;
export type IncrementerBlockStateValue =
  (typeof INCREMENTER_BLOCK_STATE_OPTIONS)[number];

export const PROPORTION_BAR_STATE_OPTIONS = [
  "1-0",
  "1-1",
  "1-2",
  "1-3",
  "1-4",
  "1-5",
  "1-6",
  "1-7",
  "1-8",
  "1-9",
  "2-0",
  "2-1",
  "2-2",
  "2-3",
  "2-4",
  "2-5",
  "3-0",
  "3-1",
  "3-2",
] as const;
export type ProportionBarStateValue =
  (typeof PROPORTION_BAR_STATE_OPTIONS)[number];

export const AVATAR_SIZE_OPTIONS = [
  "small",
  "medium",
  "large",
  "xlarge",
] as const;
export type AvatarSizeValue = (typeof AVATAR_SIZE_OPTIONS)[number];

export const AVATAR_SHAPE_OPTIONS = ["circle", "rounded-square"] as const;
export type AvatarShapeValue = (typeof AVATAR_SHAPE_OPTIONS)[number];

export const AVATAR_VARIANT_OPTIONS = ["filled", "outlined"] as const;
export type AvatarVariantValue = (typeof AVATAR_VARIANT_OPTIONS)[number];
