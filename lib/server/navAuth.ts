import { unstable_noStore as noStore } from "next/cache";
import { isDatabaseConfigured } from "./env";
import { getSessionUser } from "./session";

/** The whole page waits for this answer, so a stuck database must not hold it. */
export const NAV_AUTH_LIMIT_MS = 1_000;

/**
 * Whether the current request has a valid session, for marketing shell SSR.
 * Aligns with GET /api/auth/session: no DB → treat as signed out; errors → signed out,
 * and so does an answer that takes longer than `NAV_AUTH_LIMIT_MS`.
 *
 * `noStore()` avoids any static/prerender reuse where HTML was built without the request cookie
 * but the client still receives `initialSignedIn: true` (hydration mismatch on Log in vs Profile).
 */
export async function getNavAuthSignedIn(): Promise<boolean> {
  noStore();
  if (!isDatabaseConfigured()) return false;
  let limit: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<null>((resolve) => {
    limit = setTimeout(() => resolve(null), NAV_AUTH_LIMIT_MS);
  });
  try {
    const user = await Promise.race([getSessionUser(), tooLong]);
    return user != null;
  } catch {
    return false;
  } finally {
    clearTimeout(limit);
  }
}
