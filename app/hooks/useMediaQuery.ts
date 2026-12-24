import { useState, useEffect } from "react";

/**
 * The breakpoints in `app/tailwind.css`.
 */
export const BREAKPOINTS = {
  sm: 430,
  sm2: 440,
  smd: 530,
  md: 640,
  lg: 1024,
  lg2: 1280,
  xl: 1440,
} as const;

/**
 * Hook for responsive breakpoint detection
 * Uses window.matchMedia for efficient media query detection
 *
 * @param query - Media query string (e.g., "(min-width: 1024px)") or breakpoint key
 *
 * @returns Boolean indicating if the media query matches
 *
 * @example
 * ```tsx
 * // Using breakpoint key
 * const isMobile = useMediaQuery("lg", "max");
 * // Returns true if screen width < 1024px
 *
 * // Using custom query
 * const isDesktop = useMediaQuery("(min-width: 1024px)");
 * ```
 */
export function useMediaQuery(
  query: string | keyof typeof BREAKPOINTS,
  direction: "min" | "max" = "min",
): boolean {
  // Convert breakpoint key to media query string
  let mediaQuery: string;
  if (query in BREAKPOINTS) {
    const breakpoint = BREAKPOINTS[query as keyof typeof BREAKPOINTS];
    mediaQuery =
      direction === "max"
        ? `(width < ${breakpoint}px)`
        : `(min-width: ${breakpoint}px)`;
  } else {
    mediaQuery = query;
  }

  // Always start with false so server and first client render match (avoids hydration mismatch).
  // Real value is set in useEffect after mount.
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const media = window.matchMedia(mediaQuery);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync with external system (matchMedia)
    setMatches(media.matches);

    const listener = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    // Modern browsers support addEventListener
    if (media.addEventListener) {
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    } else {
      // Fallback for older browsers
      media.addListener(listener);
      return () => media.removeListener(listener);
    }
  }, [mediaQuery]);

  return matches;
}

/**
 * Convenience hook for mobile detection (below lg breakpoint)
 */
export function useIsMobile(): boolean {
  return useMediaQuery("lg", "max");
}

/**
 * Convenience hook for desktop detection (lg breakpoint and above)
 */
export function useIsDesktop(): boolean {
  return useMediaQuery("lg", "min");
}
