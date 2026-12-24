export type InputLabelSizeValue = "s" | "m";
export type InputLabelPaletteValue = "default" | "inverse";
export type InputLabelToneValue = "secondary" | "primary";

export interface InputLabelProps {
  /**
   * The label text to display
   */
  label: string;
  /**
   * Show help icon next to label
   */
  hasHelpIcon?: boolean;
  /**
   * Show asterisk (*) to indicate required field
   */
  hasAsterisk?: boolean;
  /**
   * Show "Optional text" on the right side
   */
  hasOptionalText?: boolean;
  /**
   * Text for the right side. Wins over `hasOptionalText`.
   */
  helperText?: string;
  /**
   * Size variant: "s" (small) or "m" (medium)
   */
  size?: InputLabelSizeValue;
  /**
   * Palette variant: "default" or "inverse"
   */
  palette?: InputLabelPaletteValue;
  /**
   * "primary" is the white label Figma draws above fields and chip groups on
   * black. Only affects the default palette.
   * @default "secondary"
   */
  tone?: InputLabelToneValue;
  /** The field this labels. Without it the text is not a `<label>`. */
  htmlFor?: string;
  /** Goes on the label text, for `aria-labelledby`. */
  id?: string;
  className?: string;
}

export interface InputLabelViewProps {
  label: string;
  hasHelpIcon: boolean;
  hasAsterisk: boolean;
  helperText?: string;
  size: InputLabelSizeValue;
  palette: InputLabelPaletteValue;
  tone: InputLabelToneValue;
  htmlFor?: string;
  id?: string;
  className: string;
  helpIconAlt: string;
}
