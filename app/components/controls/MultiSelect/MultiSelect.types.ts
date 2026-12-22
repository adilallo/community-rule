import type {
  ChipStateValue,
  ChipPaletteValue,
} from "../../../../lib/propNormalization";

export interface ChipOption {
  id: string;
  label: string;
  state?: ChipStateValue;
  /** Figma Has Warning on Control / Chip. */
  hasWarning?: boolean;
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
  showHelpIcon?: boolean;
  /**
   * Size variant: "s" (small) or "m" (medium)
   */
  size?: MultiSelectSizeValue;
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
  addButton?: boolean;
  /**
   * Text for the add button
   */
  addButtonText?: string;
  /**
   * Figma Has Flag: short line after the add chip in the same row, with no
   * fill and no extra height.
   */
  flag?: string;
  /**
   * Whether to show form header (label and help icon) above multi-select (Figma prop).
   * @default true
   */
  formHeader?: boolean;
  /**
   * Helper line beside the label (Figma “Pick one”). Wins over
   * `selectionCountText` in the header.
   */
  helperText?: string;
  /**
   * Danger hint under the chips for a required question left unanswered.
   */
  errorMessage?: string;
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
  showHelpIcon: boolean;
  size: "s" | "m";
  palette: "default" | "inverse";
  options: ChipOption[];
  onChipClick?: (chipId: string) => void;
  onAddClick?: () => void;
  addButton: boolean;
  addButtonText?: string;
  flag?: string;
  addButtonAriaLabel: string;
  chipMissingWordsAriaLabel: string;
  chipSelectAriaLabel: string;
  chipDeselectAriaLabel: string;
  formHeader: boolean;
  helperText?: string;
  errorMessage?: string;
  onCustomChipConfirm?: (chipId: string, value: string) => void;
  onCustomChipClose?: (chipId: string) => void;
  maxSelections?: number;
  selectionCountText?: string;
  limitReachedAnnouncement?: string;
  className: string;
}
