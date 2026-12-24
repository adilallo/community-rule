import RadioButton from "../RadioButton";
import type { RadioGroupViewProps } from "./RadioGroup.types";

export function RadioGroupView({
  groupId,
  value,
  palette,
  disabled,
  options,
  className,
  ariaLabel,
  onOptionChange,
}: RadioGroupViewProps) {
  return (
    <div
      className={`flex flex-col items-start gap-[var(--space-200)] ${className}`}
      role="radiogroup"
      aria-label={ariaLabel}
      data-figma-node="5944-59648"
    >
      {options.map((option) => (
        <RadioButton
          key={option.value}
          checked={value === option.value}
          palette={palette}
          disabled={disabled}
          label={option.label}
          subtext={option.subtext}
          name={groupId}
          value={option.value}
          ariaLabel={option.ariaLabel}
          onChange={() => onOptionChange(option.value)}
        />
      ))}
    </div>
  );
}
