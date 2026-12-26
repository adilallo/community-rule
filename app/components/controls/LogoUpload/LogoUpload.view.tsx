"use client";

import { memo } from "react";
import CommunityMark from "../../asset/CommunityMark";
import Button from "../../buttons/Button";
import type { LogoUploadViewProps } from "./LogoUpload.types";

function LogoUploadView({
  layout,
  label,
  communityName,
  groupRef,
  fileInputRef,
  fileInputLabel,
  accept,
  pictureSrc,
  pictureAlt,
  onPictureError,
  isPictureDimmed,
  ringProgress,
  isDraggedOver,
  mainButton,
  secondButton,
  line,
  lineId,
  isLineError,
  isLineOnlyBelow,
  announcement,
  onFileChange,
  onDragOver,
  onDragLeave,
  onDrop,
  className,
}: LogoUploadViewProps) {
  const isPanel = layout === "panel";
  const lineColor = isLineError
    ? "text-[color:var(--color-content-default-negative-primary)]"
    : isPanel
      ? "text-[color:var(--color-content-default-primary)]"
      : "text-[color:var(--color-content-default-tertiary)]";

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={label}
      className={`flex w-full ${
        isPanel
          ? "h-[128px] items-center gap-[var(--space-400)] rounded-[var(--radius-200)] bg-[var(--color-surface-default-secondary)] px-[var(--space-400)] md:gap-[var(--space-600)] md:px-[var(--space-600)]"
          : "items-start gap-[var(--space-300)]"
      } ${
        isDraggedOver
          ? `outline-2 outline-dashed outline-[var(--color-border-default-brand-primary)] ${
              isPanel ? "-outline-offset-2" : "outline-offset-4"
            }`
          : ""
      } ${className}`}
      onDragOver={onDragOver}
      onDragEnter={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      data-figma-node="28853:425418"
    >
      <input
        ref={fileInputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        accept={accept}
        aria-label={fileInputLabel}
        onChange={onFileChange}
      />
      <div
        className={`relative shrink-0 ${isPanel ? "size-[80px]" : "size-[40px]"}`}
      >
        {pictureSrc ? (
          // eslint-disable-next-line @next/next/no-img-element -- file from this device or a same-origin upload
          <img
            src={pictureSrc}
            alt={pictureAlt}
            onError={onPictureError}
            className={`size-full rounded-full bg-[var(--color-surface-invert-primary)] object-cover ${
              isPictureDimmed ? "opacity-50" : ""
            }`}
          />
        ) : (
          <CommunityMark
            name={communityName}
            className="size-full text-[color:var(--color-surface-invert-brand-primary)]"
          />
        )}
        {ringProgress !== null ? (
          <svg
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden="true"
            focusable="false"
            className="absolute inset-0 size-full -rotate-90"
          >
            <circle
              cx="40"
              cy="40"
              r="38"
              strokeWidth="4"
              stroke="var(--color-border-default-secondary)"
            />
            <circle
              cx="40"
              cy="40"
              r="38"
              strokeWidth="4"
              stroke="var(--color-border-default-brand-primary)"
              pathLength={1}
              strokeDasharray={`${ringProgress} 1`}
            />
          </svg>
        ) : null}
      </div>

      <div
        className={`flex min-w-0 flex-1 ${
          isPanel
            ? "flex-col gap-[var(--space-200)]"
            : "flex-col gap-[var(--space-200)] md:flex-row md:items-baseline md:gap-[var(--space-300)]"
        }`}
      >
        <div className="flex shrink-0 items-center gap-[var(--space-200)]">
          <Button
            type="button"
            size="medium"
            buttonType={isPanel ? "filled" : "outline"}
            className="w-[108px]"
            onClick={mainButton.onClick}
            aria-describedby={line ? lineId : undefined}
          >
            {mainButton.label}
          </Button>
          {secondButton ? (
            <Button
              type="button"
              size="medium"
              buttonType="ghost"
              onClick={secondButton.onClick}
            >
              {secondButton.label}
            </Button>
          ) : null}
        </div>
        {/* Beside the buttons a second line of words hangs into the space below, so the next field stays where it is. */}
        <p
          id={lineId}
          className={`min-h-10 min-w-0 break-words text-small-paragraph md:min-h-5 ${
            isPanel ? "" : "md:-mb-[20px]"
          } ${lineColor} ${isLineOnlyBelow ? "md:invisible" : ""}`}
        >
          {line}
        </p>
      </div>
      <p className="sr-only" role="status">
        {announcement}
      </p>
    </div>
  );
}

LogoUploadView.displayName = "LogoUploadView";

export default memo(LogoUploadView);
