"use client";

import { memo, useRef, useState } from "react";
import Icon from "../../../components/asset/icon";
import Button from "../../../components/buttons/Button";
import {
  CREATE_FLOW_BADGE_OPTION_MAX_CHARS,
  clampCreateFlowField,
} from "../../../../lib/create/createFlowFieldLimits";
import type { ChipSizeValue } from "../../../../lib/propNormalization";

/** A button that becomes a small field and adds what was typed to a row of chips. */
function AddPillComponent({
  label,
  placeholder = label,
  size = "s",
  className = "",
  onAdd,
}: {
  label: string;
  placeholder?: string;
  size?: ChipSizeValue;
  className?: string;
  /** Gets the trimmed words, never empty ones. */
  onAdd: (_words: string) => void;
}) {
  const [draft, setDraft] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);

  const close = (words: string, focusButton: boolean) => {
    setIsAdding(false);
    setDraft("");
    if (words.trim()) onAdd(words.trim());
    if (focusButton) {
      requestAnimationFrame(() =>
        rootRef.current?.querySelector("button")?.focus(),
      );
    }
  };

  return (
    <span ref={rootRef} className={`inline-flex max-w-full ${className}`}>
      {isAdding ? (
        <input
          type="text"
          autoFocus
          value={draft}
          maxLength={CREATE_FLOW_BADGE_OPTION_MAX_CHARS}
          onChange={(event) =>
            setDraft(
              clampCreateFlowField(
                event.target.value,
                CREATE_FLOW_BADGE_OPTION_MAX_CHARS,
              ),
            )
          }
          onBlur={() => close(draft, false)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              close(draft, true);
            } else if (event.key === "Escape") {
              // Handled here, so the dialog around it stays open.
              event.preventDefault();
              close("", true);
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className={`min-w-0 max-w-full rounded-[var(--radius-full)] bg-[var(--color-surface-default-secondary)] px-[var(--space-300)] ${size === "m" ? "h-[44px] text-medium-paragraph" : "h-[30px] text-x-small-paragraph"} text-[color:var(--color-content-default-primary)] caret-[var(--color-content-default-brand-secondary)] outline-none placeholder:text-[color:var(--color-content-default-tertiary)] focus-visible:shadow-[var(--shadow-focus-default)]`}
        />
      ) : (
        <Button
          buttonType="ghost"
          size="small"
          onClick={() => setIsAdding(true)}
          leadingIcon={
            <Icon
              name="add"
              className="text-[color:var(--color-content-default-brand-primary)]"
            />
          }
        >
          {label}
        </Button>
      )}
    </span>
  );
}

AddPillComponent.displayName = "AddPill";

export const AddPill = memo(AddPillComponent);
