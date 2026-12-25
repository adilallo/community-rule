import type { CreateFlowState } from "../types";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import {
  isPreviewSurfaceColor,
  randomPreviewSurfaceColor,
  readableSurfaceColor,
} from "../../../../lib/create/previewSurfaceColor";
import {
  isStoredAnonymousDraftNewer,
  readAnonymousCreateFlowStateUntracked,
  writeAnonymousCreateFlowState,
  type AnonymousDraftWriteResult,
} from "./anonymousDraftStorage";

function tintOrUndefined(value: string | undefined): string | undefined {
  return value && isPreviewSurfaceColor(value) ? value : undefined;
}

/**
 * True when the draft in this browser has a photo. A guest's photo is read from
 * IndexedDB after the first paint, so no URL yet does not mean no photo.
 */
export function draftHasPhoto(): boolean {
  const draft = readAnonymousCreateFlowStateUntracked();
  return Boolean(draft.communityAvatarUrl || draft.communityAvatarFileName);
}

/** Existing draft fill from React state or localStorage, if it is one of the eight tints. */
export function readDraftPreviewSurfaceColor(
  storedFallback?: string,
): string | undefined {
  return (
    tintOrUndefined(storedFallback) ??
    tintOrUndefined(
      readAnonymousCreateFlowStateUntracked().previewSurfaceColor,
    )
  );
}

/**
 * Keep the card's fill on the anonymous draft immediately. The provider’s
 * first mirrored write is skipped, so waiting on React state loses the color
 * across reload. `state` is merged so a write before hydrate does not drop
 * other draft fields already in memory. Reads are untracked so a newer tab’s
 * rev is still stale if this tab then writes a different snapshot.
 */
export function persistDraftPreviewSurfaceColor(
  color: string,
  state: CreateFlowState = {},
): AnonymousDraftWriteResult {
  const next = readableSurfaceColor(color);
  if (!next) return { ok: true };
  const current = readAnonymousCreateFlowStateUntracked();
  // A photo's color replaces a tint; a tint never replaces another.
  const stored = isPreviewSurfaceColor(next)
    ? tintOrUndefined(current.previewSurfaceColor)
    : undefined;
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
