"use client";

import { memo, useId } from "react";
import TextInput from "../../../../components/controls/TextInput";
import { onEnterKey } from "../../../../../lib/onEnterKey";
import { clampCreateFlowField } from "../../../../../lib/create/createFlowFieldLimits";
import { MethodCardFieldLabel } from "./MethodCardFieldLabel";

/** One line of text under its label: a name, a summary, a section's title. */
function MethodCardLineFieldComponent({
  label,
  tip,
  placeholder,
  value,
  onChange,
  maxLength,
  onEnter,
}: {
  label: string;
  tip?: string;
  placeholder?: string;
  value: string;
  onChange: (_value: string) => void;
  maxLength: number;
  /** What the dialog's main button does. */
  onEnter?: () => void;
}) {
  const id = useId();
  return (
    <div className="flex shrink-0 flex-col gap-[var(--space-200)]">
      <MethodCardFieldLabel label={label} tip={tip} htmlFor={id} />
      <TextInput
        id={id}
        hasFormHeader={false}
        placeholder={placeholder}
        value={value}
        maxLength={maxLength}
        onKeyDown={onEnter ? onEnterKey(onEnter) : undefined}
        onChange={(event) =>
          onChange(clampCreateFlowField(event.target.value, maxLength))
        }
      />
    </div>
  );
}

MethodCardLineFieldComponent.displayName = "MethodCardLineField";

export const MethodCardLineField = memo(MethodCardLineFieldComponent);
