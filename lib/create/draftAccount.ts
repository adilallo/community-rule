import type { CreateFlowState } from "../../app/(app)/create/types";
import { createFlowStateHasProgress } from "./draftHydrationUtils";
import { shortHash } from "./shortHash";

/**
 * The browser keeps a draft for each account. A copy is the ending of the
 * storage names it uses: none for a draft made with nobody logged in,
 * `:<account>` for an account's own, `:<account>:next` for one made with
 * nobody logged in that waits until the account's own has ended.
 */
export type DraftCopy = string;

export const PLAIN_COPY: DraftCopy = "";
export const ownCopy = (account: string): DraftCopy => `:${account}`;
export const nextCopy = (account: string): DraftCopy => `:${account}:next`;

export const DRAFT_KEY = "create-flow-anonymous" as const;
export const OPEN_CARD_KEY = "create-flow-open-card";
export const CARD_VISIT_KEY = "create-flow-community-card-visit";

const LAST_ACCOUNT_KEY = "create-flow-last-account";

/**
 * The account last seen logged in here. Its draft still shows after its login
 * has ended.
 */
type LastAccount = { id: string; email: string };

type OpenedCopy = {
  account: string | null;
  copy: DraftCopy;
  /** Create asks the session itself, so what Profile opened counts only there. */
  place: "create" | "profile";
  mark: string | null;
};

let opened: OpenedCopy | null = null;
let held: DraftCopy | null = null;
/** `undefined` while the page load brought no answer that still counts. */
let serverAccount: string | null | undefined;
let hasOpened = false;
let waiting: (() => void)[] = [];

const emailHash = (email: string) => shortHash(email.trim().toLowerCase());

function readMark(): string | null {
  try {
    return window.localStorage.getItem(LAST_ACCOUNT_KEY);
  } catch {
    return null;
  }
}

function readLastAccount(): LastAccount | null {
  try {
    const last = JSON.parse(
      readMark() ?? "null",
    ) as Partial<LastAccount> | null;
    return typeof last?.id === "string" && typeof last.email === "string"
      ? { id: last.id, email: last.email }
      : null;
  } catch {
    return null;
  }
}

export function lastAccountId(): string | null {
  return readLastAccount()?.id ?? null;
}

export function rememberLastAccount(user: { id: string; email: string }): void {
  const mark = JSON.stringify({ id: user.id, email: emailHash(user.email) });
  if (readMark() === mark) return;
  try {
    window.localStorage.setItem(LAST_ACCOUNT_KEY, mark);
  } catch {
    // Storage blocked: no draft is stored either.
  }
}

/** Call after Log out and Delete account. */
export function forgetLastAccount(): void {
  try {
    window.localStorage.removeItem(LAST_ACCOUNT_KEY);
  } catch {
    // Storage blocked: nothing was written.
  }
}

/** One that cannot be read may be a draft too. */
export function hasDraftIn(copy: DraftCopy): boolean {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(DRAFT_KEY + copy);
  } catch {
    return false;
  }
  if (!raw) return false;
  try {
    const draft: unknown = JSON.parse(raw);
    return (
      typeof draft === "object" &&
      draft !== null &&
      createFlowStateHasProgress(draft as CreateFlowState)
    );
  } catch {
    return true;
  }
}

function copyFor(account: string | null): DraftCopy {
  const id = account ?? lastAccountId();
  if (id === null) return PLAIN_COPY;
  const copies = [ownCopy(id), nextCopy(id), PLAIN_COPY];
  return copies.find(hasDraftIn) ?? (account === null ? PLAIN_COPY : copies[0]);
}

const isCreatePage = () => window.location.pathname.startsWith("/create");

/** Before the session has answered, only a draft made with nobody logged in shows. */
function copyBeforeSession(): DraftCopy {
  return serverAccount === undefined ? PLAIN_COPY : copyFor(serverAccount);
}

export function draftCopyNow(): DraftCopy {
  if (held !== null) return held;
  if (typeof window === "undefined") return PLAIN_COPY;
  if (opened && (opened.place === "create" || !isCreatePage())) {
    return opened.copy;
  }
  return isCreatePage() ? copyBeforeSession() : copyFor(null);
}

/**
 * For a read while React renders: on the way to Create the address is still
 * that of the page before.
 */
export function withEarlyDraftCopy<T>(read: () => T): T {
  if (typeof window === "undefined" || held !== null) return read();
  return withDraftCopy(
    opened?.place === "create" ? opened.copy : copyBeforeSession(),
    read,
  );
}

/** `run` must not wait: the copy is held for everything that runs meanwhile. */
export function withDraftCopy<T>(copy: DraftCopy, run: () => T): T {
  const before = held;
  held = copy;
  try {
    return run();
  } finally {
    held = before;
  }
}

