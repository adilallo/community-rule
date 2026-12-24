"use client";

/**
 * Editable policy title + description for method-card Create modals in Customize mode.
 * View mode uses the title and description of the `Create` modal.
 */

import TextInput from "../../../components/controls/TextInput";
import ModalTextAreaField from "./ModalTextAreaField";

export interface MethodCardCustomizeModalHeaderProps {
  titleLabel: string;
  descriptionLabel: string;
  titleValue: string;
  descriptionValue: string;
  onTitleChange: (_value: string) => void;
  onDescriptionChange: (_value: string) => void;
  /** When false, only the policy title row is rendered (core values rename). */
  showDescription?: boolean;
}

export default function MethodCardCustomizeModalHeader({
  titleLabel,
  descriptionLabel,
  titleValue,
  descriptionValue,
  onTitleChange,
  onDescriptionChange,
  showDescription = true,
}: MethodCardCustomizeModalHeaderProps) {
  return (
    <div className="flex shrink-0 flex-col gap-4 px-2 py-3 [--field-text-inset:12px] md:px-3">
      <TextInput
        label={titleLabel}
        value={titleValue}
        onChange={(e) => onTitleChange(e.target.value)}
        inputSize="medium"
        hasHelpIcon={false}
      />
      {showDescription ? (
        <ModalTextAreaField
          label={descriptionLabel}
          value={descriptionValue}
          onChange={onDescriptionChange}
        />
      ) : null}
    </div>
  );
}
