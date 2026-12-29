"use client";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { COMMUNITY_AVATAR_ACCEPT } from "../../../../lib/create/createFlowUploadValidation";
import LogoUploadView from "./LogoUpload.view";
import type {
  LogoUploadButtonView,
  LogoUploadMainButtonView,
  LogoUploadProps,
} from "./LogoUpload.types";

/** A press meant for Cancel can land on the Remove that has just appeared. */
const REMOVE_GUARD_MS = 1000;

/**
 * Figma: "Control / Logo Upload" (28853:425418). Picks, replaces and removes a
 * community's logo. The picture, the buttons and the line keep their place and
 * size in every state.
 */
const LogoUploadContainer = memo<LogoUploadProps>(
  ({
    layout = "panel",
    label,
    communityName,
    logoUrl,
    isGone = false,
    status,
    hint,
    onFile,
    onCancel,
    onRetry,
    onRemove,
    className = "",
  }) => {
    const words = useMessages().logoUpload;
    const lineId = useId();
    const groupRef = useRef<HTMLDivElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [isDraggedOver, setIsDraggedOver] = useState(false);
    const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

    const isSending = status.kind === "sending";
    /** Until the ring shows, only the picture has changed. */
    const showsUpload = isSending && status.hasRing;
    const failure = status.kind === "failed" ? status.reason : null;
    const failedToSend = failure === "failed";

    const justAdded =
      status.kind === "added" && status.url === logoUrl ? status : null;
    const storedSrc =
      justAdded?.previewUrl ?? (isGone ? null : logoUrl || null);
    const logoSrc = storedSrc !== brokenSrc ? storedSrc : null;
    const hasLogo = logoSrc !== null;
    const pictureSrc = isSending ? status.previewUrl : logoSrc;

    const showsRemove = hasLogo && !showsUpload && !failedToSend;
    const removeShownAtRef = useRef(0);
    useEffect(() => {
      if (showsRemove) removeShownAtRef.current = Date.now();
    }, [showsRemove]);

    /** The pressed button is about to go away, and focus with it. */
    const focusMainButton = () =>
      groupRef.current?.querySelector("button")?.focus();

    const pickFile = () => fileInputRef.current?.click();
    const mainButton: LogoUploadMainButtonView = {
      ...(showsUpload
        ? { label: words.cancel, onClick: onCancel }
        : failedToSend
          ? { label: words.tryAgain, onClick: onRetry }
          : {
              label: hasLogo ? words.replace : words.upload,
              onClick: pickFile,
            }),
      isFilled: layout === "panel" && !showsUpload && !hasLogo,
      opensFiles: !showsUpload && !failedToSend,
    };

    let secondButton: LogoUploadButtonView | null = null;
    if (failedToSend) {
      secondButton = {
        label: words.cancel,
        onClick: () => {
          focusMainButton();
          onCancel();
        },
      };
    } else if (showsRemove) {
      secondButton = {
        label: words.remove,
        onClick: () => {
          if (Date.now() - removeShownAtRef.current < REMOVE_GUARD_MS) return;
          focusMainButton();
          onRemove();
        },
      };
    }

    const errorLine =
      failure === null
        ? isGone && !isSending && !justAdded
          ? words.gone
          : null
        : failure === "failed" && hasLogo
          ? words.failedOldKept
          : words[failure];
    const uploadLine = showsUpload
      ? status.isSlow
        ? words.stillUploading
        : words.uploading
      : null;
    const restingLine = hint ?? words.formats;

    const handleFileChange = useCallback(
      (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) onFile(file);
      },
      [onFile],
    );

    const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDraggedOver(true);
    }, []);

    const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      const { relatedTarget } = event;
      if (
        relatedTarget instanceof Node &&
        event.currentTarget.contains(relatedTarget)
      ) {
        return;
      }
      setIsDraggedOver(false);
    }, []);

    const handleDrop = useCallback(
      (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
        setIsDraggedOver(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      },
      [onFile],
    );

    return (
      <LogoUploadView
        layout={layout}
        label={label}
        communityName={communityName}
        groupRef={groupRef}
        fileInputRef={fileInputRef}
        accept={COMMUNITY_AVATAR_ACCEPT}
        pictureSrc={pictureSrc}
        pictureAlt={words.previewAlt}
        onPictureError={() => setBrokenSrc(pictureSrc)}
        isPictureDimmed={showsUpload}
        ringProgress={showsUpload ? status.progress : null}
        isDraggedOver={isDraggedOver}
        mainButton={mainButton}
        secondButton={secondButton}
        line={
          isDraggedOver ? words.drop : (errorLine ?? uploadLine ?? restingLine)
        }
        lineId={lineId}
        lineTone={
          isDraggedOver
            ? "active"
            : errorLine
              ? "error"
              : uploadLine
                ? "active"
                : "hint"
        }
        isLineOnlyBelow={
          layout === "field" &&
          hasLogo &&
          !isDraggedOver &&
          !errorLine &&
          !uploadLine
        }
        announcement={
          errorLine ??
          uploadLine ??
          (status.kind === "added" ? words.added : "")
        }
        onFileChange={handleFileChange}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={className}
      />
    );
  },
);

LogoUploadContainer.displayName = "LogoUpload";

export default LogoUploadContainer;
