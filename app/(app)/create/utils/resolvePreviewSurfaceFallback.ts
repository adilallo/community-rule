import type { CreateFlowState } from "../types";
import { withEarlyDraftCopy } from "../../../../lib/create/draftAccount";
import {
  isPreviewSurfaceColor,
  randomPreviewSurfaceColor,
} from "../../../../lib/create/previewSurfaceColor";
import {
  isAnotherDraftStored,
  readAnonymousCreateFlowStateUntracked,
} from "./anonymousDraftStorage";

function tintOrUndefined(value: string | undefined): string | undefined {
  return value && isPreviewSurfaceColor(value) ? value : undefined;
}

/**
 * The stored draft, unless it is another one than the page shows. The page can
 * ask before the provider has read it, and `shown` is empty then.
 */
function readShownDraft(shown: CreateFlowState = {}): CreateFlowState {
  return withEarlyDraftCopy(() =>
    isAnotherDraftStored(shown) ? {} : readAnonymousCreateFlowStateUntracked(),
  );
}

/**
 * True when the draft in this browser has a photo. A guest's photo is read from
 * IndexedDB after the first paint, so no URL yet does not mean no photo.
 */
export function draftHasPhoto(shown?: CreateFlowState): boolean {
  const draft = readShownDraft(shown);
  return Boolean(draft.communityAvatarUrl || draft.communityAvatarFileName);
}

/** The fill of the draft on the page or in this browser, if it is one of the eight tints. */
function readDraftPreviewSurfaceColor(
  shown: CreateFlowState = {},
): string | undefined {
  return (
    tintOrUndefined(shown.previewSurfaceColor) ??
    tintOrUndefined(readShownDraft(shown).previewSurfaceColor)
  );
}

/** The draft's fill, or else the one the page already shows, or a new one. */
export function resolvePreviewSurfaceFallback(
  shown?: CreateFlowState,
  onPage?: string,
): string {
  return (
    readDraftPreviewSurfaceColor(shown) ?? onPage ?? randomPreviewSurfaceColor()
  );
}
