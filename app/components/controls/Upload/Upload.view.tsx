"use client";

import { memo } from "react";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import InputLabel from "../../type/InputLabel";
import type { UploadViewProps } from "./Upload.types";

function UploadView({
  state,
  hasLabel,
  label,
  hasHelpIcon,
  hintText,
  hintId,
  uploadButtonLabel,
  previewSrc,
  previewAlt,
  fileName,
  onClick,
  onDragOver,
  onDragLeave,
  onDrop,
  statusMessage,
  className = "",
}: UploadViewProps) {
  const isDisabled = state === "disabled";
  const isUploading = state === "uploading";
  const isError = state === "error";
  const hasPreview = Boolean(previewSrc);

  const edge =
    state === "dragover"
      ? "border-2 border-dashed border-[var(--color-border-default-brand-primary)]"
      : isError
        ? "border-2 border-[var(--color-border-default-negative-primary)]"
        : "";

  const hint =
    isUploading || isError || !hasPreview || !fileName ? hintText : fileName;

  return (
    <div
      className={`relative flex w-full flex-col items-start gap-[var(--space-300)] ${className}`}
      data-figma-node="19855:13998"
    >
      {hasLabel && label ? (
        <InputLabel label={label} hasHelpIcon={hasHelpIcon} tone="primary" />
      ) : null}

      <div
        className={`mx-auto box-border flex w-full max-w-[474px] min-w-0 shrink-0 flex-wrap items-center justify-center gap-[var(--space-600)] rounded-[var(--radius-200)] bg-[var(--color-surface-default-secondary)] px-[var(--space-600)] ${
          hasPreview ? "min-h-[176px] py-[var(--space-600)]" : "h-[140px]"
        } ${edge}`}
        onDragOver={onDragOver}
        onDragEnter={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {hasPreview ? (
          <div className="relative size-[80px] shrink-0 overflow-hidden rounded-full bg-[var(--color-surface-invert-primary)]">
            {/* eslint-disable-next-line @next/next/no-img-element -- user/device file or same-origin upload URL */}
            <img
              src={previewSrc}
              alt={previewAlt}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}

        <Button
          size="large"
          onClick={onClick}
          disabled={isDisabled || isUploading}
          aria-describedby={hintId}
          leadingIcon={hasPreview ? undefined : <Icon name="publish" />}
        >
          {uploadButtonLabel}
        </Button>

        <p
          id={hintId}
          className={`min-w-0 flex-[1_1_160px] whitespace-pre-wrap break-words text-small-paragraph ${
            isDisabled
              ? "text-[color:var(--color-content-default-tertiary)]"
              : "text-[color:var(--color-content-default-primary)]"
          }`}
          role={isError ? "alert" : undefined}
        >
          {hint}
        </p>
      </div>
      {statusMessage ? (
        <p className="sr-only" role="status" aria-live="polite">
          {statusMessage}
        </p>
      ) : null}
    </div>
  );
}

UploadView.displayName = "UploadView";

export default memo(UploadView);
