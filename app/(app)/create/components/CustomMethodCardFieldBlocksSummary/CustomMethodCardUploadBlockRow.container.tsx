"use client";

import { memo, useCallback, useRef, useState } from "react";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { useShownAccountId } from "../../context/ShownAccountContext";
import { useFileGone } from "../../hooks/useFileGone";
import type { CustomMethodCardFieldBlock } from "../../../../../lib/create/customMethodCardFieldBlocks";
import {
  createFlowUploadFailureMessageKey,
  uploadCreateFlowFile,
} from "../../../../../lib/create/uploadToServer";
import { CustomMethodCardUploadBlockRowView } from "./CustomMethodCardUploadBlockRow.view";
import type { CustomMethodCardUploadBlockRowProps } from "./CustomMethodCardFieldBlocksSummary.types";

function mapBlockById(
  blocks: CustomMethodCardFieldBlock[],
  blockId: string,
  mapFn: (_b: CustomMethodCardFieldBlock) => CustomMethodCardFieldBlock,
): CustomMethodCardFieldBlock[] {
  return blocks.map((b) => (b.id === blockId ? mapFn(b) : b));
}

function CustomMethodCardUploadBlockRowContainerComponent({
  block,
  blocks,
  onPatch,
  uploadFileInputAriaLabel,
  uploadHint,
  clearPendingUploadAriaLabel,
  clearPendingUploadTooltip,
  uploadPreviewImageAlt,
  uploadFile,
  isUploading = false,
}: CustomMethodCardUploadBlockRowProps) {
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const tUpload = useTranslation("create.upload");
  const userId = useShownAccountId();
  const [isSending, setIsSending] = useState(false);
  const busy = isSending || isUploading;
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isGone = useFileGone(block.assetUrl);

  const clearUpload = useCallback(() => {
    onPatch(
      mapBlockById(blocks, block.id, (b) =>
        b.kind === "upload"
          ? { ...b, fileName: undefined, assetUrl: undefined }
          : b,
      ),
    );
  }, [block.id, blocks, onPatch]);

  const persistChosenFile = useCallback(
    (file: File) => {
      setErrorMessage(null);
      setIsSending(true);
      void (async () => {
        try {
          const { url } = await (uploadFile?.(file) ??
            uploadCreateFlowFile(file, "customMethodAttachment", userId));
          const name = file.name?.trim();
          onPatch(
            mapBlockById(blocks, block.id, (b) =>
              b.kind === "upload"
                ? {
                    ...b,
                    ...(name ? { fileName: name } : {}),
                    assetUrl: url,
                  }
                : b,
            ),
          );
        } catch (err) {
          setErrorMessage(tUpload(createFlowUploadFailureMessageKey(err)));
        } finally {
          setIsSending(false);
        }
      })();
    },
    [block.id, blocks, onPatch, tUpload, uploadFile, userId],
  );

  const handleFileInputChange = useCallback<
    React.ChangeEventHandler<HTMLInputElement>
  >(
    (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (file) persistChosenFile(file);
    },
    [persistChosenFile],
  );

  const handleFilesDropped = useCallback(
    (files: FileList) => {
      const file = files[0];
      if (file) persistChosenFile(file);
    },
    [persistChosenFile],
  );

  const handleUploadClick = useCallback(() => {
    if (!busy) uploadInputRef.current?.click();
  }, [busy]);

  return (
    <CustomMethodCardUploadBlockRowView
      block={
        isGone ? { ...block, assetUrl: undefined, fileName: undefined } : block
      }
      uploadFileInputAriaLabel={uploadFileInputAriaLabel}
      uploadHint={uploadHint}
      clearPendingUploadAriaLabel={clearPendingUploadAriaLabel}
      clearPendingUploadTooltip={clearPendingUploadTooltip}
      uploadPreviewImageAlt={uploadPreviewImageAlt}
      uploadInputRef={uploadInputRef}
      busy={busy}
      uploadingHint={tUpload("uploading")}
      errorMessage={
        errorMessage ?? (isGone && !busy ? tUpload("errors.gone") : null)
      }
      onClearUpload={clearUpload}
      onFileInputChange={handleFileInputChange}
      onFilesDropped={handleFilesDropped}
      onUploadClick={handleUploadClick}
    />
  );
}

export const CustomMethodCardUploadBlockRow = memo(
  CustomMethodCardUploadBlockRowContainerComponent,
);
CustomMethodCardUploadBlockRow.displayName = "CustomMethodCardUploadBlockRow";
