import type { CreateFlowState } from "../../app/(app)/create/types";

/** One place from the list, as the search gives it. */
export type CommunityPlace = {
  id: number;
  /** The words to show. Two places can share a name, so never build it. */
  label: string;
  name: string;
  county: string | null;
  state: string | null;
  country: string;
};

/**
 * The place a draft names, or `null` when it is the person's own words. A tab
 * with an older version of the site can change the text and leave the place
 * behind, so read it only through here.
 */
export function placeOf(
  state: Pick<CreateFlowState, "communityLocation" | "communityPlace">,
): CommunityPlace | null {
  const { communityLocation, communityPlace } = state;
  return communityPlace && communityPlace.label === communityLocation
    ? communityPlace
    : null;
}
