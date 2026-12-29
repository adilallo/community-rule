"use client";

import { memo, useId, useRef } from "react";
import Icon from "../../../../components/asset/icon";
import { MAX_PART_CHOICES } from "../../../../../lib/create/customMethodCardFieldBlocks";
import { AddPill } from "../AddPill";

/** The choices of an added section. Pressing one takes it off the list. */
function MethodCardChoicesFieldComponent({
  label,
  addLabel,
  removeLabel,
  choices,
  onChange,
}: {
  label: string;
  addLabel: string;
  /** Holds `{choice}`. */
  removeLabel: string;
  choices: readonly string[];
  onChange: (_choices: string[]) => void;
}) {
  const labelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);

  const focusButton = (index: number) => {
    requestAnimationFrame(() => {
      const buttons = rootRef.current?.querySelectorAll("button") ?? [];
      buttons[Math.min(index, buttons.length - 1)]?.focus();
    });
  };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-labelledby={labelId}
      className="flex flex-col gap-[var(--space-200)]"
    >
      <p
        id={labelId}
        className="text-medium-label text-[color:var(--color-content-default-primary)]"
      >
        {label}
      </p>
      <div className="flex flex-wrap items-center gap-[var(--space-200)]">
        {choices.map((choice, index) => (
          <button
            key={choice}
            type="button"
            aria-label={removeLabel.replace("{choice}", choice)}
            onClick={() => {
              onChange(choices.filter((item) => item !== choice));
              focusButton(index);
            }}
            className="inline-flex min-h-[44px] max-w-full cursor-pointer items-center gap-[var(--space-150)] rounded-[var(--radius-full)] bg-[var(--color-surface-default-secondary)] p-[var(--space-300)] text-left text-medium-label text-[color:var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">{choice}</span>
            <Icon name="close" size={16} className="shrink-0" />
          </button>
        ))}
        {choices.length < MAX_PART_CHOICES ? (
          <AddPill
            label={addLabel}
            size="m"
            className={choices.length === 0 ? "-ml-[var(--space-250)]" : ""}
            onAdd={(choice) => {
              if (!choices.includes(choice)) onChange([...choices, choice]);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

MethodCardChoicesFieldComponent.displayName = "MethodCardChoicesField";

export const MethodCardChoicesField = memo(MethodCardChoicesFieldComponent);
