import { draftStorage, type DraftCopy } from "./draftAccount";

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
    stored = draftStorage.getItem(LOGO_DRAFT_KEY) ?? "";
  } catch {
    // Storage is blocked: the count below still tells drafts apart.
  }
  return unstoredSwitches > 0 ? `${stored}#${unstoredSwitches}` : stored;
}

/** Every draft in this browser that can have a logo, whichever account it is of. */
export function readLogoDrafts(): string[] {
  const drafts = [readLogoDraft()];
  try {
    drafts.push(window.localStorage.getItem(LOGO_DRAFT_KEY) ?? "");
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const name = window.localStorage.key(i);
      if (name?.startsWith(`${LOGO_DRAFT_KEY}:`)) {
        drafts.push(window.localStorage.getItem(name) ?? "");
      }
    }
  } catch {
    // Storage is blocked: this tab's own draft is the only one.
  }
  return drafts;
}

/** From here on, a logo of the draft before is nobody's. */
export function startNextLogoDraft(): void {
  try {
    // Two drafts with the same number would share a logo.
    const last = Math.max(
      ...readLogoDrafts().map((draft) => Number.parseInt(draft, 10) || 0),
    );
    draftStorage.setItem(
      LOGO_DRAFT_KEY,
      String(Math.max(Date.now(), last + 1)),
    );
  } catch {
    unstoredSwitches += 1;
  }
}

/** For a copy that is over: its number would keep a logo stored. */
export function forgetLogoDraft(copy: DraftCopy): void {
  try {
    window.localStorage.removeItem(LOGO_DRAFT_KEY + copy);
  } catch {
    // Storage is blocked: nothing was written.
  }
}
