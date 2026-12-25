"use client";

import { memo } from "react";
import Icon from "../../asset/icon";
import Vertical from "../../buttons/Vertical";
import {
  ADD_CUSTOM_FIELD_TYPE_ICONS,
  type AddCustomFieldType,
  type AddCustomFieldViewProps,
} from "./AddCustomField.types";

function FieldTypeButton({
  type,
  label,
  onSelect,
}: {
  type: AddCustomFieldType;
  label: string;
  onSelect?: (_type: AddCustomFieldType) => void;
}) {
  return (
    <Vertical type="button" ariaLabel={label} onClick={() => onSelect?.(type)}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center">
        <Icon
          name={ADD_CUSTOM_FIELD_TYPE_ICONS[type]}
          size={32}
          className="text-[var(--color-content-default-brand-primary,#fefcc9)]"
        />
      </span>
      <span className="w-full whitespace-normal break-words text-center text-[14px] font-medium leading-[18px] text-[var(--color-content-default-brand-primary,#fefcc9)]">
        {label}
      </span>
    </Vertical>
  );
}

function AddCustomFieldViewComponent({
  onSelectFieldType,
  fieldTypeLabels,
  className,
}: AddCustomFieldViewProps) {
  const expandedShellClasses = ["flex w-full shrink-0", className ?? ""]
    .join(" ")
    .trim();

  return (
    <div className={expandedShellClasses}>
      <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
        <FieldTypeButton
          type="text"
          label={fieldTypeLabels.text}
          onSelect={onSelectFieldType}
        />
        <FieldTypeButton
          type="badges"
          label={fieldTypeLabels.badges}
          onSelect={onSelectFieldType}
        />
        <FieldTypeButton
          type="upload"
          label={fieldTypeLabels.upload}
          onSelect={onSelectFieldType}
        />
        <FieldTypeButton
          type="proportion"
          label={fieldTypeLabels.proportion}
          onSelect={onSelectFieldType}
        />
      </div>
    </div>
  );
}

export const AddCustomFieldView = memo(AddCustomFieldViewComponent);
AddCustomFieldView.displayName = "AddCustomFieldView";
