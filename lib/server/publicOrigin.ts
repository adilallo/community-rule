import type { NextRequest } from "next/server";
import { cloudronAppOrigin } from "../cloudronAppOrigin";

/**
 * Resolve the public origin of the request, preferring the configured site
 * address so a forged header cannot steer an emailed link.
 *
 * Next.js standalone behind Cloudron's reverse proxy sees `Host: 0.0.0.0:3000`
 * (the bind address from `ENV HOSTNAME` in the Dockerfile), so
 * `request.nextUrl.origin` returns an internal address unsuitable for
 * outbound URLs (magic-link emails, stakeholder invites, etc.).
 *
 * Without `CLOUDRON_APP_ORIGIN`, trusts `X-Forwarded-Host` +
 * `X-Forwarded-Proto` when present. Falls back to `request.nextUrl.origin`
 * for local dev where no proxy is in front.
 */
export function getPublicOrigin(request: NextRequest): string {
  const configured = cloudronAppOrigin();
  if (configured) return configured;

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");

  if (forwardedHost) {
    const proto = forwardedProto?.split(",")[0]?.trim() || "https";
    const host = forwardedHost.split(",")[0]?.trim();
    if (host) return `${proto}://${host}`;
  }

  return request.nextUrl.origin;
}
