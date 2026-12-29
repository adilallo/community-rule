"use client";

import HelpTip from "../../../../components/controls/HelpTip";

const LABEL_CLASS =
  "text-medium-label text-[color:var(--color-content-default-primary)]";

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
      <label htmlFor={htmlFor} className={LABEL_CLASS}>
        {label}
      </label>
    );
  }
  return (
    <HelpTip name={label} tip={tip} className={LABEL_CLASS}>
      <label htmlFor={htmlFor}>{label}</label>
    </HelpTip>
  );
}
MethodCardFieldLabel.displayName = "MethodCardFieldLabel";
