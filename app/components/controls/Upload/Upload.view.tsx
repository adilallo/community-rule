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
  onPreviewError,
  fileName,
  onClick,
  onDragOver,
  onDragLeave,
  onDrop,
  statusMessage,
  fullWidth,
  buttonSize,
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

  const hint = isUploading || isError || !hasPreview ? hintText : fileName;

  return (
    <div
      className={`relative flex w-full flex-col items-start gap-[var(--space-300)] ${className}`}
      data-figma-node="19855:13998"
    >
      {hasLabel && label ? (
        <InputLabel label={label} hasHelpIcon={hasHelpIcon} tone="primary" />
      ) : null}

      <div
        className={`mx-auto box-border flex w-full ${
          fullWidth ? "" : "max-w-[474px]"
        } min-w-0 shrink-0 flex-wrap items-center rounded-[var(--radius-200)] bg-[var(--color-surface-default-secondary)] ${
          hasPreview
            ? "min-h-[176px] justify-start gap-[var(--space-300)] px-[var(--space-400)] py-[var(--space-600)] md:gap-[var(--space-600)] md:px-[var(--space-600)]"
            : "min-h-[140px] content-center justify-center gap-x-[var(--space-600)] gap-y-[var(--space-300)] px-[var(--space-600)] py-[var(--space-400)]"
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
              onError={onPreviewError}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}

        <Button
          size={buttonSize}
          className={hasPreview ? "" : "self-baseline"}
          onClick={onClick}
          disabled={isDisabled || isUploading}
          aria-describedby={hintId}
          leadingIcon={<Icon name="publish" />}
        >
          {uploadButtonLabel}
        </Button>

        <p
          id={hintId}
          className={`min-w-0 ${
            hasPreview ? "flex-[1_1_80px]" : "flex-[1_1_160px] self-baseline"
          } whitespace-pre-wrap break-words text-small-paragraph ${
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
