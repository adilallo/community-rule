"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import Upload from "../../../../components/controls/Upload";
import { useMessages, useTranslation } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import {
  useCreateFlowUploadBusy,
  type CreateFlowUploadFailure,
} from "../../context/CreateFlowUploadBusyContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import {
  CreateFlowUploadValidationError,
  createFlowUploadFailureMessageKey,
  uploadCreateFlowFile,
} from "../../../../../lib/create/uploadToServer";
import {
  COMMUNITY_AVATAR_ACCEPT,
  validateCreateFlowUploadFile,
} from "../../../../../lib/create/createFlowUploadValidation";
import { readLogoDraft } from "../../../../../lib/create/logoDraft";
import {
  clearPendingCommunityAvatarFile,
  readPendingCommunityAvatarFile,
} from "../../../../../lib/create/pendingCommunityAvatarUpload";
import { parseReviewReturnSearchParam } from "../../utils/flowSteps";

function hasCommunityAvatarUrl(url: string | undefined): boolean {
  return typeof url === "string" && url.trim().length > 0;
}

/** Create Community — Figma Flow — Upload. */
export function CommunityUploadScreen() {
  const m = useMessages();
  const u = m.create.community.communityUpload;
  const { draftRead, markCreateFlowInteraction, state, updateState } =
    useCreateFlow();
  const { setBusy: setUploadBusy } = useCreateFlowUploadBusy();
  const tUpload = useTranslation("create.upload");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  const fromCard = parseReviewReturnSearchParam(useSearchParams()) === "review";
  /** Back to the card changes nothing, also when an upload finishes after it. */
  const backOnCardRef = useRef(false);
  useEffect(() => {
    backOnCardRef.current = false;
    return () => {
      backOnCardRef.current = fromCard;
    };
  }, [fromCard]);

  useEffect(
    () => () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    },
    [localPreviewUrl],
  );

  const serverAvatarUrl = hasCommunityAvatarUrl(state.communityAvatarUrl)
    ? state.communityAvatarUrl!.trim()
    : null;
  const serverAvatarUrlRef = useRef(serverAvatarUrl);
  serverAvatarUrlRef.current = serverAvatarUrl;

  useEffect(() => {
    if (serverAvatarUrl) {
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [serverAvatarUrl]);

  useEffect(() => {
    let cancelled = false;
    const draft = readLogoDraft();
    void (async () => {
      try {
        const file = await readPendingCommunityAvatarFile();
        if (cancelled || !file) return;
        const validated = await validateCreateFlowUploadFile(
          file,
          "communityAvatar",
        );
        if (validated.ok === false) {
          await clearPendingCommunityAvatarFile(draft);
          return;
        }
        if (cancelled || readLogoDraft() !== draft) return;
        if (serverAvatarUrlRef.current) return;
        const objectUrl = URL.createObjectURL(file);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setLocalPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        setLocalFileName(file.name);
        // Set before the draft is read, the name is never written to it.
        if (draftRead && !state.communityAvatarFileName) {
          updateState({ communityAvatarFileName: file.name });
        }
      } catch {
        // Missing IndexedDB / quota: leave the picker empty.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [draftRead, state.communityAvatarFileName, updateState]);

  const resolveUploadError = useCallback(
    (err: unknown) => {
      const key = createFlowUploadFailureMessageKey(err);
      if (key === "errors.tooLarge") return u.fileTooLarge;
      if (key === "errors.invalidType") return u.invalidType;
      return tUpload(key);
    },
    [tUpload, u.fileTooLarge, u.invalidType],
  );

  const handleChosenFile = useCallback(
    async (file: File) => {
      markCreateFlowInteraction();
      setErrorMessage(null);
      // Before the file is read: a save that ends meanwhile would leave without it.
      setUploadBusy(true);
      let failure: CreateFlowUploadFailure | null = null;
      const draft = readLogoDraft();
      /** The answers on this page are another draft's by now. */
      const dropped = () => {
        if (readLogoDraft() === draft) return false;
        setLocalPreviewUrl(null);
        setLocalFileName(null);
        setStatusMessage("");
        return true;
      };
      try {
        const validated = await validateCreateFlowUploadFile(
          file,
          "communityAvatar",
        );
        if (validated.ok === false) {
          throw new CreateFlowUploadValidationError(validated.reason);
        }
        const objectUrl = URL.createObjectURL(file);
        setLocalPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
        setLocalFileName(file.name);
        setBusy(true);
        setStatusMessage(u.uploadingLabel);
        const { url } = await uploadCreateFlowFile(file, "communityAvatar");
        if (backOnCardRef.current || dropped()) return;
        setLocalPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        updateState({
          communityAvatarUrl: url,
          communityAvatarFileName: file.name,
        });
        setStatusMessage(u.uploadedStatus);
      } catch (err) {
        if (dropped()) return;
        const message = resolveUploadError(err);
        setErrorMessage(message);
        setStatusMessage(message);
        if (!backOnCardRef.current) failure = { message };
      } finally {
        setBusy(false);
        setUploadBusy(false, failure);
      }
    },
    [
      markCreateFlowInteraction,
      resolveUploadError,
      setUploadBusy,
      u.uploadedStatus,
      u.uploadingLabel,
      updateState,
    ],
  );

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      void handleChosenFile(file);
    },
    [handleChosenFile],
  );

  const handleFiles = useCallback(
    (files: FileList) => {
      const file = files[0];
      if (file) void handleChosenFile(file);
    },
    [handleChosenFile],
  );

  const handlePickFile = useCallback(() => {
    if (!busy) fileInputRef.current?.click();
  }, [busy]);

  const displaySrc = serverAvatarUrl ?? localPreviewUrl;
  const hasPreview = typeof displaySrc === "string" && displaySrc.length > 0;
  const fileName =
    localFileName ??
    (typeof state.communityAvatarFileName === "string" &&
    state.communityAvatarFileName.trim().length > 0
      ? state.communityAvatarFileName.trim()
      : undefined);

  return (
    <CreateFlowStepShell
      contentTopBelowMd="space-1400"
      className="md:my-auto md:pt-0"
    >
      <div className="page-measure flex flex-col items-center gap-4 md:gap-[18px]">
        <div className="w-full">
          <CreateFlowHeaderLockup
            title={u.title}
            description={u.description}
            justification="left"
          />
        </div>
        <input
          ref={fileInputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept={COMMUNITY_AVATAR_ACCEPT}
          aria-label={hasPreview ? u.replaceButton : u.hintText}
          onChange={handleFileChange}
        />
        <Upload
          hasLabel={false}
          fullWidth
          state={
            errorMessage ? "error" : busy ? "uploading" : "default"
          }
          hintText={
            errorMessage
              ? errorMessage
              : busy
                ? u.uploadingLabel
                : u.hintText
          }
          buttonLabel={hasPreview ? u.replaceButton : undefined}
          previewSrc={hasPreview ? displaySrc ?? undefined : undefined}
          previewAlt={u.previewAlt}
          fileName={errorMessage ? undefined : hasPreview ? fileName : undefined}
          statusMessage={statusMessage}
          onClick={handlePickFile}
          onFiles={handleFiles}
        />
      </div>
    </CreateFlowStepShell>
  );
}
