import { NextRequest, NextResponse } from "next/server";
import { logger } from "../../../../lib/logger";
import {
  STARTED_RULES_IP_PER_HOUR,
  STARTED_RULES_SITE_PER_HOUR,
} from "../../../../lib/server/accountCaps";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { rateLimitHits } from "../../../../lib/server/rateLimit";
import { dbUnavailable, rateLimited } from "../../../../lib/server/responses";
import { countStartedRule } from "../../../../lib/server/weeklyCounts";

const SCOPE = "createFlow.started";
const HOUR_MS = 60 * 60 * 1000;

/** Someone gave a new Rule its first answer. Nothing in the request is read. */
export const POST = apiRoute(SCOPE, async (request: NextRequest) => {
  if (!isDatabaseConfigured()) return dbUnavailable();

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";
  // First, so that one busy network cannot use up the limit for everyone.
  const network = rateLimitHits(
    `started-rules:${ip}`,
    STARTED_RULES_IP_PER_HOUR,
    HOUR_MS,
  );
  if (network.ok === false) return rateLimited(network.retryAfterMs);

  const site = rateLimitHits(
    "started-rules-site",
    STARTED_RULES_SITE_PER_HOUR,
    HOUR_MS,
  );
  if (site.ok === false) {
    if (rateLimitHits("started-rules-site-warning", 1, HOUR_MS).ok) {
      logger.warn({
        scope: SCOPE,
        message: "Hourly limit reached. This week's started total is too low.",
        limit: STARTED_RULES_SITE_PER_HOUR,
      });
    }
    return rateLimited(site.retryAfterMs);
  }

  await countStartedRule();
  return new NextResponse(null, { status: 204 });
});
