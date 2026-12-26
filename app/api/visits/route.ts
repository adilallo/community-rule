import { NextRequest, NextResponse } from "next/server";
import { logger } from "../../../lib/logger";
import {
  OUTSIDE_SITES_IP_PER_HOUR,
  VISITS_IP_PER_HOUR,
  VISITS_SITE_PER_HOUR,
} from "../../../lib/server/accountCaps";
import { apiRoute } from "../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../lib/server/env";
import { getPublicOrigin } from "../../../lib/server/publicOrigin";
import { readLimitedJson } from "../../../lib/server/validation/requestBody";
import { visitSchema } from "../../../lib/server/validation/visitSchema";
import { jsonFromZodError } from "../../../lib/server/validation/zodHttp";
import {
  countedPage,
  countedSite,
  countVisit,
  OTHER_SITES,
} from "../../../lib/server/visitCounts";

const SCOPE = "visits.post";
const HOUR_MS = 60 * 60 * 1000;
const MAX_BODY_BYTES = 32 * 1024;

type Hour = {
  visits: number;
  networks: Map<string, { visits: number; sites: number }>;
};
/**
 * Not `rateLimitHits`: that keeps the time of every request beside its network
 * address for up to a day, and a visit must leave no such trace.
 */
let hour: Hour | null = null;

function thisHour(): Hour {
  if (hour) return hour;
  hour = { visits: 0, networks: new Map() };
  setTimeout(() => {
    hour = null;
  }, HOUR_MS).unref();
  return hour;
}

/** This network's numbers for the hour, or null when a limit is reached. */
function takeVisit(network: string) {
  const now = thisHour();
  if (now.visits >= VISITS_SITE_PER_HOUR) return null;
  const own = now.networks.get(network) ?? { visits: 0, sites: 0 };
  if (own.visits >= VISITS_IP_PER_HOUR) return null;
  own.visits += 1;
  now.networks.set(network, own);
  now.visits += 1;
  if (now.visits === VISITS_SITE_PER_HOUR) {
    logger.warn({
      scope: SCOPE,
      message: "Hourly limit reached. Visits are not counted until it ends.",
      limit: VISITS_SITE_PER_HOUR,
    });
  }
  return own;
}

/**
 * A page was opened. The answer is the same whether or not it was counted, so
 * that no visitor sees an error for it. Never log anything from the request.
 */
export const POST = apiRoute(SCOPE, async (request: NextRequest) => {
  const done = new NextResponse(null, { status: 204 });
  if (request.headers.get("dnt") === "1") return done;

  const body = await readLimitedJson(request, MAX_BODY_BYTES);
  if (body.ok === false) return body.response;
  const parsed = visitSchema.safeParse(body.value);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const page = countedPage(parsed.data.path);
  if (!page || !isDatabaseConfigured()) return done;

  const network = takeVisit(
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown",
  );
  if (!network) return done;

  let site = countedSite(
    parsed.data.from,
    new URL(getPublicOrigin(request)).hostname,
  );
  if (site) {
    network.sites += 1;
    if (network.sites > OUTSIDE_SITES_IP_PER_HOUR) site = OTHER_SITES;
  }

  await countVisit(page, site);
  return done;
});
