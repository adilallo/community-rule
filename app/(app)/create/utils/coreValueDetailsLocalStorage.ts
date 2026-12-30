import { draftStorage } from "../../../../lib/create/draftAccount";
import { remapCoreValueRecord } from "../../../../lib/create/idAliases";
import type { CoreValueDetailEntry } from "../types";

/** Persists meaning/signals per chip id across refresh (esp. signed-in create flow, in-memory only). */
export const CORE_VALUE_DETAILS_STORAGE_KEY =
  "create-flow-core-value-details" as const;

export function readCoreValueDetailsFromLocalStorage(): Record<
  string,
  CoreValueDetailEntry
> {
  if (typeof window === "undefined") return {};
  try {
    const raw = draftStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const out: Record<string, CoreValueDetailEntry> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (!v || typeof v !== "object") continue;
      const o = v as Record<string, unknown>;
      if (typeof o.meaning !== "string" || typeof o.signals !== "string") {
        continue;
      }
      out[k] = {
        meaning: o.meaning,
        signals: o.signals,
        ...(typeof o.supportText === "string"
          ? { supportText: o.supportText }
          : {}),
      };
    }
    return remapCoreValueRecord(out);
  } catch {
    return {};
  }
}

export function writeCoreValueDetailsToLocalStorage(
  value: Record<string, CoreValueDetailEntry> | undefined,
): void {
  if (typeof window === "undefined") return;
  try {
    const next =
      value && Object.keys(value).length > 0 ? JSON.stringify(value) : null;
    // Every write makes the other tabs read the draft again.
    if (draftStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY) === next) {
      return;
    }
    if (next === null) {
      draftStorage.removeItem(CORE_VALUE_DETAILS_STORAGE_KEY);
      return;
    }
    draftStorage.setItem(CORE_VALUE_DETAILS_STORAGE_KEY, next);
  } catch {
    // quota / private mode
  }
}

export function clearCoreValueDetailsLocalStorage(): void {
  if (typeof window === "undefined") return;
  try {
    draftStorage.removeItem(CORE_VALUE_DETAILS_STORAGE_KEY);
  } catch {
    // ignore
  }
}
