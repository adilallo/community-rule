/**
 * IndexedDB staging for community avatar when the user picks a file before
 * a session exists. Cleared after successful upload or explicit clear.
 *
 * Removing a file takes a wait, and the next draft may be read before it ends.
 * So a file is kept with the draft it was picked for, and is never handed to
 * another one.
 */

import { readLogoDraft } from "./logoDraft";

const DB_NAME = "community-rule-pending-uploads";
const DB_VERSION = 1;
const STORE = "communityAvatar";
const KEY = "pending";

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
  const draft = readLogoDraft();
  if (typeof indexedDB === "undefined") {
    throw new Error("indexedDB is not available");
  }
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("indexedDB write failed"));
      tx.objectStore(STORE).put({ file, draft }, KEY);
    });
  } finally {
    db.close();
  }
}

/** Read staged file without removing it (caller clears after successful upload). */
export async function readPendingCommunityAvatarFile(): Promise<File | null> {
  if (typeof indexedDB === "undefined") return null;
  const db = await openDb();
  try {
    return await new Promise<File | null>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      tx.onerror = () => reject(tx.error ?? new Error("indexedDB read failed"));
      const getReq = tx.objectStore(STORE).get(KEY);
      getReq.onsuccess = () => {
        const { file, draft } = stagedRecord(getReq.result);
        resolve(draft === readLogoDraft() ? file : null);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  } finally {
    db.close();
  }
}

/**
 * @param draft the draft whose logo goes. A file picked for a later one stays.
 */
export async function clearPendingCommunityAvatarFile(
  draft = readLogoDraft(),
): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("indexedDB clear failed"));
      const store = tx.objectStore(STORE);
      const getReq = store.get(KEY);
      getReq.onsuccess = () => {
        const staged = stagedRecord(getReq.result).draft;
        if (staged === draft || staged !== readLogoDraft()) store.delete(KEY);
      };
    });
  } catch {
    // ignore missing DB / quota
  } finally {
    db.close();
  }
}
