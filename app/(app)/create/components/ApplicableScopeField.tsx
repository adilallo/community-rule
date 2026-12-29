"use client";

/**
 * The scope of a decision agreement, in the card editor. Pairs an `InputLabel` with a horizontally-wrapping list of
 * toggle-chips plus an inline "+ Add" affordance that reveals a pill text input
 * for creating new scope values. A conflict agreement writes its scope as text
 * instead (Figma `20874:172292`).
 */

import { memo, useId } from "react";
import Chip from "../../../components/controls/Chip";
import HelpTip from "../../../components/controls/HelpTip";
import InputLabel from "../../../components/type/InputLabel";
import type { ChipSizeValue } from "../../../../lib/propNormalization";
import { AddPill } from "./AddPill";
import { FieldNote } from "./FieldNote";

export interface ApplicableScopeFieldProps {
  /** Label rendered above the capsule row. */
  label: string;
  /** Text for the "+ Add …" affordance (e.g. "Add Applicable Scope"). */
  addLabel: string;
  /**
   * The full list of chip values shown to the user. Each value is a unique
   * string (chip label).
   */
  scopes: string[];
  /** Values currently toggled on (rendered in the Chip "Selected" state). */
  selectedScopes: string[];
  /** Fired when a chip is clicked; caller toggles inclusion in `selectedScopes`. */
  onToggleScope: (_scope: string) => void;
  /**
   * Fired when the user submits a new scope via the inline input. Duplicate
   * values (already in `scopes`) are filtered out before the callback fires.
   */
  onAddScope: (_scope: string) => void;
  /**
   * Optional placeholder for the inline input. Defaults to `addLabel`.
   */
  inputPlaceholder?: string;
  /** When true, scope chips and add affordance are non-interactive. */
  readOnly?: boolean;
  /** Marks the field Optional beside its label. */
  optional?: boolean;
  /** Opens from an icon after the label's last word. */
  tip?: string;
  /**
   * "m" is 44px tall, for a view that holds nothing but the scopes.
   * @default "s"
   */
  size?: ChipSizeValue;
  /** Whose scopes these are, on a line under them. */
  note?: string;
  className?: string;
}

function ApplicableScopeFieldComponent({
  label,
  addLabel,
  scopes,
  selectedScopes,
  onToggleScope,
  onAddScope,
  inputPlaceholder,
  readOnly = false,
  optional = false,
  tip,
  size = "s",
  note,
  className = "",
}: ApplicableScopeFieldProps) {
  const labelId = useId();
  const noteId = useId();

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={note ? noteId : undefined}
      className={`flex flex-col gap-2 ${className}`.trim()}
    >
      {tip ? (
        <HelpTip
          name={label}
          tip={tip}
          className="text-medium-label text-[color:var(--color-content-default-primary)]"
        >
          <span id={labelId}>{label}</span>
        </HelpTip>
      ) : (
        <InputLabel
          id={labelId}
          label={label}
          size="s"
          tone="primary"
          hasOptionalText={optional}
          className="[&_p]:text-medium-label"
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {scopes.map((scope) => {
          const isSelected = selectedScopes.includes(scope);
          return (
            <Chip
              key={scope}
              label={scope}
              selected={isSelected}
              palette="default"
              size={size}
              disabled={readOnly}
              onClick={() => !readOnly && onToggleScope(scope)}
              className="max-w-full"
            />
          );
        })}
        {readOnly ? null : (
          <AddPill
            label={addLabel}
            placeholder={inputPlaceholder}
            size={size}
            onAdd={(scope) => {
              if (!scopes.includes(scope)) onAddScope(scope);
            }}
          />
        )}
      </div>
      {note ? <FieldNote id={noteId}>{note}</FieldNote> : null}
    </div>
  );
}

ApplicableScopeFieldComponent.displayName = "ApplicableScopeField";

export default memo(ApplicableScopeFieldComponent);
