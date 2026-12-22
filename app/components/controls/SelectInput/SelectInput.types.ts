import type { ReactNode } from "react";

export interface SelectOptionData {
  value: string;
  label: string;
}

import type { StateValue } from "../../../../lib/propNormalization";

export type SelectInputLabelVariantValue = "default" | "horizontal";
export type SelectInputSizeValue = "small" | "medium" | "large";

export interface SelectInputProps {
  id?: string;
  /**
   * Label text (Figma prop).
   */
  labelText?: string;
  /**
   * Whether to show label above input (Figma prop).
   * If `labelText` is provided, defaults to true.
   * @default true
   */
  showLabel?: boolean;
  /**
   * Label variant.
   */
  labelVariant?: SelectInputLabelVariantValue;
  /**
   * Select input size.
   */
  size?: SelectInputSizeValue;
  /**
   * Visual state. "state5" maps to disabled.
   */
  state?: StateValue | "state5" | "State5";
  /**
   * Whether to show asterisk (*) in label (Figma prop).
   * @default false
   */
  asterisk?: boolean;
  /**
   * Whether to show help icon in label (Figma prop).
   * @default true
   */
  iconHelp?: boolean;
  /**
   * Whether to show "Optional" text in label (Figma prop).
   * @default false
   */
  textOptional?: boolean;
  /**
   * Whether to show data text (placeholder/entered text) - internal, always true (Figma prop).
   * @default true
   */
  textData?: boolean;
  /**
   * Whether to show dropdown icon on the right (Figma prop).
   * @default true
   */
  iconRight?: boolean;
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
