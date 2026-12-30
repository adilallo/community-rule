import { useCallback, useState } from "react";
import { uploadCreateFlowFile } from "../../../../lib/create/uploadToServer";
import { useShownAccountId } from "../context/ShownAccountContext";

export type UploadSectionFile = (_file: File) => Promise<{ url: string }>;

/**
 * The sections of an open dialog whose file is still on its way. Saving has to
 * wait for them, or the file would be missing from what is saved.
 */
export function useRunningUploads(upload?: UploadSectionFile) {
  const userId = useShownAccountId();
  const [runningPartIds, setRunningPartIds] = useState<readonly string[]>([]);

  const uploadFile = useCallback(
    async (partId: string, file: File) => {
      setRunningPartIds((ids) => [...ids, partId]);
      try {
        return await (upload?.(file) ??
          uploadCreateFlowFile(file, "customMethodAttachment", userId));
      } finally {
        setRunningPartIds((ids) => {
          const at = ids.indexOf(partId);
          return ids.filter((_, index) => index !== at);
        });
      }
    },
    [upload, userId],
  );

  return { runningPartIds, uploadFile };
}
