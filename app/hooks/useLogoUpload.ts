"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { validateCreateFlowUploadFile } from "../../lib/create/createFlowUploadValidation";
import {
  CreateFlowUploadValidationError,
  createFlowUploadFailureMessageKey,
  uploadCreateFlowFile,
} from "../../lib/create/uploadToServer";

/** A faster upload shows no ring, which would only flash. */
const RING_AFTER_MS = 500;
const SLOW_AFTER_MS = 10_000;

export type LogoUploadFailureReason =
  | "tooLarge"
  | "invalidType"
  | "noRoom"
  | "failed";

/** What the last picked file is doing. `idle` once it is of no more interest. */
export type LogoUploadStatus =
  | { kind: "idle" }
  | { kind: "checking" }
  | {
      kind: "sending";
      previewUrl: string;
      /** From 0 to 1. */
      progress: number;
      hasRing: boolean;
      isSlow: boolean;
    }
  | { kind: "added"; previewUrl: string; url: string }
  | { kind: "failed"; reason: LogoUploadFailureReason };

export type UploadedLogo = { url: string; fileName: string };

/** `dropped`: canceled, replaced by a newer file, or nobody's by now. */
export type LogoUploadOutcome =
  | ({ kind: "added" } & UploadedLogo)
  | { kind: "failed" }
  | { kind: "dropped" };

export interface LogoUpload {
  status: LogoUploadStatus;
  /** From the moment a file is picked until it is stored or refused. */
  busy: boolean;
  start: (_file: File) => void;
  /** Sends the file of the last failure again. */
  retry: () => void;
  /** Stops an upload or puts a failure away. What was there before stays. */
  cancel: () => void;
  /** For a logo sent without a press here. An upload of this one goes first. */
  showNoRoom: () => void;
  /** Resolves once no upload is running, with how the last of them ended. */
  settled: () => Promise<LogoUploadOutcome>;
}

const IDLE: LogoUploadStatus = { kind: "idle" };
const DROPPED: LogoUploadOutcome = { kind: "dropped" };

function failureReason(error: unknown): LogoUploadFailureReason {
  switch (createFlowUploadFailureMessageKey(error)) {
    case "errors.tooLarge":
      return "tooLarge";
    case "errors.noRoom":
      return "noRoom";
    case "errors.empty":
    case "errors.svg":
    case "errors.invalidType":
    case "errors.undecodable":
      return "invalidType";
    default:
      return "failed";
  }
}

/**
 * Uploads a community's logo and tells how far it is. It goes on when the
 * component that shows it is gone; `cancel` stops it.
 *
 * @param options.onUploaded Store the logo. Not called for a dropped one.
 * @param options.readOwner What the logo is for. When the answer has changed by
 * the end of an upload, that logo is dropped.
 * @param options.userId The account the page shows; leave it out for a guest.
 * @returns The status for `LogoUpload`, and what its buttons do.
 *
 * @example
 * const upload = useLogoUpload({ onUploaded: ({ url }) => setLogoUrl(url) });
 * <LogoUpload logoUrl={logoUrl} status={upload.status} onFile={upload.start} … />
 */
export function useLogoUpload({
  onUploaded,
  readOwner,
  userId,
}: {
  onUploaded: (_logo: UploadedLogo) => void;
  readOwner?: () => string;
  userId?: string;
}): LogoUpload {
  const [status, setStatus] = useState<LogoUploadStatus>(IDLE);
  const optionsRef = useRef({ onUploaded, readOwner, userId });
  useEffect(() => {
    optionsRef.current = { onUploaded, readOwner, userId };
  });

  const runRef = useRef<{
    controller: AbortController;
    outcome: Promise<LogoUploadOutcome>;
  } | null>(null);
  const failedFileRef = useRef<File | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const forgetPreview = useCallback(() => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
  }, []);
  useEffect(() => forgetPreview, [forgetPreview]);

  const cancel = useCallback(() => {
    runRef.current?.controller.abort();
    runRef.current = null;
    failedFileRef.current = null;
    forgetPreview();
    setStatus(IDLE);
  }, [forgetPreview]);

  const start = useCallback(
    (file: File) => {
      cancel();
      setStatus({ kind: "checking" });
      const controller = new AbortController();
      const { signal } = controller;
      const owner = optionsRef.current.readOwner?.();
      const isDropped = () =>
        signal.aborted || optionsRef.current.readOwner?.() !== owner;
      const patchSending = (
        patch: Partial<Extract<LogoUploadStatus, { kind: "sending" }>>,
      ) => {
        if (signal.aborted) return;
        setStatus((prev) =>
          prev.kind === "sending" ? { ...prev, ...patch } : prev,
        );
      };

      const send = async (): Promise<LogoUploadOutcome> => {
        const timers: Array<ReturnType<typeof setTimeout>> = [];
        try {
          const checked = await validateCreateFlowUploadFile(
            file,
            "communityAvatar",
          );
          if (isDropped()) return DROPPED;
          if (checked.ok === false) {
            throw new CreateFlowUploadValidationError(checked.reason);
          }
          const previewUrl = URL.createObjectURL(file);
          previewUrlRef.current = previewUrl;
          setStatus({
            kind: "sending",
            previewUrl,
            progress: 0,
            hasRing: false,
            isSlow: false,
          });
          timers.push(
            setTimeout(() => patchSending({ hasRing: true }), RING_AFTER_MS),
            setTimeout(() => patchSending({ isSlow: true }), SLOW_AFTER_MS),
          );
          const { url } = await uploadCreateFlowFile(
            file,
            "communityAvatar",
            optionsRef.current.userId,
            {
              onProgress: (progress) => patchSending({ progress }),
              signal,
            },
          );
          if (isDropped()) return DROPPED;
          optionsRef.current.onUploaded({ url, fileName: file.name });
          setStatus({ kind: "added", previewUrl, url });
          return { kind: "added", url, fileName: file.name };
        } catch (error) {
          if (isDropped()) return DROPPED;
          failedFileRef.current = file;
          forgetPreview();
          setStatus({ kind: "failed", reason: failureReason(error) });
          return { kind: "failed" };
        } finally {
          timers.forEach(clearTimeout);
        }
      };

      const run = {
        controller,
        outcome: send().then((outcome) => {
          if (runRef.current === run) {
            runRef.current = null;
            if (outcome.kind === "dropped") cancel();
          }
          return outcome;
        }),
      };
      runRef.current = run;
    },
    [cancel, forgetPreview],
  );

  const retry = useCallback(() => {
    if (failedFileRef.current) start(failedFileRef.current);
  }, [start]);

  const showNoRoom = useCallback(() => {
    setStatus((prev) =>
      prev.kind === "idle" ? { kind: "failed", reason: "noRoom" } : prev,
    );
  }, []);

  const settled = useCallback(async () => {
    let outcome = DROPPED;
    while (runRef.current) outcome = await runRef.current.outcome;
    return outcome;
  }, []);

  const busy = status.kind === "checking" || status.kind === "sending";
  return useMemo(
    () => ({ status, busy, start, retry, cancel, showNoRoom, settled }),
    [status, busy, start, retry, cancel, showNoRoom, settled],
  );
}
