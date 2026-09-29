"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import {
  dominantColorFromImageUrl,
  isPreviewSurfaceColor,
} from "../../../../lib/create/previewSurfaceColor";
import { resolvePreviewSurfaceFallback } from "../utils/resolvePreviewSurfaceFallback";

/**
 * Fill for the review preview card. An uploaded logo contributes its most
 * common color; no image uses a random light color stored on the draft so
 * reload keeps the same fill.
 *
 * @param imageUrl Uploaded logo URL, or `null` when the user skipped the photo.
 * @param storedFallback Draft `previewSurfaceColor`, if already picked.
 * @param persistFallback Writes the fallback onto React state once.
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
    storedFallback && isPreviewSurfaceColor(storedFallback)
      ? storedFallback
      : undefined,
  );

  useLayoutEffect(() => {
    if (imageUrl) return;
    const next = resolvePreviewSurfaceFallback(storedFallback);
    persistFallback(next);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- apply before paint so reload does not flash the teal token
    setColor((prev) => (prev === next ? prev : next));
  }, [imageUrl, persistFallback, storedFallback]);

  useEffect(() => {
    if (!imageUrl) return;

    let cancelled = false;
    void dominantColorFromImageUrl(imageUrl).then((extracted) => {
      if (cancelled) return;
      if (extracted) {
        setColor(extracted);
        return;
      }
      const next = resolvePreviewSurfaceFallback(storedFallback);
      persistFallback(next);
      setColor(next);
    });

    return () => {
      cancelled = true;
    };
  }, [imageUrl, persistFallback, storedFallback]);

  return color;
}
