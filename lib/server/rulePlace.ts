import { Prisma } from "@prisma/client";
import type { CommunityPlace } from "../create/communityPlace";
import { publishedRuleAnalyticsFromDocument } from "../create/publishedRuleAnalytics";
import { logger } from "../logger";
import { prisma } from "./db";
import { communityPlaceSchema } from "./validation/createFlowSchemas";

/** The place saved with a Rule, while it still names the Rule's text. */
export function savedRulePlace(rule: {
  communityLocation: string | null;
  communityPlace: unknown;
}): CommunityPlace | null {
  const place = communityPlaceSchema.safeParse(rule.communityPlace);
  return place.success && place.data.label === rule.communityLocation
    ? place.data
    : null;
}

/**
 * The picked place as the list has it, or null. The names are the server's
 * own: a page can send any names with a number.
 */
export async function listedPlace(
  picked: CommunityPlace | undefined,
): Promise<CommunityPlace | null> {
  if (!picked) return null;
  try {
    return await prisma.place.findFirst({
      where: { id: picked.id, label: picked.label },
      select: {
        id: true,
        label: true,
        name: true,
        county: true,
        state: true,
        country: true,
      },
    });
  } catch {
    // The error can quote the text. The Rule is saved with the words alone.
    logger.error({
      scope: "rulePlace",
      message: "A picked place could not be looked up.",
    });
    return null;
  }
}

/**
 * The place column for a Rule about to be saved. `stored` is what an earlier
 * save left: the edit flow does not load the place, so it sends none.
 */
export function savedPlaceColumn(
  document: unknown,
  listed: CommunityPlace | null,
  stored: unknown = null,
): { communityPlace: CommunityPlace | typeof Prisma.DbNull } {
  const { communityLocation } = publishedRuleAnalyticsFromDocument(document);
  const place =
    listed && listed.label === communityLocation
      ? listed
      : savedRulePlace({ communityLocation, communityPlace: stored });
  return { communityPlace: place ?? Prisma.DbNull };
}

/** The place column for a new Rule. */
export async function rulePlaceColumn(
  document: unknown,
  picked: CommunityPlace | undefined,
): Promise<ReturnType<typeof savedPlaceColumn>> {
  return savedPlaceColumn(document, await listedPlace(picked));
}
