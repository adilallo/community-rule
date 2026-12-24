"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import {
  PREVIEW_SURFACE_TINTS,
  dominantColorFromImageUrl,
  isPreviewSurfaceColor,
  readableSurfaceColor,
} from "../../../../lib/create/previewSurfaceColor";
import {
  draftHasPhoto,
  resolvePreviewSurfaceFallback,
} from "../utils/resolvePreviewSurfaceFallback";

/**
 * Fill for the review preview card. An uploaded photo contributes its most
 * common color, lightened when text could not be read on it; no photo gets one
 * of eight tints. Either is stored on the draft, so a reload and the finished
 * Rule keep it.
 *
 * @param imageUrl Uploaded logo URL, or `null` when the user skipped the photo.
 * @param storedFallback Draft `previewSurfaceColor`, if already picked.
 * @param persistFallback Writes the color onto React state.
 * @returns A CSS color, or `undefined` before the client resolves one.
 *
 * @example
 * const color = usePreviewSurfaceColor(avatarUrl, state.previewSurfaceColor, persist);
 */
export function usePreviewSurfaceColor(
  imageUrl: string | null,
  storedFallback: string | undefined,
  persistFallback: (_color: string) => void,
): string | undefined {
  const [color, setColor] = useState<string | undefined>(() =>
    imageUrl || isPreviewSurfaceColor(storedFallback ?? "")
      ? readableSurfaceColor(storedFallback)
      : undefined,
  );

  useLayoutEffect(() => {
    if (imageUrl) return;
    const waitsForPhoto =
      !isPreviewSurfaceColor(storedFallback ?? "") && draftHasPhoto();
    // Teal is what a Rule saved without a color is drawn on.
    const next = waitsForPhoto
      ? (readableSurfaceColor(storedFallback) ?? PREVIEW_SURFACE_TINTS[0])
      : resolvePreviewSurfaceFallback(storedFallback);
    if (!waitsForPhoto) persistFallback(next);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- apply before paint so reload does not flash the teal token
    setColor((prev) => (prev === next ? prev : next));
  }, [imageUrl, persistFallback, storedFallback]);

  useEffect(() => {
    if (!imageUrl) return;

    let cancelled = false;
    void dominantColorFromImageUrl(imageUrl).then((extracted) => {
      if (cancelled) return;
      // A photo that will not load keeps the color it gave before.
      const next =
        extracted ??
        readableSurfaceColor(storedFallback) ??
        resolvePreviewSurfaceFallback(storedFallback);
      persistFallback(next);
      setColor(next);
    });

    return () => {
      cancelled = true;
    };
  }, [imageUrl, persistFallback, storedFallback]);

  return color;
}
