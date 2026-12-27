export interface TextAreaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  "rows" | "value" | "onChange" | "onFocus" | "onBlur"
> {
  disabled?: boolean;
  error?: boolean;
  label?: string;
  placeholder?: string;
  value?: string;
  onChange?: (_e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onFocus?: (_e: React.FocusEvent<HTMLTextAreaElement>) => void;
  onBlur?: (_e: React.FocusEvent<HTMLTextAreaElement>) => void;
  /**
   * Classes for the field itself. It grows from 64px to 122px; set
   * `--field-area-min` or `--field-area-max` here to change either end.
   */
  className?: string;
  /** Classes for the column that holds the label, field and hint. */
  containerClassName?: string;
  /**
   * Hint below the textarea: `true` shows placeholder copy, or pass a string (e.g. character count).
   * @default false
   */
  textHint?: React.ReactNode;
  /**
   * Whether to show form header (label and help icon) above textarea (Figma prop).
   * @default true
   */
  hasFormHeader?: boolean;
  /**
   * Whether to show help icon in label.
   * @default false
   */
  hasHelpIcon?: boolean;
}

export interface TextAreaViewProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  textareaId: string;
  labelId: string;
  error: boolean;
  label?: string;
  hasHelpIcon: boolean;
  hasFormHeader: boolean;
  hint?: React.ReactNode;
  hintId?: string;
  isActive: boolean;
  containerClassName: string;
}
