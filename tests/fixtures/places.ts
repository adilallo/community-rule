import type { CommunityPlace } from "../../app/(app)/create/utils/placeAnswer";

const inUnitedStates = (
  id: number,
  name: string,
  county: string,
  state: string,
): CommunityPlace => ({
  id,
  label: `${name}, ${state}`,
  name,
  county,
  state,
  country: "United States",
});

export const BOULDER_COLORADO = inUnitedStates(
  5574991,
  "Boulder",
  "Boulder County",
  "Colorado",
);
export const BOULDER_COUNTY = inUnitedStates(
  5574999,
  "Boulder County",
  "Boulder County",
  "Colorado",
);
export const BOULDER_CITY = inUnitedStates(
  5500539,
  "Boulder City",
  "Clark County",
  "Nevada",
);
export const BOULDER_MONTANA = inUnitedStates(
  5640350,
  "Boulder",
  "Jefferson County",
  "Montana",
);
export const LEEDS: CommunityPlace = {
  id: 2644688,
  label: "Leeds, United Kingdom",
  name: "Leeds",
  county: null,
  state: null,
  country: "United Kingdom",
};

const PLACES = [
  BOULDER_COLORADO,
  BOULDER_COUNTY,
  BOULDER_CITY,
  BOULDER_MONTANA,
  LEEDS,
];

/** A made-up answer to the place search. */
export async function searchMadeUpPlaces(text: string) {
  const asked = text.trim().toLowerCase();
  return PLACES.filter(({ label }) =>
    label.toLowerCase().startsWith(asked),
  ).slice(0, 4);
}
