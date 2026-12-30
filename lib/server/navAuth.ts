import { unstable_noStore as noStore } from "next/cache";
import { cache } from "react";
import { isDatabaseConfigured } from "./env";
import { getSessionUser } from "./session";

/** The whole page waits for this answer, so a stuck database must not hold it. */
export const NAV_AUTH_LIMIT_MS = 1_000;

/**
 * The account of the current request, `null` for nobody, and `undefined` when
 * the session could not be read within `NAV_AUTH_LIMIT_MS`. The header and
 * Create ask for the same page and share one read. No DB → nobody, as in
 * GET /api/auth/session.
 *
 * `noStore()` avoids any static/prerender reuse where HTML was built without the request cookie
 * but the client still receives `initialSignedIn: true` (hydration mismatch on Log in vs Profile).
 */
export const getNavAuthAccountId = cache(
  async (): Promise<string | null | undefined> => {
    noStore();
    if (!isDatabaseConfigured()) return null;
    let limit: ReturnType<typeof setTimeout> | undefined;
    const tooLong = new Promise<undefined>((resolve) => {
      limit = setTimeout(() => resolve(undefined), NAV_AUTH_LIMIT_MS);
    });
    try {
      const user = await Promise.race([getSessionUser(), tooLong]);
      return user === undefined ? undefined : (user?.id ?? null);
    } catch {
      return undefined;
    } finally {
      clearTimeout(limit);
    }
  },
);

/** Whether the header shows Profile. Without an answer it shows Log in. */
export async function getNavAuthSignedIn(): Promise<boolean> {
  return (await getNavAuthAccountId()) != null;
}