/** The account the draft on this page belongs to, if it is an account's. */
export function draftCopyAccount(): string | undefined {
  return draftCopyNow().split(":")[1] || undefined;
}

/**
 * True when a link sent to `email` takes the draft along. The draft of an
 * account goes to the address of that account only.
 */
export function draftGoesTo(email: string): boolean {
  const account = draftCopyAccount();
  if (account === undefined) return true;
  const last = readLastAccount();
  return last?.id === account && last.email === emailHash(email);
}

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const namedForCopy = (storage: () => Storage): DraftStorage => ({
  getItem: (name) => storage().getItem(name + draftCopyNow()),
  setItem: (name, value) => storage().setItem(name + draftCopyNow(), value),
  removeItem: (name) => storage().removeItem(name + draftCopyNow()),
});

/** `localStorage` and `sessionStorage`, with the names of the draft's copy. */
export const draftStorage = namedForCopy(() => window.localStorage);
export const draftSession = namedForCopy(() => window.sessionStorage);

/** The words a tab has open go on with the draft they belong to. */
export function moveSessionItems(
  from: DraftCopy,
  to: DraftCopy,
  options?: { onlyIfFree?: boolean },
): void {
  for (const name of [OPEN_CARD_KEY, CARD_VISIT_KEY]) {
    try {
      const value = window.sessionStorage.getItem(name + from);
      if (value === null) continue;
      if (
        options?.onlyIfFree &&
        window.sessionStorage.getItem(name + to) !== null
      ) {
        continue;
      }
      window.sessionStorage.setItem(name + to, value);
      window.sessionStorage.removeItem(name + from);
    } catch {
      // Blocked or full: they stay with the copy they were in.
    }
  }
}

/**
 * Who the server saw when it drew this page. It counts for this page load
 * only: a page reached within the site can hold an older answer.
 */
export function offerServerAccount(account: string | null): void {
  if (hasOpened || serverAccount !== undefined) return;
  const [load] = performance.getEntriesByType?.("navigation") ?? [];
  if (!load || !new URL(load.name).pathname.startsWith("/create")) return;
  const last = lastAccountId();
  if (account === null || last === null || last === account) {
    serverAccount = account;
  }
}

export function pinDraftCopy(
  account: string | null,
  place: OpenedCopy["place"],
  copy: DraftCopy = copyFor(account),
): void {
  opened = { account, place, copy, mark: readMark() };
  hasOpened = true;
  serverAccount = undefined;
  const ready = waiting;
  waiting = [];
  ready.forEach((resolve) => resolve());
}

/**
 * Call when the draft this tab had stored is gone from its copy: a login in
 * another tab moves it into the account's, and this tab goes on with it there.
 */
export function followDraftCopy(
  isThisDraft: (_copy: DraftCopy) => boolean,
): void {
  if (opened?.copy !== PLAIN_COPY || held !== null) return;
  const account = opened.account ?? lastAccountId();
  if (account === null || hasDraftIn(PLAIN_COPY)) return;
  const copies = [ownCopy(account), nextCopy(account)].filter(hasDraftIn);
  // The other tab can have changed it since, so an unknown one is it too.
  const copy = copies.find(isThisDraft) ?? copies[0];
  if (copy === undefined) return;
  opened = { ...opened, copy, mark: readMark() };
  moveSessionItems(PLAIN_COPY, copy);
}

/**
 * Log out in another tab forgets the account. A page still open there goes on
 * with its draft, and that must show again after a reload.
 */
export function keepLastAccount(): void {
  if (!opened?.mark || readMark() !== null) return;
  if (JSON.parse(opened.mark)?.id !== draftCopyAccount()) return;
  window.localStorage.setItem(LAST_ACCOUNT_KEY, opened.mark);
}

/** Call as Create or Profile is left. What that page still stores in the same go counts. */
export function leaveDraftCopy(): void {
  const left = opened;
  waiting = [];
  serverAccount = undefined;
  hasOpened = true;
  queueMicrotask(() => {
    if (opened === left) opened = null;
  });
}

/** True while an account's draft may be stored here and nobody knows whose page this is. */
export function isDraftAccountAwaited(): boolean {
  if (held !== null || opened?.place === "create") return false;
  if (serverAccount !== undefined || !isCreatePage()) return false;
  const last = lastAccountId();
  return last !== null && [ownCopy(last), nextCopy(last)].some(hasDraftIn);
}

/** False once another account has logged in here, or this one has logged out. */
export function isLastAccountUnchanged(): boolean {
  return opened !== null && opened.mark === readMark();
}

/** Never resolves on a page that was left meanwhile. */
export function whenDraftAccountKnown(): Promise<void> {
  return new Promise((resolve) => {
    waiting.push(resolve);
  });
}

/** Test helper: a new page load. */
export function resetDraftAccount(): void {
  opened = null;
  held = null;
  serverAccount = undefined;
  hasOpened = false;
  waiting = [];
}
