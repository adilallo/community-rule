import type {
  ChipStateValue,
  ChipPaletteValue,
  MultiSelectErrorLineValue,
} from "../../../../lib/propNormalization";

export interface ChipOption {
  id: string;
  label: string;
  state?: ChipStateValue;
  /** Figma Has Warning on Control / Chip. */
  hasWarning?: boolean;
  /** When `signals`, the warning name says missing signals instead of words. */
  warningKind?: "words" | "signals";
  /**
   * Accessible name override. Final review uses this so picked chips are not
   * named “Select …”.
   */
  ariaLabel?: string;
}

export type MultiSelectSizeValue = "s" | "m";

export interface MultiSelectProps {
  /**
   * Label for the multi-select component
   */
  label?: string;
  /**
   * Show help icon next to label
   */
  hasHelpIcon?: boolean;
  /**
   * Size variant: "s" (small) or "m" (medium)
   */
  size?: MultiSelectSizeValue;
  /**
   * Size of the label row when it differs from the chips.
   * @default the value of `size`
   */
  labelSize?: MultiSelectSizeValue;
  /**
   * Space around the chips when it differs from their size. Small chips with
   * the medium space are 44 high to press.
   * @default the value of `size`
   */
  gapSize?: MultiSelectSizeValue;
  /**
   * Palette for chips: "default" or "inverse"
   */
  palette?: ChipPaletteValue;
  /**
   * Array of chip options to display
   */
  options: ChipOption[];
  /**
   * Callback when a chip is clicked (toggled)
   */
  onChipClick?: (chipId: string) => void;
  /**
   * Callback when add button is clicked
   */
  onAddClick?: () => void;
  /**
   * Whether to show add button (Figma prop).
   * @default true
   */
  hasAddButton?: boolean;
  /**
   * Text for the add button
   */
  addButtonText?: string;
  /**
   * From 640 the add button drops its text and becomes a round icon button.
   * @default false
   */
  hasCompactAddButton?: boolean;
  /**
   * Accessible name for the add control. Defaults to {@link addButtonText} or
   * the chrome “Add option” fallback.
   */
  addButtonAriaLabel?: string;
  /**
   * When `label`, chips are named by their label (plus a warning, if any)
   * instead of Select/Deselect, and have no pressed state. Used on final review
   * where chips open a card.
   */
  chipAriaMode?: "toggle" | "label";
  /**
   * Figma Has Flag: short line after the add chip in the same row, with no
   * fill and no extra height.
   */
  flag?: string;
  /** A quiet line in its own row under the chips, without the warning icon. */
  note?: string;
  /**
   * Whether to show form header (label and help icon) above multi-select (Figma prop).
   * @default true
   */
  hasFormHeader?: boolean;
  /**
   * Helper line beside the label (Figma “Pick one”). Wins over
   * `selectionCountText` in the header.
   */
  helperText?: string;
  /**
   * When set, the chip list is a fieldset named by this string so identical
   * chip labels in other groups stay distinguishable.
   */
  groupName?: string;
  /**
   * When `single`, the group is a radiogroup (one answer).
   */
  selectionMode?: "multiple" | "single";
  /**
   * Danger hint under the chips for a required question left unanswered.
   */
  errorMessage?: string;
  /**
   * Where `errorMessage` stands, so that nothing moves when it comes. `kept`:
   * on a line that is always free, for a question with more under it. `below`:
   * over what is under the chips, for the last question.
   * @default "below"
   */
  errorLine?: MultiSelectErrorLineValue;
  /**
   * Callback when a custom chip is confirmed (check button clicked)
   */
  onCustomChipConfirm?: (chipId: string, value: string) => void;
  /**
   * Callback when a custom chip is closed/removed
   */
  onCustomChipClose?: (chipId: string) => void;
  /**
   * When set, unselected chips and the add control become non-interactive
   * once this many options are `selected`.
   */
  maxSelections?: number;
  /** Visible selection counter, e.g. "3 of 5". */
  selectionCountText?: string;
  /** Announced when the selection limit is reached. */
  limitReachedAnnouncement?: string;
  /** Overrides the default “Select {label}” accessible name. */
  chipSelectAriaLabel?: string;
  className?: string;
}

export interface MultiSelectViewProps {
  label?: string;
  hasHelpIcon: boolean;
  size: "s" | "m";
  labelSize: "s" | "m";
  gapSize: "s" | "m";
  palette: "default" | "inverse";
  options: ChipOption[];
  onChipClick?: (chipId: string) => void;
  onAddClick?: () => void;
  hasAddButton: boolean;
  addButtonText?: string;
  hasCompactAddButton: boolean;
  flag?: string;
  note?: string;
  addButtonAriaLabel: string;
  addButtonId: string;
  chipAriaMode: "toggle" | "label";
  chipMissingWordsAriaLabel: string;
  chipMissingSignalsAriaLabel: string;
  chipSelectAriaLabel: string;
  chipDeselectAriaLabel: string;
  hasFormHeader: boolean;
  helperText?: string;
  groupName?: string;
  selectionMode?: "multiple" | "single";
  errorMessage?: string;
  errorLine: MultiSelectErrorLineValue;
  onCustomChipConfirm?: (chipId: string, value: string) => void;
  onCustomChipClose?: (chipId: string) => void;
  maxSelections?: number;
  selectionCountText?: string;
  limitReachedAnnouncement?: string;
  className: string;
}
