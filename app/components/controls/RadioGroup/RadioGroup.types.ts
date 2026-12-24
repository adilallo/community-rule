import type { PaletteValue } from "../../../../lib/propNormalization";

export interface RadioOption {
  value: string;
  label: string;
  subtext?: string;
  ariaLabel?: string;
}

export interface RadioGroupProps {
  name?: string;
  value?: string;
  onChange?: (_data: { value: string }) => void;
  /**
   * Palette for every radio (Figma prop).
   * @default "default"
   */
  palette?: PaletteValue;
  disabled?: boolean;
  options?: RadioOption[];
  className?: string;
  "aria-label"?: string;
}

export interface RadioGroupViewProps {
  groupId: string;
  value?: string;
  palette: PaletteValue;
  disabled: boolean;
  options: RadioOption[];
  className: string;
  ariaLabel?: string;
  onOptionChange: (_optionValue: string) => void;
}
