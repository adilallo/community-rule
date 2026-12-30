export const SENDING_REFRESH_MS = 15_000;
/** Several refreshes missed: the server that was sending is gone. */
const SENDING_STALE_MS = 60_000;

/** A `sendingAt` before this belongs to a send that will never finish. */
export function sendingStoppedBefore(): Date {
  return new Date(Date.now() - SENDING_STALE_MS);
}
