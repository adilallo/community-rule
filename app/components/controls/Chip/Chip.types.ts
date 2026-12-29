import type {
  ChipPaletteValue,
  ChipSizeValue,
  ChipTypeValue,
} from "../../../../lib/propNormalization";

export interface ChipProps {
  label: string;
  /**
   * Chip type (Figma prop). `custom` is the text field that adds a new chip.
   * @default "default"
   */
  type?: ChipTypeValue;
  /**
   * Whether the chip is picked (Figma prop). Sets `aria-pressed`, or
   * `aria-checked` when `role` is `radio`.
   * @default false
   */
  selected?: boolean;
  /**
   * Figma `State=Disabled`. A picked chip in a read-only list keeps its picked
   * colors so it stays readable.
   * @default false
   */
  disabled?: boolean;
  /**
   * Keeps a disabled chip's `onClick`, for a list that says why the chip is off
   * when someone presses it.
   * @default false
   */
  pressableWhenDisabled?: boolean;
  /**
   * Chip palette (Figma prop).
   * @default "default"
   */
  palette?: ChipPaletteValue;
  /**
   * Chip size (Figma prop).
   * @default "s"
   */
  size?: ChipSizeValue;
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /** `custom` only: called with the typed value when the user confirms it. */
  onCheck?: (value: string, event: React.MouseEvent<HTMLButtonElement>) => void;
  /** `custom` only: called when the user closes the field. */
  onClose?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Whether to show the warning icon (Figma prop). Used on final review when a
   * card or value is missing its words or signals.
   * @default false
   */
  hasWarning?: boolean;
  ariaLabel?: string;
  /** When `radio`, the chip is one answer in a named group. */
  role?: "radio";
  /**
   * Whether pressing the chip picks it. Off where it opens something instead,
   * so screen readers don't hear it as pressed.
   * @default true
   */
  isToggle?: boolean;
}

export interface ChipViewProps {
  label: string;
  type: ChipTypeValue;
  selected: boolean;
  disabled: boolean;
  pressableWhenDisabled: boolean;
  palette: ChipPaletteValue;
  size: ChipSizeValue;
  className: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onCheck: (value: string, event: React.MouseEvent<HTMLButtonElement>) => void;
  onClose: (event: React.MouseEvent<HTMLButtonElement>) => void;
  hasWarning: boolean;
  inputId: string;
  inputValue: string;
  onInputChange: (value: string) => void;
  onInputKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  ariaLabel?: string;
  role?: "radio";
  isToggle: boolean;
  confirmAriaLabel: string;
  typeToAddPlaceholder: string;
  closeAriaLabel: string;
}
