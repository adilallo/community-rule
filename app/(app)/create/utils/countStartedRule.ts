import { markStoredDraftCounted } from "./anonymousDraftStorage";

const LOCK = "create-flow-started";
/** Two tabs can read the storage at the same moment and not see each other's write. */
const HOLD_MS = 1000;

let isDeciding = false;

/** Sent once. A lost or refused one leaves this Rule out of the total. */
function send(): void {
  void fetch("/api/create-flow/started", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    priority: "low",
  }).catch(() => {});
}

function decide(maySend: boolean): { isCounted: boolean; isSent: boolean } {
  const mark = markStoredDraftCounted();
  const isSent = mark === "new" && maySend;
  if (isSent) send();
  return { isCounted: mark !== "none", isSent };
}

/** Null while another tab decides. */
function decideFirst(locks: LockManager): Promise<boolean | null> {
  return new Promise((resolve, reject) => {
    locks
      .request(LOCK, { ifAvailable: true }, async (lock) => {
        if (!lock) return resolve(null);
        const { isCounted, isSent } = decide(true);
        resolve(isCounted);
        if (isSent) await new Promise((done) => setTimeout(done, HOLD_MS));
      })
      .catch(reject);
  });
}

async function decideWithOtherTabs(): Promise<boolean> {
  const locks = navigator.locks as LockManager | undefined;
  // Older browsers: two tabs answering in the same instant can count twice.
  if (!locks) return decide(true).isCounted;
  const first = await decideFirst(locks);
  if (first !== null) return first;
  // The other tab counts. What this one stored over its draft gets the mark.
  return locks.request(LOCK, () => decide(false).isCounted);
}

/**
 * Counts a Rule once, at the first answer. Call after the draft is stored: the
 * stored draft says whether it has been counted, and nothing is sent unless it
 * could be marked first.
 *
 * @returns True when the stored draft carries the mark.
 */
export async function countStartedRule(): Promise<boolean> {
  if (isDeciding) return false;
  isDeciding = true;
  try {
    return await decideWithOtherTabs();
  } catch {
    return false;
  } finally {
    isDeciding = false;
  }
}
