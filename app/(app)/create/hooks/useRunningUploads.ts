import { useCallback, useState } from "react";
import { uploadCreateFlowFile } from "../../../../lib/create/uploadToServer";

export type UploadSectionFile = (_file: File) => Promise<{ url: string }>;

const uploadAttachment: UploadSectionFile = (file) =>
  uploadCreateFlowFile(file, "customMethodAttachment");

/**
 * The sections of an open dialog whose file is still on its way. Saving has to
 * wait for them, or the file would be missing from what is saved.
 */
export function useRunningUploads(
  upload: UploadSectionFile = uploadAttachment,
) {
  const [runningPartIds, setRunningPartIds] = useState<readonly string[]>([]);

  const uploadFile = useCallback(
    async (partId: string, file: File) => {
      setRunningPartIds((ids) => [...ids, partId]);
      try {
        return await upload(file);
      } finally {
        setRunningPartIds((ids) => {
          const at = ids.indexOf(partId);
          return ids.filter((_, index) => index !== at);
        });
      }
    },
    [upload],
  );

  return { runningPartIds, uploadFile };
}
