import type {
  InputStateValue,
  TextAreaAppearanceValue,
} from "../../../../lib/propNormalization";

export type TextAreaSizeValue = "small" | "medium" | "large";
export type TextAreaLabelVariantValue = "default" | "horizontal";

export type { TextAreaAppearanceValue };

export interface TextAreaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "size" | "onChange" | "onFocus" | "onBlur"
> {
  /**
   * Text area size.
   */
  size?: TextAreaSizeValue;
  /**
   * Label variant.
   */
  labelVariant?: TextAreaLabelVariantValue;
  /**
   * Visual state.
   */
  state?: InputStateValue;
  disabled?: boolean;
  error?: boolean;
  label?: string;
  placeholder?: string;
  value?: string;
  onChange?: (_e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onFocus?: (_e: React.FocusEvent<HTMLTextAreaElement>) => void;
  onBlur?: (_e: React.FocusEvent<HTMLTextAreaElement>) => void;
  className?: string;
  rows?: number;
  /**
   * Hint below the textarea: `true` shows placeholder copy, or pass a string (e.g. character count).
   * @default false
   */
  textHint?: boolean | string;
  /**
   * Whether to show form header (label and help icon) above textarea (Figma prop).
   * @default true
   */
  hasFormHeader?: boolean;
  /**
   * Whether to show help icon in label.
   * @default false
   */
  showHelpIcon?: boolean;
  /**
   * Visual appearance. "embedded" matches Create modal sections (Figma 20736-12668):
   * borderless, darker grey background, tertiary text in default (primary on
   * focus). "compose" is the tall empty creation field (Figma 23746:49780).
   * "default" is the standard bordered input.
   * @default "default"
   */
  appearance?: TextAreaAppearanceValue;
}

export interface TextAreaViewProps {
  textareaId: string;
  labelId: string;
  size: "small" | "medium" | "large";
  labelVariant: "default" | "horizontal";
  state: "default" | "active" | "hover" | "focus";
  disabled: boolean;
  error: boolean;
  label?: string;
  placeholder?: string;
  value?: string;
  name?: string;
  className: string;
  rows?: number;
  containerClasses: string;
  labelClasses: string;
  textareaClasses: string;
  borderRadius: string;
  handleChange: (_e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  handleFocus: (_e: React.FocusEvent<HTMLTextAreaElement>) => void;
  handleBlur: (_e: React.FocusEvent<HTMLTextAreaElement>) => void;
  textHint?: boolean | string;
  hasFormHeader?: boolean;
  showHelpIcon?: boolean;
  appearance?: TextAreaAppearanceValue;
  helpIconAlt: string;
  hintDefault: string;
}
