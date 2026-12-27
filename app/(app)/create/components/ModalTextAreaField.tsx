"use client";

/**
 * Shared labelled text area for create-flow modal sections.
 * Figma: "Step Modal" Text Area Section (23746:49780) when `generateDraftText`
 * is set: a field from 122px, or from 200px once the dialog is centered, with
 * the Generate draft control. Otherwise the field starts at 64px.
 */

import { memo, useId } from "react";
import Icon from "../../../components/asset/icon";
import Button from "../../../components/buttons/Button";
import TextArea from "../../../components/controls/TextArea";
import InputLabel from "../../../components/type/InputLabel";
import {
  CREATE_FLOW_CARD_PART_MAX_CHARS,
  clampCreateFlowField,
} from "../../../../lib/create/createFlowFieldLimits";
import { useTranslation } from "../../../contexts/MessagesContext";
import { useEndLeftOut } from "../hooks/useEndLeftOut";
import { FieldNote, FieldStatus } from "./FieldNote";
import { replaceTextAsTyped } from "../utils/replaceTextAsTyped";

export interface ModalTextAreaFieldProps {
  /** Label rendered above the text area. */
  label: string;
  /** Show the help "?" icon next to the label. Off until tooltip behavior ships. */
  hasHelpIcon?: boolean;
  /** Hide the label when the modal title already asks the question. */
  hideLabel?: boolean;
  /** Current text value. */
  value: string;
  /** Fired on every change with the new value (no event). */
  onChange: (_value: string) => void;
  /** Optional placeholder. */
  placeholder?: string;
  /** Disable the field. */
  disabled?: boolean;
  /** Show the text without letting it be edited. */
  readOnly?: boolean;
  /**
   * Catalog/preset copy inserted by Generate draft. When a non-empty string
   * is passed, the Figma compose field + ghost control are shown.
   */
  generateDraftText?: string;
  /** What Generate draft inserted before. Left as it was, that is a first draft too. */
  isEarlierDraftText?: (_words: string) => boolean;
  /** Visible label for the Generate draft control. */
  generateDraftLabel?: string;
  /** Hint beside Generate draft. */
  generateDraftHint?: string;
  /**
   * Shown under a filled field instead of Generate draft (picked value
   * field view).
   */
  filledHint?: string;
  /** Takes the place of `filledHint` while the field still holds our draft. */
  draftedHint?: string;
  /** Catalog guidance for the person filling the card. Never saved or published. */
  writerNote?: string;
  autoFocus?: boolean;
  className?: string;
  maxLength?: number;
  /** Show how much of `maxLength` is used, under the field. */
  showCount?: boolean;
}

function ModalTextAreaFieldComponent({
  label,
  hasHelpIcon = false,
  hideLabel = false,
  value,
  onChange,
  placeholder,
  disabled = false,
  readOnly = false,
  generateDraftText,
  isEarlierDraftText,
  generateDraftLabel,
  generateDraftHint,
  filledHint,
  draftedHint,
  writerNote,
  autoFocus = false,
  className = "",
  maxLength = CREATE_FLOW_CARD_PART_MAX_CHARS,
  showCount = true,
}: ModalTextAreaFieldProps) {
  const fieldId = useId();
  const labelId = `${fieldId}-label`;
  const locked = disabled || readOnly;
  const tDraft = useTranslation("create.draftField");
  const draftSource = generateDraftText?.trim() ?? "";
  const writerNoteId = useId();
  const words = value.trim();
  const filled = words.length > 0;
  const isFirstDraft =
    words === draftSource || Boolean(isEarlierDraftText?.(words));
  const hintWhenFilled = (isFirstDraft && draftedHint) || filledHint;
  const showFilledHint = filled && Boolean(hintWhenFilled) && !locked;
  const { endLeftOut, lineRef, boxProps } = useEndLeftOut(value, maxLength);
  const offersDraft =
    !showFilledHint && draftSource.length > 0 && Boolean(generateDraftLabel);
  // The meaning and signals steps open on a full-height field.
  const compose = offersDraft || showFilledHint || hideLabel;
  const shownHintId = showFilledHint
    ? endLeftOut
      ? undefined
      : `${fieldId}-filled-hint`
    : offersDraft && !locked && generateDraftHint
      ? `${fieldId}-draft-hint`
      : undefined;

  return (
    <div
      className={`flex flex-col ${compose ? "shrink-0 grow gap-[var(--space-300)]" : "gap-[var(--space-200)]"} ${className}`.trim()}
    >
      {hideLabel ? null : (
        <InputLabel
          id={labelId}
          htmlFor={fieldId}
          label={label}
          hasHelpIcon={hasHelpIcon}
          tone="primary"
          className="[&_label]:text-medium-label"
        />
      )}
      <TextArea
        id={fieldId}
        hasFormHeader={false}
        value={value}
        onChange={(e) =>
          onChange(clampCreateFlowField(e.target.value, maxLength))
        }
        containerClassName={compose ? "grow shrink-0" : ""}
        className={
          compose
            ? "grow shrink-0 [--field-area-min:122px] [--field-area-max:none] md:[--field-area-min:200px]"
            : ""
        }
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        autoFocus={autoFocus}
        maxLength={maxLength}
        textHint={
          showCount
            ? tDraft("characterCountTemplate")
                .replace("{current}", String(value.length))
                .replace("{max}", String(maxLength))
            : undefined
        }
        aria-label={hideLabel ? label : undefined}
        aria-describedby={
          [writerNote ? writerNoteId : undefined, shownHintId]
            .filter(Boolean)
            .join(" ") || undefined
        }
        {...boxProps}
      />
      {offersDraft && !locked ? (
        <div className="flex items-center">
          <Button
            buttonType="ghost"
            size="small"
            className="-ml-[var(--space-250)]"
            onClick={() => replaceTextAsTyped(fieldId, draftSource, onChange)}
            leadingIcon={
              <Icon
                name="add"
                className="text-[color:var(--color-content-default-brand-primary)]"
              />
            }
          >
            {generateDraftLabel}
          </Button>
          {generateDraftHint ? (
            <FieldNote id={`${fieldId}-draft-hint`}>
              {generateDraftHint}
            </FieldNote>
          ) : null}
        </div>
      ) : null}
      {showFilledHint && !endLeftOut ? (
        <FieldNote id={`${fieldId}-filled-hint`}>{hintWhenFilled}</FieldNote>
      ) : null}
      <FieldStatus ref={lineRef}>
        {endLeftOut ? tDraft("endLeftOut") : null}
      </FieldStatus>
      {writerNote ? (
        <FieldNote id={writerNoteId}>{writerNote}</FieldNote>
      ) : null}
    </div>
  );
}

ModalTextAreaFieldComponent.displayName = "ModalTextAreaField";

export default memo(ModalTextAreaFieldComponent);
