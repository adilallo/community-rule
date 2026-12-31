import type { CreateFlowState } from "../types";
import {
  DRAFT_KEY,
  draftCopyNow,
  draftStorage,
  followDraftCopy,
  keepLastAccount,
  withDraftCopy,
  type DraftCopy,
} from "../../../../lib/create/draftAccount";
import { forgetFlushedCommunityAvatarUrl } from "../../../../lib/create/flushPendingCommunityAvatar";
import { migrateLegacyCreateFlowState } from "../../../../lib/create/migrateLegacyCreateFlowState";
import { clearPendingCommunityAvatarFile } from "../../../../lib/create/pendingCommunityAvatarUpload";
import {
  createFlowStateHasProgress,
  sameCreateFlowDraftSnapshot,
  wouldEmptyCreateFlowDraft,
} from "../../../../lib/create/draftHydrationUtils";
import {
  answersVersion,
  withoutAddress,
} from "../../../../lib/create/finishedAnswers";
import {
  isRuleStarted,
  withStartBehindIt,
} from "../../../../lib/create/startedRule";
import { clearAccountDraftUnread } from "./unreadAccountDraft";

/**
 * The draft in this browser (local only until magic-link transfer). Every name
 * here gets the ending of the copy it is in, see `draftAccount.ts`.
 */
export const CREATE_FLOW_ANONYMOUS_KEY = DRAFT_KEY;

/**
 * Monotonic clock for `create-flow-anonymous` writes in this browser.
 * Sibling key so the draft blob shape stays a `CreateFlowState`.
 */
export const CREATE_FLOW_ANONYMOUS_REV_KEY =
  "create-flow-anonymous-rev" as const;

/**
 * Set when the user submits magic link from “Save your progress?” so after verify we PUT to server.
 * Holds the random id of that request, never the address or the link's token.
 * Browsers from before the id hold "1", which matches no link.
 * Cleared after successful transfer or abandon, and whenever another draft
 * replaces the one the link was asked for.
 */
export const CREATE_FLOW_TRANSFER_PENDING_KEY =
  "create-flow-transfer-pending" as const;

/** The login link that sends the invitations once it is opened, and the answers it was asked for. */
export const CREATE_FLOW_INVITES_PENDING_KEY =
  "create-flow-invites-pending" as const;

/** Profile Continue wrote the account draft into this tab’s storage. */
export const CREATE_FLOW_DRAFT_SEEDED_EVENT = "create-flow-draft-seeded";

/** This tab refused to overwrite a newer draft from another tab. */
export const CREATE_FLOW_DRAFT_TAB_CONFLICT_EVENT =
  "create-flow-draft-tab-conflict";

/**
 * When signed-in + sync, local draft wins if non-empty; server draft applies when local is empty.
 * See `messages/en/create/draftHydration.json`.
 */

// TODO(legacy): Remove after production soak — one-time migration from pre-anonymous keys.
const LEGACY_LIVE_KEY = "create-flow-state";
const LEGACY_DRAFT_KEY = "create-flow-draft";

/** What this tab has seen, and in which copy. */
let seen: {
  copy: DraftCopy;
  rev: number;
  /**
   * The step this tab stored last, or its own when it took in a draft. A step
   * alone is stored only when the person moves here: two tabs on different
   * steps would otherwise answer each other's writes forever.
   */
  step: CreateFlowState["currentStep"];
} = { copy: "", rev: 0, step: undefined };

/** In another copy the same write means the draft was moved there. */
function seenNow(): typeof seen {
  const copy = draftCopyNow();
  if (seen.copy !== copy) {
    const isMoved = seen.rev > 0 && readStoredRev() === seen.rev;
    seen = isMoved ? { ...seen, copy } : { copy, rev: 0, step: undefined };
  }
  return seen;
}

/** For a draft from the storage, before the page shows it on `step`. */
export function setStepOfStoredDraft(
  step: CreateFlowState["currentStep"],
): void {
  seenNow().step = step;
}

function readStoredRev(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = draftStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function parseStoredState(raw: string | null): CreateFlowState {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return typeof parsed === "object" && parsed !== null
      ? migrateLegacyCreateFlowState(parsed)
      : {};
  } catch {
    return {};
  }
}

function readStoredAsItIs(): CreateFlowState {
  return parseStoredState(draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY));
}

/** Peek storage without marking this tab as having seen the stored rev. */
export function readAnonymousCreateFlowStateUntracked(): CreateFlowState {
  if (typeof window === "undefined") return {};
  try {
    return withStartBehindIt(readStoredAsItIs());
  } catch {
    return {};
  }
}

