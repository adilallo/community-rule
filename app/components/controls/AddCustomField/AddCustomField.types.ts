import type { IconName } from "../../asset/icon";

export type AddCustomFieldType = "text" | "badges" | "upload" | "proportion";

/** Icons for each addable field type (wizard + summaries). */
export const ADD_CUSTOM_FIELD_TYPE_ICONS = {
  text: "text_block",
  badges: "tags",
  upload: "image",
  proportion: "percent",
} as const satisfies Record<AddCustomFieldType, IconName>;

export interface AddCustomFieldProps {
  onSelectFieldType?: (type: AddCustomFieldType) => void;
  className?: string;
}

export interface AddCustomFieldViewProps {
  onSelectFieldType?: (type: AddCustomFieldType) => void;
  fieldTypeLabels: Record<AddCustomFieldType, string>;
  className: string;
}
