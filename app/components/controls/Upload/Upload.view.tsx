"use client";

import { memo } from "react";
import InputLabel from "../../type/InputLabel";
import type { UploadViewProps } from "./Upload.types";

function PublishIcon({ className }: { className: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <path
        d="M12 19V5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 12l7-7 7 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5 21h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UploadView({
  state,
  hasLabel,
  label,
  showHelpIcon = true,
  hintText,
  uploadButtonLabel,
  uploadAriaLabel,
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
  const isDragOver = state === "dragover";
  const isError = state === "error";
  const hasPreview =
    typeof previewSrc === "string" && previewSrc.length > 0;
  const buttonEnabled = !isDisabled && !isUploading;

  const buttonBgClass = buttonEnabled
    ? "bg-[var(--color-surface-invert-primary)]"
    : "bg-[var(--color-surface-default-secondary)]";

  const buttonTextColor = buttonEnabled
    ? "text-[color:var(--color-content-invert-primary)]"
    : "text-[color:var(--color-content-invert-tertiary)]";

  const descriptionTextColor =
    isUploading || isDragOver
      ? "text-[color:var(--color-content-invert-primary)]"
      : isDisabled
        ? "text-[color:var(--color-content-default-tertiary)]"
        : "text-[color:var(--color-content-default-primary)]";

  const iconColor = buttonEnabled
    ? "text-[color:var(--color-content-invert-primary)]"
    : "text-[color:var(--color-content-invert-tertiary)]";

  const zoneBorder = isDragOver
    ? "border-2 border-dashed border-[#fdfaa8]"
    : isError
      ? "border-2 border-solid border-[var(--color-border-default-negative-primary)]"
      : "";

  const zoneHeight = hasPreview
    ? "min-h-[176px] h-auto py-[var(--space-600)]"
    : "h-[140px] py-0";

  const hint =
    isUploading || isError || !hasPreview || !fileName ? hintText : fileName;

  return (
    <div
      className={`flex flex-col gap-[var(--space-300)] items-start relative w-full ${className}`}
    >
      {hasLabel && label ? (
        <InputLabel
          label={label}
          helpIcon={showHelpIcon}
          asterisk={false}
          helperText={false}
          size="s"
          palette="default"
        />
      ) : null}

      <div
        className={`bg-[var(--color-surface-default-secondary)] mx-auto box-border flex w-full max-w-[474px] min-w-0 shrink-0 flex-wrap items-center justify-center gap-[24px] rounded-[var(--radius-200)] px-[var(--space-600)] ${zoneHeight} ${zoneBorder} ${
          state === "focus" ? "shadow-[var(--shadow-focus-default)]" : ""
        }`}
        onDragOver={onDragOver}
        onDragEnter={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {hasPreview ? (
          <div
            className="relative size-[80px] shrink-0 overflow-hidden rounded-full bg-[var(--color-surface-invert-brand-teal)]"
            aria-hidden={false}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- user/device file or same-origin upload URL */}
            <img
              src={previewSrc}
              alt={previewAlt}
              className="h-full w-full object-cover opacity-70 mix-blend-color-burn"
            />
          </div>
        ) : null}

        <button
          type="button"
          onClick={onClick}
          disabled={!buttonEnabled}
          className={`${buttonBgClass} flex gap-[var(--space-150)] items-center justify-center overflow-clip px-[var(--space-400)] py-[var(--space-300)] rounded-[var(--radius-full)] shrink-0 hover:opacity-80 transition-opacity ${
            state === "hover" ? "opacity-80" : ""
          } ${state === "active" ? "scale-[0.98]" : ""}`}
          aria-label={uploadAriaLabel}
        >
          {hasPreview ? null : (
            <div className={`relative shrink-0 size-[20px] ${iconColor}`}>
              <PublishIcon className="size-full" />
            </div>
          )}
          <div
            className={`flex flex-col font-medium justify-center leading-[0] relative shrink-0 text-[length:var(--sizing-400)] ${buttonTextColor}`}
          >
            <p className="leading-[20px]">{uploadButtonLabel}</p>
          </div>
        </button>

        <div
          className={`flex min-w-0 flex-[1_1_160px] flex-col font-normal min-h-[32px] justify-center leading-[0] relative text-[length:var(--sizing-350)] ${descriptionTextColor}`}
          role={isError ? "alert" : undefined}
        >
          <p className="leading-[20px] whitespace-pre-wrap break-all">
            {hint}
          </p>
        </div>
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
