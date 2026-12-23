export interface CheckboxOption {
  value: string;
  label: string;
  subtext?: string;
  ariaLabel?: string;
}

import type { PaletteValue } from "../../../../lib/propNormalization";

export interface CheckboxGroupProps {
  name?: string;
  value?: string[];
  onChange?: (_data: { value: string[] }) => void;
  /**
   * Palette for every checkbox (Figma prop).
   * @default "default"
   */
  palette?: PaletteValue;
  disabled?: boolean;
  options?: CheckboxOption[];
  className?: string;
  "aria-label"?: string;
}

export interface CheckboxGroupViewProps {
  groupId: string;
  value: string[];
  palette: PaletteValue;
  disabled: boolean;
  options: CheckboxOption[];
  className: string;
  ariaLabel?: string;
  onOptionChange: (_optionValue: string, _checked: boolean) => void;
}
