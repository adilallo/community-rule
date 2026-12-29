export interface InputWithCounterProps {
  label?: string;
  /**
   * Set to false to keep the label for screen readers only.
   * @default true
   */
  hasFormHeader?: boolean;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  hasHelpIcon?: boolean;
  className?: string;
  inputClassName?: string;
  /** Enter in the field, for example the dialog's main button. */
  onEnter?: () => void;
}