export function readAnonymousCreateFlowState(): CreateFlowState {
  const state = readAnonymousCreateFlowStateUntracked();
  const known = seenNow();
  known.rev = Math.max(known.rev, readStoredRev());
  return state;
}

/** True when another tab has written a rev this tab has not adopted yet. */
export function isStoredAnonymousDraftNewer(): boolean {
  return readStoredRev() > seenNow().rev;
}

/** True when something is stored that no page can show. It may be a draft. */
export function isStoredDraftUnreadable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY);
    if (!raw) return false;
    try {
      migrateLegacyCreateFlowState(JSON.parse(raw));
      return false;
    } catch {
      return true;
    }
  } catch {
    return false;
  }
}

/**
 * True when another tab has emptied the storage since this tab last used it.
 * It takes out the draft before its rev, and this tab may look in between.
 */
export function isStoredDraftTakenAway(): boolean {
  const { rev } = seenNow();
  return (
    rev > 0 &&
    readStoredRev() <= rev &&
    !createFlowStateHasProgress(readAnonymousCreateFlowStateUntracked())
  );
}

/**
 * True when `edit` changes a finished Rule and the storage holds something
 * else. That is also so for a moment after this tab's own draft became a Rule.
 */
export function isAnotherDraftStored(edit: CreateFlowState): boolean {
  const ruleId = edit.editingPublishedRuleId?.trim();
  if (!ruleId) return false;
  if (isStoredDraftUnreadable()) return true;
  const stored = readAnonymousCreateFlowStateUntracked();
  return (
    createFlowStateHasProgress(stored) &&
    stored.editingPublishedRuleId?.trim() !== ruleId
  );
}

/**
 * Goes on with this tab's draft where a login in another tab has moved it.
 * Call before the storage is compared with what this tab has seen.
 */
export function followMovedDraft(): void {
  const { rev } = seenNow();
  if (rev === 0) return;
  followDraftCopy((copy) => withDraftCopy(copy, readStoredRev) === rev);
}

export type AnonymousDraftWriteResult =
  | { ok: true }
  | { ok: false; reason: "stale" | "emptier" };

export function writeAnonymousCreateFlowState(
  value: CreateFlowState,
  options?: { force?: boolean },
): AnonymousDraftWriteResult {
  if (typeof window === "undefined") return { ok: true };
  followMovedDraft();
  const known = seenNow();
  try {
    const current = readStoredAsItIs();
    const storedRev = readStoredRev();
    if (
      createFlowStateHasProgress(current) &&
      sameCreateFlowDraftSnapshot(value, current)
    ) {
      known.rev = Math.max(known.rev, storedRev);
      const {
        previewSurfaceColor,
        serverDraftRevision,
        lastFinish,
        startCounted,
        currentStep,
      } = value;
      const changed = Object.entries({
        previewSurfaceColor,
        serverDraftRevision,
        lastFinish,
        startCounted: startCounted || undefined,
        ...(currentStep !== known.step ? { currentStep } : {}),
      }).filter(([key, next]) => next !== undefined && next !== current[key]);
      known.step = currentStep;
      if (changed.length > 0) {
        draftStorage.setItem(
          CREATE_FLOW_ANONYMOUS_KEY,
          JSON.stringify({ ...current, ...Object.fromEntries(changed) }),
        );
      }
      return { ok: true };
    }
    if (!options?.force) {
      if (!createFlowStateHasProgress(value)) {
        return { ok: false, reason: "emptier" };
      }
      if (wouldEmptyCreateFlowDraft(value, current)) {
        return { ok: false, reason: "emptier" };
      }
      if (
        storedRev > known.rev &&
        createFlowStateHasProgress(current) &&
        !sameCreateFlowDraftSnapshot(value, current)
      ) {
        return { ok: false, reason: "stale" };
      }
    }
    // The page learns of the mark a moment after the storage has it.
    const isMarkKept =
      !options?.force && current.startCounted && !value.editingPublishedRuleId;
    const rev = Math.max(Date.now(), storedRev + 1);
    draftStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(isMarkKept ? { ...value, startCounted: true } : value),
    );
    draftStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, String(rev));
    known.rev = rev;
    known.step = value.currentStep;
    keepLastAccount();
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

/**
 * Marks the stored draft of a new Rule as counted. `none`: there is none with
 * an answer, or the mark did not stay.
 */
