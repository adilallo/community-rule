import type { CSSProperties, ReactNode } from "react";

export interface SelectOptionData {
  value: string;
  label: string;
}

export interface SelectInputProps {
  id?: string;
  /**
   * Label shown above the field (Figma prop).
   */
  labelText?: string;
  /**
   * Whether to show asterisk (*) in label (Figma prop).
   * @default false
   */
  hasAsterisk?: boolean;
  /**
   * Whether to show help icon in label (Figma prop).
   * @default true
   */
  hasHelpIcon?: boolean;
  /**
   * Whether to show "Optional" text in label (Figma prop).
   * @default false
   */
  hasOptionalText?: boolean;
  /**
   * Whether to show hint text below input (Figma prop).
   * @default false
   */
  textHint?: boolean;
  disabled?: boolean;
  error?: boolean;
  placeholder?: string;
  className?: string;
  children?: ReactNode;
  value?: string;
  onChange?: (_data: { target: { value: string; text: string } }) => void;
  options?: SelectOptionData[];
  /** Ties a visible label outside this control to the menu button. */
  labelledBy?: string;
  /** Accessible name for the listbox. Defaults to the shared select label. */
  listboxAriaLabel?: string;
}

export interface SelectInputViewProps {
  label?: string;
  hasAsterisk: boolean;
  hasHelpIcon: boolean;
  hasOptionalText: boolean;
  hint?: string;
  hintId?: string;
  disabled: boolean;
  error: boolean;
  className: string;
  options: SelectOptionData[];
  selectId: string;
  labelId: string;
  listboxId: string;
  isOpen: boolean;
  selectedValue: string;
  displayText: string;
  isFilled: boolean;
  highlightedIndex: number;
  menuStyle: CSSProperties | null;
  ariaLabelledby?: string;
  listboxAriaLabel: string;
  listboxLabelledBy?: string;
  onButtonClick: () => void;
  onButtonKeyDown: (_e: React.KeyboardEvent<HTMLButtonElement>) => void;
  onButtonBlur: (_event: React.FocusEvent<HTMLButtonElement>) => void;
  onMenuMouseDown: (_event: React.MouseEvent<HTMLDivElement>) => void;
  onOptionClick: (_value: string, _text: string) => void;
  selectRef: React.RefObject<HTMLButtonElement | null>;
  menuRef: React.RefObject<HTMLDivElement | null>;
}
