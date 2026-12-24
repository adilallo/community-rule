const HIDDEN_GROUPS: ReadonlySet<string> = new Set([
  "create",
  "email-change",
  "invite",
  "login",
  "profile",
  "r",
  "rules",
]);

function reportedPath(pathname: string, publicPaths: ReadonlySet<string>) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (publicPaths.has(path)) return path;
  const group = path.split("/")[1];
  return HIDDEN_GROUPS.has(group) ? `/${group}/` : "/other/";
}

/**
 * Umami's `data-before-send` hook. Returning null sends nothing.
 *
 * The payload is rebuilt from named fields so that anything a later Umami
 * version adds stays out until someone allows it here.
 */
export function filterUmamiPayload(
  type: string,
  payload: Record<string, unknown>,
  publicPaths: ReadonlySet<string>,
): Record<string, unknown> | null {
  if (type !== "event" || payload.name) return null;
  try {
    const url = new URL(String(payload.url));
    const path = reportedPath(url.pathname, publicPaths);

    let referrer = "";
    if (payload.referrer) {
      const previous = new URL(String(payload.referrer), url);
      if (previous.origin === url.origin) {
        referrer = url.origin + reportedPath(previous.pathname, publicPaths);
      } else if (previous.protocol.startsWith("http")) {
        referrer = `${previous.origin}/`;
      }
    }

    return {
      website: payload.website,
      hostname: payload.hostname,
      screen: payload.screen,
      language: payload.language,
      url: url.origin + path,
      referrer,
      // Umami reads the tab title 300 ms after an in-app move. On a slow page
      // that is still the last page's title, which can be a group's name.
      title: path,
    };
  } catch {
    return null;
  }
}
