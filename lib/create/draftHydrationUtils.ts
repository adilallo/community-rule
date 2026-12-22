import type { CreateFlowState } from "../../app/(app)/create/types";

/**
 * Viewing / chrome writes that must not count as a draft in progress.
 * A Save-and-exit remnant of step + preview fill used to look like a draft
 * and then overwrite a fuller saved snapshot.
 */
export const EPHEMERAL_CREATE_FLOW_DRAFT_KEYS = new Set([
  "currentStep",
  "previewSurfaceColor",
]);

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

/** Drop step/fill keys so conflict and hydrate checks look at real progress. */
export function omitEphemeralCreateFlowDraftFields(
  state: CreateFlowState,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(state)) {
    if (EPHEMERAL_CREATE_FLOW_DRAFT_KEYS.has(key) || value === undefined) {
      continue;
    }
    out[key] = value;
  }
  return out;
}

/** True when any key is present, including a viewing-only currentStep write. */
export function createFlowStateHasKeys(state: CreateFlowState): boolean {
  return Object.keys(state).length > 0;
}

/** True when the payload has answers, picks, or copy — not only step/fill. */
export function createFlowStateHasProgress(state: CreateFlowState): boolean {
  return Object.keys(omitEphemeralCreateFlowDraftFields(state)).length > 0;
}

export function sameCreateFlowDraftSnapshot(
  a: CreateFlowState,
  b: CreateFlowState,
): boolean {
  return (
    JSON.stringify(canonical(omitEphemeralCreateFlowDraftFields(a))) ===
    JSON.stringify(canonical(omitEphemeralCreateFlowDraftFields(b)))
  );
}

/**
 * True when writing `incoming` would replace a draft that still has picks or
 * copy with a step/fill remnant (or empty object).
 */
export function wouldEmptyCreateFlowDraft(
  incoming: CreateFlowState,
  stored: CreateFlowState,
): boolean {
  return (
    createFlowStateHasProgress(stored) && !createFlowStateHasProgress(incoming)
  );
}
