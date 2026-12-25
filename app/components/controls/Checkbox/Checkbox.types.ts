import type { PaletteValue } from "../../../../lib/propNormalization";

export interface CheckboxProps {
  /**
   * Whether the box is checked (Figma prop). Leave it out, with
   * `defaultChecked` if needed, to let the browser keep the value.
   */
  checked?: boolean;
  defaultChecked?: boolean;
  /**
   * Checkbox palette (Figma prop).
   * @default "default"
   */
  palette?: PaletteValue;
  /**
   * Label size: 14/20 for `s`, 16/24 for `m`.
   * @default "s"
   */
  size?: "s" | "m";
  disabled?: boolean;
  label?: string;
  /** Hint under the label (Figma Checkbox Group Has Subtext). */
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

export interface CheckboxViewProps extends Omit<
  CheckboxProps,
  "id" | "onChange"
> {
  checkboxId: string;
  labelId: string;
  subtextId: string;
  palette: PaletteValue;
  size: "s" | "m";
  disabled: boolean;
  className: string;
  onChange: (_e: React.ChangeEvent<HTMLInputElement>) => void;
}
