/**
 * IndexedDB staging for community avatar when the user picks a file before
 * a session exists. Cleared after successful upload or explicit clear.
 *
 * Removing a file takes a wait, and the next draft may be read before it ends.
 * So a file is kept with the draft it was picked for, and is never handed to
 * another one.
 */

import { isDraftAccountAwaited, whenDraftAccountKnown } from "./draftAccount";
import { readLogoDraft, readLogoDrafts } from "./logoDraft";

const DB_NAME = "community-rule-pending-uploads";
const DB_VERSION = 1;
const STORE = "communityAvatar";
/** The one place there was before each draft got its own. */
const KEY = "pending";

const keyFor = (draft: string) => (draft === "" ? KEY : `${KEY}:${draft}`);

/** A draft without a number gets `0` as it moves into an account's copy. */
const isOfDraft = (staged: string, draft: string) =>
  staged === draft || (staged === "" && draft === "0");

/** A logo is for the draft this page shows, so it waits until that is known. */
async function logoDraftOnceKnown(): Promise<string> {
  await whenDraftAccountKnown();
  return readLogoDraft();
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error ?? new Error("indexedDB open failed"));
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
  });
}

function coerceToFile(value: unknown): File | null {
  if (value instanceof File) return value;
  if (typeof Blob !== "undefined" && value instanceof Blob) {
    return new File([value], "community-avatar", {
      type: value.type || "application/octet-stream",
    });
  }
  return null;
}

/** Browsers from before the draft was kept hold the bare file: draft `""`. */
function stagedRecord(value: unknown): { file: File | null; draft: string } {
  if (value && typeof value === "object" && "file" in value) {
    const { file, draft } = value as { file: unknown; draft?: unknown };
    return { file: coerceToFile(file), draft: String(draft ?? "") };
  }
  return { file: coerceToFile(value), draft: "" };
}

export async function storePendingCommunityAvatarFile(file: File): Promise<void> {
  const draft = isDraftAccountAwaited()
    ? await logoDraftOnceKnown()
    : readLogoDraft();
  if (typeof indexedDB === "undefined") {
    throw new Error("indexedDB is not available");
  }
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("indexedDB write failed"));
      tx.objectStore(STORE).put({ file, draft }, keyFor(draft));
    });
  } finally {
    db.close();
  }
}

/** Read staged file without removing it (caller clears after successful upload). */
export async function readPendingCommunityAvatarFile(): Promise<File | null> {
  if (typeof indexedDB === "undefined") return null;
  if (isDraftAccountAwaited()) await whenDraftAccountKnown();
  const db = await openDb();
  try {
    return await new Promise<File | null>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      tx.onerror = () => reject(tx.error ?? new Error("indexedDB read failed"));
      const store = tx.objectStore(STORE);
      const read = (key: string, next?: () => void) => {
        const getReq = store.get(key);
        getReq.onsuccess = () => {
          const { file, draft } = stagedRecord(getReq.result);
          if (file && isOfDraft(draft, readLogoDraft())) resolve(file);
          else if (next) next();
          else resolve(null);
        };
        getReq.onerror = () => reject(getReq.error);
      };
      read(keyFor(readLogoDraft()), () => read(KEY));
    });
  } finally {
    db.close();
  }
}

/**
 * @param draft the draft whose logo goes. A file picked for a later one stays.
 */
export async function clearPendingCommunityAvatarFile(
  draft?: string,
): Promise<void> {
  const ended =
    draft ??
    (isDraftAccountAwaited() ? await logoDraftOnceKnown() : readLogoDraft());
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("indexedDB clear failed"));
      const store = tx.objectStore(STORE);
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return;
        const staged = stagedRecord(cursor.value).draft;
        const isOver = !readLogoDrafts().some((live) => isOfDraft(staged, live));
        if (isOfDraft(staged, ended) || isOver) cursor.delete();
        cursor.continue();
      };
    });
  } catch {
    // ignore missing DB / quota
  } finally {
    db.close();
  }
}
