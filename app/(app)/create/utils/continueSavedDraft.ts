import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import messages from "../../../../messages/en/index";
import type { CreateFlowState } from "../types";
import { readAnonymousCreateFlowState } from "./anonymousDraftStorage";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";
import { seedContinuedDraftLocalStorage } from "./seedContinuedDraftLocalStorage";

/** Viewing a create-flow page may write this without changing the draft itself. */
const EPHEMERAL_KEYS = new Set(["currentStep"]);

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      const child = record[key];
      if (child === undefined) continue;
      out[key] = canonical(child);
    }
    return out;
  }
  return value;
}

function sameSnapshot(a: unknown, b: unknown): boolean {
  return JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
}

function omitEphemeral(state: CreateFlowState): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(state)) {
    if (EPHEMERAL_KEYS.has(key) || value === undefined) continue;
    out[key] = value;
  }
  return out;
}

/**
 * True when Continue would overwrite a different in-progress draft in this
 * browser. Empty storage, a currentStep-only viewing write, and a snapshot
 * that already is the saved draft do not need a confirm.
 */
export function continueSavedDraftWouldReplaceBrowserDraft(
  serverState: CreateFlowState,
): boolean {
  const local = omitEphemeral(readAnonymousCreateFlowState());
  const localDetails = readCoreValueDetailsFromLocalStorage();
  const hasAnonymousContent = Object.keys(local).length > 0;
  const hasDetails = Object.keys(localDetails).length > 0;
  if (!hasAnonymousContent && !hasDetails) return false;

  if (hasAnonymousContent && !sameSnapshot(local, omitEphemeral(serverState))) {
    return true;
  }
  if (hasDetails) {
    return !sameSnapshot(
      localDetails,
      serverState.coreValueDetailsByChipId ?? {},
    );
  }
  return false;
}

/**
 * Write the account draft into the browser after the person agrees, when a
 * different browser draft would be replaced.
 *
 * @returns `false` when they chose to keep the browser draft (storage unchanged).
 */
export async function continueSavedDraftFromProfile(
  serverState: CreateFlowState,
  requestConfirm: (_opts: AsyncConfirmOptions) => Promise<boolean>,
): Promise<boolean> {
  if (continueSavedDraftWouldReplaceBrowserDraft(serverState)) {
    const copy = messages.pages.profile.replaceDraft;
    const agreed = await requestConfirm({
      title: copy.title,
      description: copy.description,
      proceedText: copy.proceed,
      cancelText: copy.cancel,
    });
    if (!agreed) return false;
  }
  seedContinuedDraftLocalStorage(serverState);
  return true;
}
