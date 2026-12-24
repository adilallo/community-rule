export interface SwitchProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange"
> {
  /**
   * Whether the switch is on (Figma prop).
   * @default false
   */
  on?: boolean;
  onChange?: (_e: React.MouseEvent<HTMLButtonElement>) => void;
  /** Label beside the switch (Figma Label with Has Label). */
  text?: string;
}

export interface SwitchViewProps extends Omit<SwitchProps, "onChange"> {
  switchId: string;
  on: boolean;
  className: string;
  switchAriaLabel: string;
}
