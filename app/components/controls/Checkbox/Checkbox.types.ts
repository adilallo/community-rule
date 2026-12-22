import type { ModeValue, StateValue } from "../../../../lib/propNormalization";

export interface CheckboxProps {
  checked?: boolean;
  /** Mode variant (Figma: Mode). */
  mode?: ModeValue;
  /** Visual state (Figma: State). */
  state?: StateValue;
  disabled?: boolean;
  label?: string;
  /** Hint under the label (Figma Checkbox Group Has Subtext). */
  subtext?: string;
  className?: string;
  onChange?: (_data: {
    checked: boolean;
    value?: string;
    event: React.ChangeEvent<HTMLInputElement> | React.KeyboardEvent;
  }) => void;
  id?: string;
  name?: string;
  value?: string;
  ariaLabel?: string;
}

export interface CheckboxViewProps {
  checkboxId: string;
  labelId: string;
  checked: boolean;
  disabled: boolean;
  label?: string;
  subtext?: string;
  subtextId?: string;
  name?: string;
  value?: string;
  className: string;
  combinedBoxStyles: string;
  labelColor: string;
  subtextColor: string;
  checkColor: string;
  ariaLabel?: string;
  onChange: (_e: React.ChangeEvent<HTMLInputElement>) => void;
}
