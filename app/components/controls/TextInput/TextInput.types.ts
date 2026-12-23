import type { TextInputSizeValue } from "../../../../lib/propNormalization";

export interface TextInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "size" | "value" | "onChange" | "onFocus" | "onBlur"
> {
  /**
   * "medium" is 40px on phones and 44px from 640. "small" stays 40px.
   * @default "medium"
   */
  inputSize?: TextInputSizeValue;
  disabled?: boolean;
  readOnly?: boolean;
  error?: boolean;
  label?: string;
  placeholder?: string;
  value?: string;
  onChange?: (_e: React.ChangeEvent<HTMLInputElement>) => void;
  onFocus?: (_e: React.FocusEvent<HTMLInputElement>) => void;
  onBlur?: (_e: React.FocusEvent<HTMLInputElement>) => void;
  className?: string;
  /**
   * Whether to show help icon in label.
   * @default true
   */
  hasHelpIcon?: boolean;
  /**
   * Whether to show hint text below input (Figma prop).
   * Can be a boolean or a string to display custom text (e.g., character count).
   * @default false
   */
  textHint?: boolean | string;
  /**
   * Whether to show form header (label and help icon) above input (Figma prop).
   * @default true
   */
  hasFormHeader?: boolean;
}

export interface TextInputViewProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "size"
> {
  inputId: string;
  labelId: string;
  inputSize: TextInputSizeValue;
  error: boolean;
  label?: string;
  hasHelpIcon: boolean;
  hasFormHeader: boolean;
  hint?: string;
  hintId?: string;
  isActive: boolean;
}