export function markStoredDraftCounted(): "new" | "before" | "none" {
  if (typeof window === "undefined") return "none";
  try {
    const stored = readStoredAsItIs();
    if (stored.startCounted) return "before";
    if (!isRuleStarted(stored)) return "none";
    draftStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ ...stored, startCounted: true }),
    );
    return readStoredAsItIs().startCounted ? "new" : "none";
  } catch {
    return "none";
  }
}

/** Leaves the words kept on cards: only the caller knows whose go with this draft. */
export function clearAnonymousCreateFlowStorage(options?: {
  /** Keep the staged logo so a failed upload can retry. */
  preservePendingAvatar?: boolean;
}): void {
  if (typeof window === "undefined") return;
  // Once the draft is out, a page that opened none would name another copy.
  withDraftCopy(draftCopyNow(), () => clearCopy(options));
}

function clearCopy(options?: { preservePendingAvatar?: boolean }): void {
  clearAccountDraftUnread();
  try {
    draftStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
    draftStorage.removeItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    draftStorage.removeItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
    draftStorage.removeItem(CREATE_FLOW_INVITES_PENDING_KEY);
  } catch {
    // ignore
  }
  // Clearing a copy this tab does not show must not make it forget its own.
  if (seen.copy === draftCopyNow()) seen = { ...seen, rev: 0, step: undefined };
  if (options?.preservePendingAvatar) return;
  // In this order, so a logo picked for the next draft is not taken out.
  void clearPendingCommunityAvatarFile();
  forgetFlushedCommunityAvatarUrl();
}

export function setTransferPendingFlag(saveId: string): void {
  if (typeof window === "undefined") return;
  try {
    draftStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, saveId);
  } catch {
    // ignore
  }
}

export function hasTransferPendingFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(draftStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY));
  } catch {
    return false;
  }
}

/** True only for the link this browser asked for last. */
export function isPendingTransfer(saveId: string | null): boolean {
  // "1" is what browsers from before the id hold, and it names no request.
  if (typeof window === "undefined" || !saveId || saveId === "1") return false;
  try {
    return draftStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY) === saveId;
  } catch {
    return false;
  }
}

const answersToInviteWith = (answers: CreateFlowState): string =>
  answersVersion(withoutAddress(answers));

function invitesMark(saveId: string, answers: CreateFlowState): string {
  return `${saveId} ${answersToInviteWith(answers)}`;
}

/**
 * Send invitations was pressed here for `pressed`, and a link for it just went
 * out with `sent`. When those differ, nobody has agreed to send `sent`: it can
 * hold a person another tab added. Kept in this browser and not in the link or
 * the draft: those can be made by someone else, and would then finish a Rule
 * and mail people on a click.
 */
export function setInvitesPending(
  pressed: CreateFlowState,
  sent: CreateFlowState,
): void {
  if (typeof window === "undefined") return;
  if (answersToInviteWith(pressed) !== answersToInviteWith(sent)) return;
  try {
    const saveId = draftStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
    if (!saveId) return;
    draftStorage.setItem(
      CREATE_FLOW_INVITES_PENDING_KEY,
      invitesMark(saveId, sent),
    );
  } catch {
    // ignore
  }
}

/**
 * A link asked for later was for something else, so the last one decides. The
 * press covers only the Rule and the list it was made for, so with any other
 * answers somebody has to press again.
 */
export function areInvitesPending(
  saveId: string | null,
  answers: CreateFlowState,
): boolean {
  if (!saveId || !isPendingTransfer(saveId)) return false;
  try {
    return (
      draftStorage.getItem(CREATE_FLOW_INVITES_PENDING_KEY) ===
      invitesMark(saveId, answers)
    );
  } catch {
    return false;
  }
}

/** Drop the transfer flag without touching the stored draft. */
export function clearTransferPendingFlag(): void {
  if (typeof window === "undefined") return;
  try {
    draftStorage.removeItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
    draftStorage.removeItem(CREATE_FLOW_INVITES_PENDING_KEY);
  } catch {
    // ignore
  }
}

/** Test helper: this tab has not observed another tab’s write yet. */
export function resetAnonymousDraftWriteTracking(): void {
  seen = { copy: "", rev: 0, step: undefined };
}

/** One-time cleanup of pre–anonymous-draft keys. */
export function clearLegacyCreateFlowKeysOnce(): void {
  if (typeof window === "undefined") return;
  try {
    const done = window.sessionStorage.getItem("create-flow-legacy-cleared");
    if (done) return;
    window.localStorage.removeItem(LEGACY_LIVE_KEY);
    window.localStorage.removeItem(LEGACY_DRAFT_KEY);
    window.sessionStorage.setItem("create-flow-legacy-cleared", "1");
  } catch {
    // ignore
  }
}
