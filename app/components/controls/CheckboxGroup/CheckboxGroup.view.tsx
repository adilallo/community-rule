import Checkbox from "../Checkbox";
import type { CheckboxGroupViewProps } from "./CheckboxGroup.types";

export function CheckboxGroupView({
  groupId,
  value,
  palette,
  size,
  disabled,
  options,
  className,
  ariaLabel,
  onOptionChange,
}: CheckboxGroupViewProps) {
  return (
    <div
      className={`flex flex-col items-start gap-[var(--space-200)] ${className}`}
      role="group"
      aria-label={ariaLabel}
      data-figma-node="5944-59609"
    >
      {options.map((option) => {
        const isChecked = value.includes(option.value);

        return (
          <Checkbox
            key={option.value}
            checked={isChecked}
            palette={palette}
            size={size}
            disabled={disabled}
            label={option.label}
            subtext={option.subtext}
            name={groupId}
            value={option.value}
            ariaLabel={option.ariaLabel}
            onChange={({ checked }) => {
              onOptionChange(option.value, checked);
            }}
          />
        );
      })}
    </div>
  );
}
