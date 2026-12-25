"use client";

import HelpTip from "../../../../components/controls/HelpTip";
import InputLabel from "../../../../components/type/InputLabel";

/** A field's label, with its tip after the last word when it has one. */
export function MethodCardFieldLabel({
  label,
  tip,
  htmlFor,
}: {
  label: string;
  tip?: string;
  htmlFor: string;
}) {
  if (!tip) {
    return (
      <InputLabel label={label} htmlFor={htmlFor} size="s" tone="primary" />
    );
  }
  return (
    <HelpTip
      name={label}
      tip={tip}
      className="text-small-paragraph text-[color:var(--color-content-default-primary)]"
    >
      <label htmlFor={htmlFor}>{label}</label>
    </HelpTip>
  );
}
MethodCardFieldLabel.displayName = "MethodCardFieldLabel";
