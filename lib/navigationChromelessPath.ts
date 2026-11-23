/**
 * Routes that render product chrome only (`CreateFlowTopNav`), not marketing `Top`.
 * Keep in sync with `ConditionalNavigationClient`.
 */
export function isChromelessNavigationPath(
  pathname: string | null | undefined,
): boolean {
  if (!pathname) {
    return false;
  }
  if (
    pathname.startsWith("/create") ||
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/invite") ||
    pathname.startsWith("/email-change")
  ) {
    return true;
  }
  return /^\/use-cases\/[^/]+\/rule\/?$/.test(pathname);
}
