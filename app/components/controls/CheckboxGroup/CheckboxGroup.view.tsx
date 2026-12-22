import Checkbox from "../Checkbox";
import type { CheckboxGroupViewProps } from "./CheckboxGroup.types";

export function CheckboxGroupView({
  groupId,
  value,
  mode,
  disabled,
  options,
  className,
  ariaLabel,
  onOptionChange,
}: CheckboxGroupViewProps) {
  return (
    <div
      className={`space-y-[8px] ${className}`}
      role="group"
      aria-label={ariaLabel}
    >
      {options.map((option) => {
        const isChecked = value.includes(option.value);

        return (
          <Checkbox
            key={option.value}
            checked={isChecked}
            mode={mode}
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
