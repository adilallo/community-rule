"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import LogoUpload from "../../../../components/controls/LogoUpload";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useCommunityLogoUpload } from "../../context/CommunityLogoUploadContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { useFileGone } from "../../hooks/useFileGone";
import { validateCreateFlowUploadFile } from "../../../../../lib/create/createFlowUploadValidation";
import { readLogoDraft } from "../../../../../lib/create/logoDraft";
import {
  clearPendingCommunityAvatarFile,
  readPendingCommunityAvatarFile,
} from "../../../../../lib/create/pendingCommunityAvatarUpload";

/** Create Community — Figma Flow — Upload. */
export function CommunityUploadScreen() {
  const { title, description } = useMessages().create.community.communityUpload;
  const { draftRead, state, updateState } = useCreateFlow();
  const { status, start, retry, cancel, remove, forgetFailure } =
    useCommunityLogoUpload();

  /** A logo of an older draft that this browser still has to send. */
  const [waitingUrl, setWaitingUrl] = useState<string | null>(null);
  useEffect(
    () => () => {
      if (waitingUrl) URL.revokeObjectURL(waitingUrl);
    },
    [waitingUrl],
  );

  const storedUrl = state.communityAvatarUrl?.trim() || null;
  const isGone = useFileGone(storedUrl);
  const storedUrlRef = useRef(storedUrl);
  useEffect(() => {
    storedUrlRef.current = storedUrl;
  }, [storedUrl]);
  const isRemovedRef = useRef(false);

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
        if (storedUrlRef.current || isRemovedRef.current) return;
        setWaitingUrl(URL.createObjectURL(file));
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

  // Seen here, so it need not follow as a message.
  useEffect(() => forgetFailure, [forgetFailure]);

  const handleRemove = useCallback(() => {
    isRemovedRef.current = true;
    setWaitingUrl(null);
    remove();
  }, [remove]);

  return (
    <CreateFlowStepShell titleStart="centered">
      <div className="page-measure flex flex-col items-center gap-4 md:gap-[18px]">
        <div className="w-full">
          <CreateFlowHeaderLockup
            title={title}
            description={description}
            justification="left"
            className="!pt-0"
          />
        </div>
        <LogoUpload
          label={title}
          communityName={state.title ?? ""}
          logoUrl={storedUrl ?? waitingUrl}
          isGone={isGone}
          status={status}
          onFile={start}
          onCancel={cancel}
          onRetry={retry}
          onRemove={handleRemove}
        />
      </div>
    </CreateFlowStepShell>
  );
}
