import type { ChangeEventHandler, RefObject } from "react";
import type { CustomMethodCardFieldBlock } from "../../../../../lib/create/customMethodCardFieldBlocks";
import type { UploadSectionFile } from "../../hooks/useRunningUploads";

export interface CustomMethodCardFieldBlocksSummaryProps {
  blocks: CustomMethodCardFieldBlock[];
  /** When set, fields update the draft via immutable block-array replacements. */
  onBlocksChange?: (_next: CustomMethodCardFieldBlock[]) => void;
}

export type CustomMethodCardFieldBlocksSummaryFieldModalsCopy = {
  badges: { addOptionLabel: string };
  upload: {
    uploadFileInputAriaLabel: string;
    uploadHint: string;
    clearPendingUploadAriaLabel: string;
    clearPendingUploadTooltip: string;
    uploadPreviewImageAlt: string;
  };
  proportion: {
    decrementAriaLabel: string;
    incrementAriaLabel: string;
  };
};

export interface CustomMethodCardFieldBlocksSummaryViewProps {
  blocks: CustomMethodCardFieldBlock[];
  readOnly: boolean;
  emptyValue: string;
  noFileChosen: string;
  /** The name of a section nobody named: what it holds. */
  kindLabels: Record<CustomMethodCardFieldBlock["kind"], string>;
  fieldModalsCopy: CustomMethodCardFieldBlocksSummaryFieldModalsCopy;
  onPatch: (_next: CustomMethodCardFieldBlock[]) => void;
}

export type CustomMethodCardUploadBlockRowProps = {
  block: Extract<CustomMethodCardFieldBlock, { kind: "upload" }>;
  blocks: CustomMethodCardFieldBlock[];
  onPatch: (_next: CustomMethodCardFieldBlock[]) => void;
  uploadFileInputAriaLabel: string;
  uploadHint: string;
  clearPendingUploadAriaLabel: string;
  clearPendingUploadTooltip: string;
  uploadPreviewImageAlt: string;
  /** @default Stores the file as `customMethodAttachment` */
  uploadFile?: UploadSectionFile;
  /** An upload of this section still runs, also after the section was closed. */
  isUploading?: boolean;
};

export type CustomMethodCardUploadBlockRowViewProps = Omit<
  CustomMethodCardUploadBlockRowProps,
  "blocks" | "onPatch" | "uploadFile" | "isUploading"
> & {
  uploadInputRef: RefObject<HTMLInputElement | null>;
  busy: boolean;
  uploadingHint: string;
  errorMessage: string | null;
  onClearUpload: () => void;
  onFileInputChange: ChangeEventHandler<HTMLInputElement>;
  onFilesDropped: (_files: FileList) => void;
  onUploadClick: () => void;
};
