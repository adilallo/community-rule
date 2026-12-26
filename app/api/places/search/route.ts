import { NextRequest, NextResponse } from "next/server";
import { logger } from "../../../../lib/logger";
import { PLACE_SEARCHES_IP_PER_HOUR } from "../../../../lib/server/accountCaps";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { searchPlaces } from "../../../../lib/server/placeSearch";
import {
  dbUnavailable,
  errorJson,
  rateLimited,
} from "../../../../lib/server/responses";
import { placeSearchSchema } from "../../../../lib/server/validation/placeSearchSchema";
import { readLimitedJson } from "../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../lib/server/validation/zodHttp";

const SCOPE = "places.search";
const HOUR_MS = 60 * 60 * 1000;
const MAX_BODY_BYTES = 2 * 1024;

/**
 * Not `rateLimitHits`: that keeps the time of every request, which here would
 * be a record of when someone typed.
 */
let hour: { endsAt: number; searches: Map<string, number> } | null = null;

/** How long to wait, or 0 when this network may search. */
function waitFor(network: string): number {
  const now = Date.now();
  if (!hour) {
    hour = { endsAt: now + HOUR_MS, searches: new Map() };
    setTimeout(() => {
      hour = null;
    }, HOUR_MS).unref();
  }
  const searches = hour.searches.get(network) ?? 0;
  if (searches >= PLACE_SEARCHES_IP_PER_HOUR) {
    return Math.max(1, hour.endsAt - now);
  }
  hour.searches.set(network, searches + 1);
  return 0;
}

function searchFailed(message: string) {
  logger.error({ scope: SCOPE, message });
  return errorJson("db_unavailable", "Places cannot be searched now.", 503);
}

/**
 * Places for the words someone typed. Never log the request or an error from
 * the search: both can hold the words.
 */
export const POST = apiRoute(SCOPE, async (request: NextRequest) => {
  if (!isDatabaseConfigured()) return dbUnavailable();

  const body = await readLimitedJson(request, MAX_BODY_BYTES);
  if (body.ok === false) return body.response;
  const parsed = placeSearchSchema.safeParse(body.value);
  if (!parsed.success) return jsonFromZodError(parsed.error);

  const wait = waitFor(
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown",
  );
  if (wait > 0) return rateLimited(wait);

  let places;
  try {
    places = await searchPlaces(parsed.data.text);
  } catch {
    return searchFailed("The place search failed.");
  }
  if (!places) return searchFailed("No place list has been loaded.");
  return NextResponse.json({ places });
});
