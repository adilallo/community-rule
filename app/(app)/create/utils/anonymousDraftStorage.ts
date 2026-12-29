import type { CreateFlowState } from "../types";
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
import { clearAccountDraftUnread } from "./unreadAccountDraft";

/** Anonymous in-progress create flow (local only until magic-link transfer). */
export const CREATE_FLOW_ANONYMOUS_KEY = "create-flow-anonymous" as const;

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

let lastSeenRev = 0;

/**
 * The step this tab stored last, or its own when it took in a draft. A step
 * alone is stored only when the person moves here: two tabs on different steps
 * would otherwise answer each other's writes forever.
 */
let lastStoredStep: CreateFlowState["currentStep"];

/** For a draft from the storage, before the page shows it on `step`. */
export function setStepOfStoredDraft(
  step: CreateFlowState["currentStep"],
): void {
  lastStoredStep = step;
}

function readStoredRev(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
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

/** Peek storage without marking this tab as having seen the stored rev. */
export function readAnonymousCreateFlowStateUntracked(): CreateFlowState {
  if (typeof window === "undefined") return {};
  try {
    return parseStoredState(
      window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY),
    );
  } catch {
    return {};
  }
}

export function readAnonymousCreateFlowState(): CreateFlowState {
  const state = readAnonymousCreateFlowStateUntracked();
  lastSeenRev = Math.max(lastSeenRev, readStoredRev());
  return state;
}

/** True when another tab has written a rev this tab has not adopted yet. */
export function isStoredAnonymousDraftNewer(): boolean {
  return readStoredRev() > lastSeenRev;
}

/** True when something is stored that no page can show. It may be a draft. */
export function isStoredDraftUnreadable(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY);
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
  return (
    lastSeenRev > 0 &&
    readStoredRev() <= lastSeenRev &&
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

export type AnonymousDraftWriteResult =
  | { ok: true }
  | { ok: false; reason: "stale" | "emptier" };

export function writeAnonymousCreateFlowState(
  value: CreateFlowState,
  options?: { force?: boolean },
): AnonymousDraftWriteResult {
  if (typeof window === "undefined") return { ok: true };
  try {
    const current = readAnonymousCreateFlowStateUntracked();
    const storedRev = readStoredRev();
    if (
      createFlowStateHasProgress(current) &&
      sameCreateFlowDraftSnapshot(value, current)
    ) {
      lastSeenRev = Math.max(lastSeenRev, storedRev);
      const {
        previewSurfaceColor,
        serverDraftRevision,
        lastFinish,
        currentStep,
      } = value;
      const changed = Object.entries({
        previewSurfaceColor,
        serverDraftRevision,
        lastFinish,
        ...(currentStep !== lastStoredStep ? { currentStep } : {}),
      }).filter(
        ([key, next]) => typeof next === "string" && next !== current[key],
      );
      lastStoredStep = currentStep;
      if (changed.length > 0) {
        window.localStorage.setItem(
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
        storedRev > lastSeenRev &&
        createFlowStateHasProgress(current) &&
        !sameCreateFlowDraftSnapshot(value, current)
      ) {
        return { ok: false, reason: "stale" };
      }
    }
    const rev = Math.max(Date.now(), storedRev + 1);
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(value),
    );
    window.localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, String(rev));
    lastSeenRev = rev;
    lastStoredStep = value.currentStep;
    return { ok: true };
  } catch {
    return { ok: true };
  }
}

/** Leaves the words kept on cards: only the caller knows whose go with this draft. */
export function clearAnonymousCreateFlowStorage(options?: {
  /** Keep the staged logo so a failed upload can retry. */
  preservePendingAvatar?: boolean;
}): void {
  if (typeof window === "undefined") return;
  clearAccountDraftUnread();
  try {
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    window.localStorage.removeItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
    window.localStorage.removeItem(CREATE_FLOW_INVITES_PENDING_KEY);
  } catch {
    // ignore
  }
  lastSeenRev = 0;
  lastStoredStep = undefined;
  if (options?.preservePendingAvatar) return;
  // In this order, so a logo picked for the next draft is not taken out.
  void clearPendingCommunityAvatarFile();
  forgetFlushedCommunityAvatarUrl();
}

export function setTransferPendingFlag(saveId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, saveId);
  } catch {
    // ignore
  }
}

export function hasTransferPendingFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(
      window.localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY),
    );
  } catch {
    return false;
  }
}

/** True only for the link this browser asked for last. */
export function isPendingTransfer(saveId: string | null): boolean {
  // "1" is what browsers from before the id hold, and it names no request.
  if (typeof window === "undefined" || !saveId || saveId === "1") return false;
  try {
    return (
      window.localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY) === saveId
    );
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
    const saveId = window.localStorage.getItem(
      CREATE_FLOW_TRANSFER_PENDING_KEY,
    );
    if (!saveId) return;
    window.localStorage.setItem(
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
      window.localStorage.getItem(CREATE_FLOW_INVITES_PENDING_KEY) ===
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
    window.localStorage.removeItem(CREATE_FLOW_TRANSFER_PENDING_KEY);
    window.localStorage.removeItem(CREATE_FLOW_INVITES_PENDING_KEY);
  } catch {
    // ignore
  }
}

/** Test helper: this tab has not observed another tab’s write yet. */
export function resetAnonymousDraftWriteTracking(): void {
  lastSeenRev = 0;
  lastStoredStep = undefined;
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
