"use client";

import { memo, useCallback, useId, useState } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import UploadView from "./Upload.view";
import type { UploadStateValue } from "../../../../lib/propNormalization";
import type { UploadProps } from "./Upload.types";

/**
 * Figma: "Control / Upload" (19855:13998). Click-to-upload tile with a label
 * and hint text used to add an image from the user's device.
 */
const UploadContainer = memo<UploadProps>(
  ({
    state = "default",
    hasLabel,
    label,
    hasHelpIcon = true,
    hintText,
    buttonLabel,
    previewSrc,
    previewAlt,
    fileName,
    onClick,
    onFiles,
    statusMessage,
    fullWidth,
    buttonSize = "large",
    className = "",
  }) => {
    const t = useTranslation("controlsChrome");
    // The address, not a yes or no, so the next picture shows at once.
    const [failedSrc, setFailedSrc] = useState<string>();
    const hasFailed = previewSrc !== undefined && previewSrc === failedSrc;
    const uploadButtonLabel =
      (hasFailed ? undefined : buttonLabel) ?? t("uploadButton");
    const [dragOver, setDragOver] = useState(false);
    const hintId = useId();

    const visualState: UploadStateValue =
      dragOver && state !== "disabled" && state !== "uploading"
        ? "dragover"
        : state;

    const preventBrowse = useCallback(
      (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
      },
      [],
    );

    const handleDragOver = useCallback(
      (event: React.DragEvent<HTMLDivElement>) => {
        preventBrowse(event);
        if (state === "disabled") return;
        setDragOver(true);
      },
      [preventBrowse, state],
    );

    const handleDragLeave = useCallback(
      (event: React.DragEvent<HTMLDivElement>) => {
        preventBrowse(event);
        const related = event.relatedTarget;
        if (related instanceof Node && event.currentTarget.contains(related)) {
          return;
        }
        setDragOver(false);
      },
      [preventBrowse],
    );

    const handleDrop = useCallback(
      (event: React.DragEvent<HTMLDivElement>) => {
        preventBrowse(event);
        setDragOver(false);
        if (state === "disabled" || state === "uploading") {
          return;
        }
        const files = event.dataTransfer.files;
        if (files && files.length > 0) onFiles?.(files);
      },
      [onFiles, preventBrowse, state],
    );

    return (
      <UploadView
        state={visualState}
        hasLabel={hasLabel ?? Boolean(label)}
        label={label}
        hasHelpIcon={hasHelpIcon}
        hintText={
          visualState === "dragover"
            ? t("uploadDragOverHint")
            : (hintText ?? t("uploadHintDefault"))
        }
        hintId={hintId}
        uploadButtonLabel={uploadButtonLabel}
        previewSrc={hasFailed ? undefined : previewSrc}
        onPreviewError={() => setFailedSrc(previewSrc)}
        previewAlt={previewAlt ?? t("uploadAriaLabel")}
        fileName={fileName}
        onClick={onClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        statusMessage={statusMessage}
        fullWidth={fullWidth}
        buttonSize={buttonSize}
        className={className}
      />
    );
  },
);

UploadContainer.displayName = "Upload";

export default UploadContainer;
