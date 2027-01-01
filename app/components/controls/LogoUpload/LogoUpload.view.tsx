"use client";

import { memo } from "react";
import CommunityMark from "../../asset/CommunityMark";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import type { LogoUploadViewProps } from "./LogoUpload.types";

const RING_WIDTH = 3;

const LINE_COLOR: Record<LogoUploadViewProps["lineTone"], string> = {
  hint: "text-[color:var(--color-content-default-tertiary)]",
  active: "text-[color:var(--color-content-default-primary)]",
  error: "text-[color:var(--color-content-default-negative-primary)]",
};

function LogoUploadView({
  layout,
  label,
  communityName,
  groupRef,
  fileInputRef,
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
  lineTone,
  isLineOnlyBelow,
  announcement,
  onFileChange,
  onDragOver,
  onDragLeave,
  onDrop,
  className,
}: LogoUploadViewProps) {
  const isPanel = layout === "panel";
  const pictureSize = isPanel ? 80 : 40;
  const ring = {
    cx: pictureSize / 2,
    cy: pictureSize / 2,
    r: (pictureSize - RING_WIDTH) / 2,
    strokeWidth: RING_WIDTH,
  };

  return (
    // The longest message at 320 leaves 2 px above and below in a box of 128.
    // In em, so the space grows with large text, which makes the box taller.
    <div
      ref={groupRef}
      role="group"
      aria-label={label}
      className={`w-full ${
        isPanel
          ? "flex min-h-[128px] items-center gap-[var(--space-400)] rounded-[var(--radius-200)] bg-[var(--color-surface-default-secondary)] px-[var(--space-400)] py-[calc(1em-12px)] text-small-paragraph md:px-[var(--space-600)]"
          : "grid grid-cols-[40px_minmax(0,1fr)] items-center gap-x-[var(--space-300)] gap-y-[var(--space-200)] md:grid-cols-[40px_auto_minmax(0,1fr)]"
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
        hidden
        accept={accept}
        onChange={onFileChange}
      />
      <div
        className={`relative shrink-0 ${isPanel ? "size-[80px]" : "size-[40px]"}`}
      >
        <div
          className={`isolate flex size-full items-center justify-center overflow-hidden rounded-full bg-[var(--color-surface-invert-brand-teal)] ${
            isPictureDimmed ? "opacity-45" : ""
          }`}
        >
          {pictureSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- file from this device or a same-origin upload
            <img
              src={pictureSrc}
              alt={pictureAlt}
              onError={onPictureError}
              className="size-full object-cover mix-blend-luminosity"
            />
          ) : (
            <CommunityMark
              name={communityName}
              className="size-[64%] text-[color:var(--color-content-invert-primary)]"
            />
          )}
        </div>
        {ringProgress !== null ? (
          <svg
            viewBox={`0 0 ${pictureSize} ${pictureSize}`}
            fill="none"
            aria-hidden="true"
            focusable="false"
            className="absolute inset-0 size-full -rotate-90"
          >
            <circle {...ring} stroke="var(--color-border-default-secondary)" />
            <circle
              {...ring}
              stroke="var(--color-border-default-brand-primary)"
              pathLength={1}
              strokeDasharray={`${ringProgress} 1`}
            />
          </svg>
        ) : null}
      </div>

      <div
        className={
          isPanel ? "flex min-w-0 flex-1 flex-col gap-[6px]" : "contents"
        }
      >
        <div className="flex items-center gap-[var(--space-100)]">
          <Button
            type="button"
            size="medium"
            buttonType={mainButton.isFilled ? "filled" : "outline"}
            leadingIcon={
              mainButton.opensFiles ? (
                <Icon name="publish" size={16} />
              ) : undefined
            }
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
          className={`min-w-0 break-words text-small-paragraph ${
            isPanel
              ? "min-h-10 md:min-h-5"
              : "col-span-2 min-h-5 max-[359px]:min-h-10 md:col-span-1 md:mt-[10px] md:-mb-[20px] md:self-start"
          } ${LINE_COLOR[lineTone]} ${isLineOnlyBelow ? "md:invisible" : ""}`}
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
