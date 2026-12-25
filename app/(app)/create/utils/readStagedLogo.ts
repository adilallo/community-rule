import { readPendingCommunityAvatarFile } from "../../../../lib/create/pendingCommunityAvatarUpload";

/** A browser that never answers must not make a button look broken. */
const STAGED_LOGO_WAIT_MS = 1_000;

/**
 * Names the logo that is in this browser only, or `null` when there is none.
 * One that cannot be read still counts: nobody can say it is not there.
 */
export async function readStagedLogo(): Promise<string | null> {
  let timer = 0;
  try {
    const file = await Promise.race([
      readPendingCommunityAvatarFile(),
      new Promise<never>((_resolve, reject) => {
        timer = window.setTimeout(reject, STAGED_LOGO_WAIT_MS);
      }),
    ]);
    return (
      file && [file.name, file.size, file.type, file.lastModified].join("/")
    );
  } catch {
    return "unreadable";
  } finally {
    window.clearTimeout(timer);
  }
}
