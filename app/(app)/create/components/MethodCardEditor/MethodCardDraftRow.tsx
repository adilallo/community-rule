"use client";

import Icon from "../../../../components/asset/icon";
import Button from "../../../../components/buttons/Button";

export const METHOD_CARD_NOTE_CLASS =
  "text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]";

/** Figma: "AI Control Bar" (26511:570411). */
export function MethodCardDraftRow({
  label,
  hint,
  hintId,
  onDraft,
}: {
  label: string;
  hint: string;
  hintId: string;
  onDraft: () => void;
}) {
  return (
    <div className="flex shrink-0 flex-wrap items-center">
      <Button
        buttonType="ghost"
        size="small"
        className="-ml-[var(--space-250)]"
        aria-describedby={hintId}
        leadingIcon={
          <Icon
            name="add"
            className="text-[color:var(--color-content-default-brand-primary)]"
          />
        }
        onClick={onDraft}
      >
        {label}
      </Button>
      <p id={hintId} className={METHOD_CARD_NOTE_CLASS}>
        {hint}
      </p>
    </div>
  );
}
MethodCardDraftRow.displayName = "MethodCardDraftRow";
