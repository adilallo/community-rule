"use client";

import { memo, useCallback, useState } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import UploadView from "./Upload.view";
import type { UploadStateValue } from "../../../../lib/propNormalization";
import type { UploadProps } from "./Upload.types";

/**
 * Figma: "Control / Upload". Click-to-upload tile with a label
 * and hint text used to add an image from the user's device.
 */
const UploadContainer = memo<UploadProps>(
  ({
    active = true,
    state,
    hasLabel,
    label,
    showHelpIcon = true,
    hintText,
    buttonLabel,
    previewSrc,
    previewAlt,
    fileName,
    onClick,
    onFiles,
    statusMessage,
    className = "",
  }) => {
    const t = useTranslation("controlsChrome");
    const resolvedState: UploadStateValue =
      state ?? (active ? "default" : "disabled");
    const uploadButtonLabel = buttonLabel ?? t("uploadButton");
    const [dragOver, setDragOver] = useState(false);

    const visualState: UploadStateValue =
      dragOver &&
      resolvedState !== "disabled" &&
      resolvedState !== "uploading"
        ? "dragover"
        : resolvedState;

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
        if (resolvedState === "disabled") return;
        setDragOver(true);
      },
      [preventBrowse, resolvedState],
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
        if (resolvedState === "disabled" || resolvedState === "uploading") {
          return;
        }
        const files = event.dataTransfer.files;
        if (files && files.length > 0) onFiles?.(files);
      },
      [onFiles, preventBrowse, resolvedState],
    );

    return (
      <UploadView
        state={visualState}
        hasLabel={hasLabel ?? Boolean(label)}
        label={label}
        showHelpIcon={showHelpIcon}
        hintText={
          visualState === "dragover"
            ? t("uploadDragOverHint")
            : (hintText ?? t("uploadHintDefault"))
        }
        uploadButtonLabel={uploadButtonLabel}
        uploadAriaLabel={uploadButtonLabel}
        previewSrc={previewSrc}
        previewAlt={previewAlt ?? t("uploadAriaLabel")}
        fileName={fileName}
        onClick={onClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        statusMessage={statusMessage}
        className={className}
      />
    );
  },
);

UploadContainer.displayName = "Upload";

export default UploadContainer;
