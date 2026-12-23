"use client";

import { memo } from "react";
import Upload from "../../../../components/controls/Upload";
import Icon from "../../../../components/asset/icon";
import InputLabel from "../../../../components/type/InputLabel";
import { CUSTOM_ATTACHMENT_ACCEPT } from "../../../../../lib/create/createFlowUploadValidation";
import type { CustomMethodCardUploadBlockRowViewProps } from "./CustomMethodCardFieldBlocksSummary.types";

function CustomMethodCardUploadBlockRowViewComponent({
  block,
  uploadFileInputAriaLabel,
  uploadHint,
  clearPendingUploadAriaLabel,
  clearPendingUploadTooltip,
  uploadPreviewImageAlt,
  noFileChosen,
  uploadInputRef,
  busy,
  uploadingHint,
  errorMessage,
  onClearUpload,
  onFileInputChange,
  onFilesDropped,
  onUploadClick,
}: CustomMethodCardUploadBlockRowViewProps) {
  const displayName = block.fileName?.trim() ? block.fileName : noFileChosen;
  const assetUrlTrimmed = block.assetUrl?.trim() ?? "";
  const hasAsset = assetUrlTrimmed.length > 0;

  return (
    <div className="flex flex-col gap-2">
      <InputLabel
        label={block.blockTitle}
        size="s"
        palette="default"
      />
      {!hasAsset ? (
        <p className="font-[family-name:var(--font-body)] text-[length:var(--font-size-body-m)] text-[var(--color-content-default-secondary)]">
          {displayName}
        </p>
      ) : null}
      <input
        ref={uploadInputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        accept={CUSTOM_ATTACHMENT_ACCEPT}
        aria-label={uploadFileInputAriaLabel}
        onChange={onFileInputChange}
      />
      {hasAsset ? (
        <div className="relative inline-block max-w-full">
          <button
            type="button"
            onClick={onClearUpload}
            className="absolute right-[8px] top-[8px] z-[1] flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-full bg-[var(--color-surface-default-secondary)] text-[color:var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
            aria-label={clearPendingUploadAriaLabel}
            title={clearPendingUploadTooltip}
          >
            <Icon name="close" size={16} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- same-origin upload URL */}
          <img
            src={assetUrlTrimmed}
            alt={uploadPreviewImageAlt}
            className="max-h-[160px] max-w-full rounded-[var(--radius-200)] object-contain"
          />
        </div>
      ) : (
        <Upload
          hasHelpIcon={false}
          state={
            errorMessage ? "error" : busy ? "uploading" : "default"
          }
          hintText={
            errorMessage
              ? errorMessage
              : busy
                ? uploadingHint
                : uploadHint
          }
          statusMessage={errorMessage ?? (busy ? uploadingHint : undefined)}
          onClick={onUploadClick}
          onFiles={onFilesDropped}
        />
      )}
    </div>
  );
}

export const CustomMethodCardUploadBlockRowView = memo(
  CustomMethodCardUploadBlockRowViewComponent,
);
CustomMethodCardUploadBlockRowView.displayName =
  "CustomMethodCardUploadBlockRowView";
