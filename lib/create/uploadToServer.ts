import { shownAccountHeaders } from "../shownAccountHeader";
import type { CreateFlowUploadPurpose } from "./createFlowUploadPurpose";
import {
  CreateFlowUploadValidationError,
  messageKeyForCreateFlowUploadReason,
  validateCreateFlowUploadFile,
  type CreateFlowUploadValidationReason,
} from "./createFlowUploadValidation";
import { timeLimit } from "./timeLimit";

export type UploadToServerResult = {
  url: string;
  id: string;
  mimeType: string;
  byteLength: number;
};

/** Finish uploads the logo first, and stays locked until this answers. */
const UPLOAD_TIMEOUT_MS = 120_000;
/** A watched upload may take as long as it needs while it still moves. */
const UPLOAD_STALL_MS = 30_000;

export type UploadWatch = {
  /** From 0 to 1. */
  onProgress: (_fraction: number) => void;
  signal: AbortSignal;
};

type UploadAnswer = { status: number; ok: boolean; body: unknown };

type UploadRefusalReason = CreateFlowUploadValidationReason | "noRoom";

const REFUSAL_REASONS = new Set<UploadRefusalReason>([
  "empty",
  "tooLarge",
  "svg",
  "invalidType",
  "undecodable",
  "noRoom",
]);

function reasonFromUnknown(value: unknown): UploadRefusalReason | null {
  return typeof value === "string" &&
    REFUSAL_REASONS.has(value as UploadRefusalReason)
    ? (value as UploadRefusalReason)
    : null;
}

async function sendWithinLimit(
  formData: FormData,
  headers: Record<string, string> | undefined,
): Promise<UploadAnswer> {
  const limit = timeLimit(UPLOAD_TIMEOUT_MS);
  try {
    const res = await fetch("/api/uploads", {
      method: "POST",
      body: formData,
      credentials: "same-origin",
      headers,
      signal: limit.signal,
    });
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = {};
    }
    return { status: res.status, ok: res.ok, body };
  } finally {
    limit.clear();
  }
}

/** `fetch` cannot tell how much of a file has gone out. */
function sendWatched(
  formData: FormData,
  headers: Record<string, string> | undefined,
  { onProgress, signal }: UploadWatch,
): Promise<UploadAnswer> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    const stop = () => request.abort();
    let stalled = setTimeout(stop, UPLOAD_STALL_MS);
    const settle = (answer: () => void) => () => {
      clearTimeout(stalled);
      signal.removeEventListener("abort", stop);
      answer();
    };
    const fail = settle(() => reject(new Error("upload did not finish")));

    request.upload.onprogress = (event) => {
      clearTimeout(stalled);
      stalled = setTimeout(stop, UPLOAD_STALL_MS);
      if (event.lengthComputable && event.total > 0) {
        onProgress(event.loaded / event.total);
      }
    };
    request.onload = settle(() => {
      let body: unknown;
      try {
        body = JSON.parse(request.responseText);
      } catch {
        body = {};
      }
      const { status } = request;
      resolve({ status, ok: status >= 200 && status < 300, body });
    });
    request.onerror = fail;
    request.onabort = fail;
    signal.addEventListener("abort", stop);
    request.open("POST", "/api/uploads");
    for (const [name, value] of Object.entries(headers ?? {})) {
      request.setRequestHeader(name, value);
    }
    request.send(formData);
  });
}

/**
 * Multipart upload to `POST /api/uploads`.
 * `communityAvatar` is accepted for a guest; other purposes need a session.
 *
 * @param userId The account the page shows; leave it out for a guest.
 * @param watch Reports the progress and can stop the upload. It then fails only
 * once nothing has moved for half a minute, however long the whole takes.
 */
export async function uploadCreateFlowFile(
  file: File,
  purpose: CreateFlowUploadPurpose,
  userId?: string,
  watch?: UploadWatch,
): Promise<UploadToServerResult> {
  const validated = await validateCreateFlowUploadFile(file, purpose);
  if (validated.ok === false) {
    throw new CreateFlowUploadValidationError(validated.reason);
  }
  watch?.signal.throwIfAborted();

  const formData = new FormData();
  formData.append("purpose", purpose);
  formData.append("file", file);

  const headers = shownAccountHeaders(userId);
  const { status, ok, body } = watch
    ? await sendWatched(formData, headers, watch)
    : await sendWithinLimit(formData, headers);

  const errParts = (() => {
    if (body && typeof body === "object" && "error" in body) {
      const e = (body as {
        error?: { message?: string; code?: string };
        details?: { reason?: unknown };
      }).error;
      const details = (body as { details?: { reason?: unknown } }).details;
      const reason = reasonFromUnknown(details?.reason);
      if (!e) {
        return {
          message: null as string | null,
          code: null as string | null,
          reason,
        };
      }
      return {
        message: typeof e.message === "string" ? e.message : null,
        code: typeof e.code === "string" ? e.code : null,
        reason,
      };
    }
    return { message: null, code: null, reason: null };
  })();

  if (!ok) {
    const fallback =
      status === 413
        ? "FILE_TOO_LARGE"
        : status === 401
          ? "UNAUTHORIZED"
          : "UPLOAD_FAILED";
    const code = errParts.code ?? errParts.message ?? fallback;
    throw new UploadToServerError(status, code, errParts.reason);
  }

  const data = body as {
    url?: string;
    id?: string;
    mimeType?: string;
    byteLength?: number;
  };
  if (
    typeof data.url !== "string" ||
    typeof data.id !== "string" ||
    typeof data.mimeType !== "string" ||
    typeof data.byteLength !== "number"
  ) {
    throw new UploadToServerError(status, "INVALID_RESPONSE");
  }

  return {
    url: data.url,
    id: data.id,
    mimeType: data.mimeType,
    byteLength: data.byteLength,
  };
}

export class UploadToServerError extends Error {
  readonly status: number;
  readonly code: string;
  readonly reason: UploadRefusalReason | null;

  constructor(
    status: number,
    code: string,
    reason: UploadRefusalReason | null = null,
  ) {
    super(code);
    this.name = "UploadToServerError";
    this.status = status;
    this.code = code;
    this.reason = reason;
  }
}

/** The account holds too many files. Nothing is wrong with this one. */
export function isNoRoomError(err: unknown): boolean {
  return err instanceof UploadToServerError && err.reason === "noRoom";
}

/** Nobody is logged in, or not the account the page shows. */
export function isLoggedOutError(err: unknown): boolean {
  return (
    err instanceof UploadToServerError &&
    (err.status === 401 || err.code === "other_account")
  );
}

export function createFlowUploadFailureMessageKey(err: unknown): string {
  if (err instanceof CreateFlowUploadValidationError) {
    return messageKeyForCreateFlowUploadReason(err.reason);
  }
  if (isLoggedOutError(err)) return "errors.unauthorized";
  if (err instanceof UploadToServerError) {
    if (err.reason === "noRoom") return "errors.noRoom";
    if (err.reason) return messageKeyForCreateFlowUploadReason(err.reason);
    if (err.status === 413) return "errors.tooLarge";
    if (err.code === "server_misconfigured") {
      return "errors.misconfigured";
    }
  }
  return "errors.generic";
}

export { CreateFlowUploadValidationError };
