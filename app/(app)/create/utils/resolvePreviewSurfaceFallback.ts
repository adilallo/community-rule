import type { CreateFlowState } from "../types";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import {
  isPreviewSurfaceColor,
  randomPreviewSurfaceColor,
} from "../../../../lib/create/previewSurfaceColor";
import {
  isStoredAnonymousDraftNewer,
  readAnonymousCreateFlowStateUntracked,
  writeAnonymousCreateFlowState,
  type AnonymousDraftWriteResult,
} from "./anonymousDraftStorage";

function validPreviewSurfaceColor(
  value: string | undefined,
): string | undefined {
  return typeof value === "string" && isPreviewSurfaceColor(value)
    ? value
    : undefined;
}

/** Existing draft fill from React state or localStorage, if it is a stored hsl. */
export function readDraftPreviewSurfaceColor(
  storedFallback?: string,
): string | undefined {
  return (
    validPreviewSurfaceColor(storedFallback) ??
    validPreviewSurfaceColor(
      readAnonymousCreateFlowStateUntracked().previewSurfaceColor,
    )
  );
}

/**
 * Keep a fallback fill on the anonymous draft immediately. The provider’s
 * first mirrored write is skipped, so waiting on React state loses the color
 * across reload. `state` is merged so a write before hydrate does not drop
 * other draft fields already in memory. Reads are untracked so a newer tab’s
 * rev is still stale if this tab then writes a different snapshot.
 */
export function persistDraftPreviewSurfaceColor(
  color: string,
  state: CreateFlowState = {},
): AnonymousDraftWriteResult {
  const next = validPreviewSurfaceColor(color);
  if (!next) return { ok: true };
  const current = readAnonymousCreateFlowStateUntracked();
  const stored = validPreviewSurfaceColor(current.previewSurfaceColor);
  const merged: CreateFlowState = {
    ...current,
    ...state,
    previewSurfaceColor: stored ?? next,
  };
  if (!createFlowStateHasProgress(merged)) return { ok: true };
  return writeAnonymousCreateFlowState(merged);
}

/**
 * Reuse the draft fill when one exists; otherwise pick one and write it now.
 * Reads localStorage itself so a child effect can run before context hydrates.
 */
export function resolvePreviewSurfaceFallback(
  storedFallback?: string,
): string {
  const existing = readDraftPreviewSurfaceColor(storedFallback);
  if (existing) return existing;
  const color = randomPreviewSurfaceColor();
  if (!isStoredAnonymousDraftNewer()) {
    persistDraftPreviewSurfaceColor(color);
  }
  return color;
}
