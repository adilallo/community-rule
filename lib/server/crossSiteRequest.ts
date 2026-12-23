import type { NextRequest, NextResponse } from "next/server";
import { cloudronAppOrigin } from "../cloudronAppOrigin";
import { getPublicOrigin } from "./publicOrigin";
import { forbidden } from "./responses";

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function isOwnOrigin(request: NextRequest, origin: string): boolean {
  if (origin === getPublicOrigin(request)) return true;
  if (cloudronAppOrigin()) return false;
  // Standalone reports its bind address, which may be 127.0.0.1 while the
  // browser is on localhost.
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/**
 * The session cookie is SameSite=Lax, which still travels on a POST from
 * another communityrule.info host. `same-site` is therefore refused along with
 * `cross-site`.
 *
 * A browser always sends one of these two headers on a cross-origin write, so
 * a request with neither came from a script or a server and carries nobody
 * else's cookies.
 */
function isCrossSiteWrite(request: NextRequest): boolean {
  if (READ_METHODS.has(request.method)) return false;

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite !== "same-origin" && fetchSite !== "none";

  const origin = request.headers.get("origin");
  return origin !== null && !isOwnOrigin(request, origin);
}

/** 403 for a state-changing request another site started, otherwise null. */
export function refuseCrossSiteWrite(
  request: NextRequest,
): NextResponse | null {
  return isCrossSiteWrite(request)
    ? forbidden("Requests from other sites are not allowed.")
    : null;
}
