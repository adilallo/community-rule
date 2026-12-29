"use client";

import { memo, useId, useState } from "react";
import Chip from "../../../../components/controls/Chip";
import { MAX_PART_CHOICES } from "../../../../../lib/create/customMethodCardFieldBlocks";
import { AddPill } from "../AddPill";
import { FieldNote } from "../FieldNote";

/** The choices of an added section. */
function MethodCardChoicesFieldComponent({
  label,
  addLabel,
  hint,
  choices,
  onChange,
}: {
  /** For screen readers, the row of chips has no words over it. */
  label: string;
  addLabel: string;
  hint: string;
  choices: readonly string[];
  onChange: (_choices: string[]) => void;
}) {
  const hintId = useId();
  // A choice that is off is not stored. It keeps its place here until the
  // section closes, so a wrong tap can be taken back.
  const [seen, setSeen] = useState(choices);
  const row = [...seen, ...choices.filter((choice) => !seen.includes(choice))];
  const isFull = choices.length >= MAX_PART_CHOICES;

  const pick = (picked: (_choice: string) => boolean, onRow = row) => {
    setSeen(onRow);
    onChange(onRow.filter(picked));
  };

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={hintId}
      className="flex flex-col gap-[var(--space-600)]"
    >
      <div className="flex flex-wrap items-center gap-[var(--space-200)]">
        {row.map((choice) => {
          const isPicked = choices.includes(choice);
          return (
            <Chip
              key={choice}
              label={choice}
              selected={isPicked}
              disabled={isFull && !isPicked}
              onClick={() =>
                pick((item) =>
                  item === choice ? !isPicked : choices.includes(item),
                )
              }
              className="max-w-full"
            />
          );
        })}
        {isFull ? null : (
          <AddPill
            label={addLabel}
            className={row.length === 0 ? "-ml-[var(--space-250)]" : ""}
            onAdd={(added) =>
              pick(
                (item) => item === added || choices.includes(item),
                row.includes(added) ? row : [...row, added],
              )
            }
          />
        )}
      </div>
      <FieldNote id={hintId}>{hint}</FieldNote>
    </div>
  );
}

MethodCardChoicesFieldComponent.displayName = "MethodCardChoicesField";

export const MethodCardChoicesField = memo(MethodCardChoicesFieldComponent);
