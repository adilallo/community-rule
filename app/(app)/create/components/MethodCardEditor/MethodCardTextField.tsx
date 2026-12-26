"use client";

import { memo, useId } from "react";
import TextArea from "../../../../components/controls/TextArea";
import {
  CREATE_FLOW_CARD_PART_MAX_CHARS,
  clampCreateFlowField,
} from "../../../../../lib/create/createFlowFieldLimits";
import { MethodCardFieldLabel } from "./MethodCardFieldLabel";

const NOTE_CLASS =
  "text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]";

const AREA_CLASS = {
  s: "[--field-area-min:68px] [--field-area-max:112px]",
  m: "[--field-area-min:112px] [--field-area-max:200px]",
  l: "max-md:flex-1 [--field-area-min:122px] [--field-area-max:none] md:[--field-area-min:200px] md:[--field-area-max:200px]",
} as const;

/** Figma: "Control / Text Area" (26511:551202). */
function MethodCardTextFieldComponent({
  label,
  tip,
  value,
  onChange,
  placeholder,
  writerNote,
  area = "l",
  maxLength = CREATE_FLOW_CARD_PART_MAX_CHARS,
}: {
  label: string;
  tip?: string;
  value: string;
  onChange: (_value: string) => void;
  placeholder?: string;
  /** Guidance from the library. Never saved or printed. */
  writerNote?: string;
  /** Height of the box. On phones `l` fills the space that is left. */
  area?: keyof typeof AREA_CLASS;
  maxLength?: number;
}) {
  const id = useId();
  const writerNoteId = useId();
  const grow = area === "l" ? "max-md:flex-1" : "";

  return (
    <div className={`flex flex-col gap-[var(--space-300)] ${grow}`}>
      <div className={`flex flex-col gap-[var(--space-200)] ${grow}`}>
        <MethodCardFieldLabel label={label} tip={tip} htmlFor={id} />
        <TextArea
          id={id}
          hasFormHeader={false}
          value={value}
          onChange={(event) =>
            onChange(clampCreateFlowField(event.target.value, maxLength))
          }
          maxLength={maxLength}
          placeholder={placeholder}
          containerClassName={grow}
          className={AREA_CLASS[area]}
          aria-describedby={writerNote ? writerNoteId : undefined}
        />
      </div>
      {writerNote ? (
        <p id={writerNoteId} className={NOTE_CLASS}>
          {writerNote}
        </p>
      ) : null}
    </div>
  );
}

MethodCardTextFieldComponent.displayName = "MethodCardTextField";

export const MethodCardTextField = memo(MethodCardTextFieldComponent);
