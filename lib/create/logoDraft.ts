/**
 * Names the draft that a logo in this browser belongs to. In localStorage, so
 * a switch in one tab also ends the logo another tab holds or is uploading.
 */
export const LOGO_DRAFT_KEY = "create-flow-logo-draft" as const;

/** Switches localStorage refused to keep. They count in this tab only. */
let unstoredSwitches = 0;

/** Compare the value from before a wait with the one after it. */
export function readLogoDraft(): string {
  let stored = "";
  try {
    stored = window.localStorage.getItem(LOGO_DRAFT_KEY) ?? "";
  } catch {
    // Storage is blocked: the count below still tells drafts apart.
  }
  return unstoredSwitches > 0 ? `${stored}#${unstoredSwitches}` : stored;
}

/** From here on, a logo of the draft before is nobody's. */
export function startNextLogoDraft(): void {
  try {
    const last = Number(window.localStorage.getItem(LOGO_DRAFT_KEY)) || 0;
    window.localStorage.setItem(
      LOGO_DRAFT_KEY,
      String(Math.max(Date.now(), last + 1)),
    );
  } catch {
    unstoredSwitches += 1;
  }
}
