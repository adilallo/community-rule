export type SelectOptionSizeValue = "small" | "medium" | "large";

export interface SelectOptionProps {
  children?: React.ReactNode;
  selected?: boolean;
  /** Keyboard highlight in a listbox; distinct from the selected value. */
  highlighted?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
  onClick?: (
    _e: React.MouseEvent<HTMLDivElement> | React.KeyboardEvent<HTMLDivElement>,
  ) => void;
  /**
   * Select option size.
   */
  size?: SelectOptionSizeValue;
}

export interface SelectOptionViewProps {
  children?: React.ReactNode;
  selected: boolean;
  disabled: boolean;
  className: string;
  itemClasses: string;
  optionId?: string;
  handleClick: (_e: React.MouseEvent<HTMLDivElement>) => void;
  handleKeyDown: (_e: React.KeyboardEvent<HTMLDivElement>) => void;
}
