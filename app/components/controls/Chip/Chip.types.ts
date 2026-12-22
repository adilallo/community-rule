import type {
  ChipPaletteValue,
  ChipSizeValue,
  ChipStateValue,
} from "../../../../lib/propNormalization";

export interface ChipProps {
  label: string;
  /**
   * Visual state of the chip:
   * - "unselected"
   * - "selected"
   * - "disabled"
   * - "custom" (editable chips with check/close buttons)
   */
  state?: ChipStateValue;
  /**
   * Palette of the chip:
   * - "default"
   * - "inverse"
   */
  palette?: ChipPaletteValue;
  /**
   * Size of the chip:
   * - "s"
   * - "m"
   */
  size?: ChipSizeValue;
  className?: string;
  /**
   * Whether the chip should be non-interactive. Defaults to `true` when
   * `state === "disabled"`. Toggle groups use `selected` / `unselected`
   * (Chip sets `aria-pressed`); pass `disabled` only when the chip cannot
   * be activated.
   */
  disabled?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Optional remove/close handler for chips that can be dismissed.
   */
  onRemove?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Optional check/confirm handler for custom state chips.
   * Called with the input value when user confirms the input.
   */
  onCheck?: (value: string, event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Optional callback when custom chip is closed/removed.
   */
  onClose?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  /**
   * Figma Has Warning: show a warning icon in place of the selected check.
   * Used on final review when a card or value is missing its words or signals.
   */
  hasWarning?: boolean;
  ariaLabel?: string;
  /** When `radio`, the chip is one answer in a named group. */
  role?: "radio";
}

export interface ChipViewProps {
  label: string;
  state: "unselected" | "selected" | "disabled" | "custom";
  palette: "default" | "inverse";
  size: "s" | "m";
  className?: string;
  disabled?: boolean;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onRemove?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onCheck?: (value: string, event: React.MouseEvent<HTMLButtonElement>) => void;
  onClose?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  hasWarning?: boolean;
  inputValue?: string;
  onInputChange?: (value: string) => void;
  onInputKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  inputRef?: React.RefObject<HTMLInputElement>;
  ariaLabel?: string;
  role?: "radio";
  confirmAriaLabel: string;
  typeToAddPlaceholder: string;
  closeAriaLabel: string;
}
