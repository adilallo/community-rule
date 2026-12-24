import type { PaletteValue } from "../../../../lib/propNormalization";

export interface RadioButtonProps {
  /**
   * Whether the radio is picked (Figma prop). Leave it out, with
   * `defaultChecked` if needed, to let the browser keep the value.
   */
  checked?: boolean;
  defaultChecked?: boolean;
  /**
   * Radio palette (Figma prop).
   * @default "default"
   */
  palette?: PaletteValue;
  disabled?: boolean;
  label?: string;
  /** Hint under the label (Figma Radio Group Has Subtext). */
  subtext?: string;
  className?: string;
  onChange?: (_data: {
    checked: boolean;
    value?: string;
    event: React.ChangeEvent<HTMLInputElement>;
  }) => void;
  id?: string;
  name?: string;
  value?: string;
  ariaLabel?: string;
}

export interface RadioButtonViewProps extends Omit<
  RadioButtonProps,
  "id" | "onChange"
> {
  radioId: string;
  labelId: string;
  subtextId: string;
  palette: PaletteValue;
  disabled: boolean;
  className: string;
  onChange: (_e: React.ChangeEvent<HTMLInputElement>) => void;
}
