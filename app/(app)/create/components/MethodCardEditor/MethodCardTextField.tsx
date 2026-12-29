"use client";

import { memo, useId } from "react";
import TextArea from "../../../../components/controls/TextArea";
import { useTranslation } from "../../../../contexts/MessagesContext";
import {
  CREATE_FLOW_CARD_PART_MAX_CHARS,
  clampCreateFlowField,
} from "../../../../../lib/create/createFlowFieldLimits";
import { useEndLeftOut } from "../../hooks/useEndLeftOut";
import { FieldNote, FieldStatus } from "../FieldNote";
import { MethodCardFieldLabel } from "./MethodCardFieldLabel";

const AREA_CLASS = {
  s: "[--field-area-min:68px] [--field-area-max:112px]",
  m: "[--field-area-min:144px] [--field-area-max:200px] md:[--field-area-min:112px]",
  l: "grow shrink-0 [--field-area-min:122px] [--field-area-max:none] md:[--field-area-min:200px]",
} as const;

/** Figma: "Control / Text Area" (26511:551202). */
function MethodCardTextFieldComponent({
  label,
  tip,
  value,
  onChange,
  placeholder,
  note,
  writerNote,
  area = "l",
  maxLength = CREATE_FLOW_CARD_PART_MAX_CHARS,
}: {
  label: string;
  tip?: string;
  value: string;
  onChange: (_value: string) => void;
  placeholder?: string;
  /** Whose words the box holds. */
  note?: string;
  /** Guidance from the library. Never saved or printed. */
  writerNote?: string;
  /** Height of the box. `l` fills the space that is left and grows with its text. */
  area?: keyof typeof AREA_CLASS;
  maxLength?: number;
}) {
  const id = useId();
  const noteId = useId();
  const writerNoteId = useId();
  const t = useTranslation("create.draftField");
  const { endLeftOut, lineRef, boxProps } = useEndLeftOut(value, maxLength);
  const grow = area === "l" ? "grow shrink-0" : "";
  const shownNote = endLeftOut ? undefined : note;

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
          aria-describedby={
            [shownNote && noteId, writerNote && writerNoteId]
              .filter(Boolean)
              .join(" ") || undefined
          }
          {...boxProps}
        />
      </div>
      {shownNote ? <FieldNote id={noteId}>{shownNote}</FieldNote> : null}
      <FieldStatus ref={lineRef}>
        {endLeftOut ? t("endLeftOut") : null}
      </FieldStatus>
      {writerNote ? (
        <FieldNote id={writerNoteId}>{writerNote}</FieldNote>
      ) : null}
    </div>
  );
}

MethodCardTextFieldComponent.displayName = "MethodCardTextField";

export const MethodCardTextField = memo(MethodCardTextFieldComponent);
