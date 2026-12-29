"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  PREVIEW_SURFACE_TINTS,
  dominantColorFromImageUrl,
  isPreviewSurfaceColor,
  readableSurfaceColor,
} from "../../../../lib/create/previewSurfaceColor";
import { useCreateFlow } from "../context/CreateFlowContext";
import {
  draftHasPhoto,
  resolvePreviewSurfaceFallback,
} from "../utils/resolvePreviewSurfaceFallback";

/**
 * Fill for the review preview card. An uploaded photo contributes its most
 * common color, lightened when text could not be read on it; no photo gets one
 * of eight tints. Either is kept with the draft, so a reload and the finished
 * Rule keep it. An opened finished Rule keeps the color it came with until its
 * photo changes, or fixing a word would give the Rule another color.
 *
 * @param imageUrl Uploaded logo URL, or `null` when the user skipped the photo.
 * @param keeps False when the page only shows the color.
 * @returns A CSS color, or `undefined` before the client resolves one.
 *
 * @example
 * const color = usePreviewSurfaceColor(avatarUrl, true);
 */
export function usePreviewSurfaceColor(
  imageUrl: string | null,
  keeps: boolean,
): string | undefined {
  const { state, draftRead, keepSurfaceColor } = useCreateFlow();
  const storedColor = state.previewSurfaceColor;
  const finishedRuleColor = state.editingPublishedRuleId?.trim()
    ? readableSurfaceColor(storedColor)
    : undefined;
  const readsPhoto = !finishedRuleColor;
  const [color, setColor] = useState<string | undefined>(() =>
    imageUrl || isPreviewSurfaceColor(storedColor ?? "")
      ? readableSurfaceColor(storedColor)
      : undefined,
  );
  /** Kept, so that a tint picked before the draft was read stays the same. */
  const tintRef = useRef<string | undefined>(undefined);
  const photoRef = useRef<{ url: string; color: string } | null>(null);
  const latestRef = useRef({ state, keeps });
  useLayoutEffect(() => {
    latestRef.current = { state, keeps };
  });

  useLayoutEffect(() => {
    const shown = latestRef.current.state;
    let next: string | undefined;
    if (finishedRuleColor) {
      next = finishedRuleColor;
    } else if (imageUrl) {
      next =
        readableSurfaceColor(storedColor) ??
        (photoRef.current?.url === imageUrl
          ? photoRef.current.color
          : undefined);
      if (!next) return;
    } else if (
      !isPreviewSurfaceColor(storedColor ?? "") &&
      draftHasPhoto(shown)
    ) {
      // Teal is what a Rule saved without a color is drawn on.
      setColor(readableSurfaceColor(storedColor) ?? PREVIEW_SURFACE_TINTS[0]);
      return;
    } else {
      next = resolvePreviewSurfaceFallback(shown, tintRef.current);
      tintRef.current = next;
    }
    if (keeps && next !== storedColor) keepSurfaceColor(next);
    // Apply before paint so a reload does not flash the teal token.
    setColor(next);
  }, [
    imageUrl,
    storedColor,
    finishedRuleColor,
    keeps,
    keepSurfaceColor,
    draftRead,
  ]);

  // Once per photo. Two tabs can get two colors from one photo, and reading it
  // again for a color from the other tab would store the two in turn forever.
  useEffect(() => {
    if (!imageUrl || !readsPhoto) return;

    let cancelled = false;
    void dominantColorFromImageUrl(imageUrl).then((extracted) => {
      if (cancelled) return;
      const latest = latestRef.current;
      // A photo that will not load keeps the color it gave before.
      const next =
        extracted ??
        readableSurfaceColor(latest.state.previewSurfaceColor) ??
        resolvePreviewSurfaceFallback(latest.state, tintRef.current);
      photoRef.current = { url: imageUrl, color: next };
      if (latest.keeps && next !== latest.state.previewSurfaceColor) {
        keepSurfaceColor(next);
      }
      setColor(next);
    });

    return () => {
      cancelled = true;
    };
  }, [imageUrl, readsPhoto, keepSurfaceColor]);

  return color;
}
