import type { CreateFlowState } from "../../app/(app)/create/types";
import { CreateFlowUploadValidationError } from "./createFlowUploadValidation";
import { readLogoDraft, startNextLogoDraft } from "./logoDraft";
import {
  clearPendingCommunityAvatarFile,
  readPendingCommunityAvatarFile,
} from "./pendingCommunityAvatarUpload";
import { isNoRoomError, uploadCreateFlowFile } from "./uploadToServer";

export type FlushPendingCommunityAvatarResult =
  | { status: "none" }
  | { status: "uploaded"; url: string }
  | { status: "invalid" }
  | { status: "failed"; hasNoRoom?: true };

/**
 * URL from the last successful flush. The IndexedDB file is removed on
 * success, so a second caller (publish, sign-in transfer) can still apply
 * the same URL if React state has not caught up yet. Another tab can switch
 * drafts, so the URL only counts for the draft it was uploaded for.
 */
let lastUploaded: { url: string; draft: string } | null = null;
let inFlight: {
  result: Promise<FlushPendingCommunityAvatarResult>;
  draft: string;
} | null = null;

/** Tells a flush that the logo it sends was removed meanwhile. */
let removals = 0;

/** Call when the person removes the logo, or the next flush would restore it. */
export function forgetRemovedCommunityAvatar(): void {
  removals += 1;
  lastUploaded = null;
  inFlight = null;
  void clearPendingCommunityAvatarFile();
}

/** Call when another draft takes the place of this one. */
export function forgetFlushedCommunityAvatarUrl(): void {
  lastUploaded = null;
  startNextLogoDraft();
}

function uploadedFor(draft: string): FlushPendingCommunityAvatarResult {
  return lastUploaded?.draft === draft
    ? { status: "uploaded", url: lastUploaded.url }
    : { status: "none" };
}

async function runFlush(
  draft: string,
  isCurrent: () => boolean,
): Promise<FlushPendingCommunityAvatarResult> {
  let file: File | null;
  try {
    file = await readPendingCommunityAvatarFile();
  } catch {
    return uploadedFor(draft);
  }
  if (!file || !isCurrent()) return uploadedFor(draft);

  try {
    const { url } = await uploadCreateFlowFile(file, "communityAvatar");
    if (!isCurrent()) return { status: "none" };
    lastUploaded = { url, draft };
    await clearPendingCommunityAvatarFile(draft);
    return { status: "uploaded", url };
  } catch (err) {
    if (err instanceof CreateFlowUploadValidationError) {
      await clearPendingCommunityAvatarFile(draft);
      return { status: "invalid" };
    }
    return isNoRoomError(err)
      ? { status: "failed", hasNoRoom: true }
      : { status: "failed" };
  }
}

/**
 * Upload the staged community logo, once, even if review and sign-in both ask.
 * A validation failure drops the file. A transient failure leaves it in place.
 * When the logo was removed or another draft has taken over meanwhile, the
 * answer is `none`.
 */
export function flushPendingCommunityAvatar(): Promise<FlushPendingCommunityAvatarResult> {
  const draft = readLogoDraft();
  if (inFlight?.draft === draft) return inFlight.result;
  const removalsBefore = removals;
  const isCurrent = () =>
    readLogoDraft() === draft && removals === removalsBefore;
  const flush = {
    draft,
    result: runFlush(draft, isCurrent)
      .then((result) => (isCurrent() ? result : { status: "none" as const }))
      .finally(() => {
        if (inFlight === flush) inFlight = null;
      }),
  };
  inFlight = flush;
  return flush.result;
}

/**
 * Copy a staged logo onto `state` as `communityAvatarUrl` when upload works.
 * `upload_failed` means the file is still staged and must not be published over.
 * With `hasNoRoom` the state goes on without the logo, so a full account can
 * still finish and save. Say so: leaving the draft takes the staged file away.
 */
export async function stateWithPendingCommunityAvatar(
  state: CreateFlowState,
): Promise<
  | { ok: true; state: CreateFlowState; hasNoRoom?: true }
  | { ok: false; reason: "upload_failed" }
> {
  const existing =
    typeof state.communityAvatarUrl === "string"
      ? state.communityAvatarUrl.trim()
      : "";
  if (existing.length > 0) return { ok: true, state };

  const flushed = await flushPendingCommunityAvatar();
  if (flushed.status === "uploaded") {
    return {
      ok: true,
      state: { ...state, communityAvatarUrl: flushed.url },
    };
  }
  if (flushed.status === "failed") {
    if (flushed.hasNoRoom) return { ok: true, state, hasNoRoom: true };
    return { ok: false, reason: "upload_failed" };
  }
  return { ok: true, state };
}
