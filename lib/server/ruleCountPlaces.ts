/** Two-letter code, then the other ways people write the state. */
const US_STATES: Record<string, string[]> = {
  AL: ["Alabama", "Ala"],
  AK: ["Alaska"],
  AZ: ["Arizona", "Ariz"],
  AR: ["Arkansas", "Ark"],
  CA: ["California", "Calif", "Cal"],
  CO: ["Colorado", "Colo"],
  CT: ["Connecticut", "Conn"],
  DE: ["Delaware", "Del"],
  DC: ["District of Columbia"],
  FL: ["Florida", "Fla"],
  GA: ["Georgia"],
  HI: ["Hawaii"],
  ID: ["Idaho"],
  IL: ["Illinois", "Ill"],
  IN: ["Indiana", "Ind"],
  IA: ["Iowa"],
  KS: ["Kansas", "Kans", "Kan"],
  KY: ["Kentucky"],
  LA: ["Louisiana"],
  ME: ["Maine"],
  MD: ["Maryland"],
  MA: ["Massachusetts", "Mass"],
  MI: ["Michigan", "Mich"],
  MN: ["Minnesota", "Minn"],
  MS: ["Mississippi", "Miss"],
  MO: ["Missouri"],
  MT: ["Montana", "Mont"],
  NE: ["Nebraska", "Nebr", "Neb"],
  NV: ["Nevada", "Nev"],
  NH: ["New Hampshire"],
  NJ: ["New Jersey"],
  NM: ["New Mexico", "N Mex"],
  NY: ["New York"],
  NC: ["North Carolina"],
  ND: ["North Dakota", "N Dak"],
  OH: ["Ohio"],
  OK: ["Oklahoma", "Okla"],
  OR: ["Oregon", "Oreg", "Ore"],
  PA: ["Pennsylvania", "Penna", "Penn"],
  RI: ["Rhode Island"],
  SC: ["South Carolina"],
  SD: ["South Dakota", "S Dak"],
  TN: ["Tennessee", "Tenn"],
  TX: ["Texas", "Tex"],
  UT: ["Utah"],
  VT: ["Vermont"],
  VA: ["Virginia"],
  WA: ["Washington", "Wash"],
  WV: ["West Virginia", "W Va"],
  WI: ["Wisconsin", "Wisc", "Wis"],
  WY: ["Wyoming", "Wyo"],
};

function regionKey(raw: string): string {
  return raw.replace(/[.\s]/g, "").toLowerCase();
}

const STATE_BY_REGION = new Map(
  Object.entries(US_STATES).flatMap(([code, names]) =>
    [code, ...names].map((name): [string, string] => [regionKey(name), code]),
  ),
);

type ParsedPlace = { city: string; region: string | null; isState: boolean };

function parsePlace(label: string): ParsedPlace {
  const comma = label.lastIndexOf(",");
  const city = label.slice(0, comma).trim().toLowerCase();
  const typedRegion = regionKey(label.slice(comma + 1));
  if (comma < 0 || !city || !typedRegion) {
    return { city: label.toLowerCase(), region: null, isState: false };
  }
  const state = STATE_BY_REGION.get(typedRegion);
  return { city, region: state ?? typedRegion, isState: state !== undefined };
}

function placeLabel(raw: string | null): string | null {
  return raw?.trim().replace(/\s+/g, " ") || null;
}

/**
 * One name per place, so that "Boulder" and "Boulder, Colo." land in one cell.
 *
 * A plain city joins a state only when `accountPlaces` holds that state and no
 * other region for it. Any second region ("Portland, ME", "Vancouver, BC")
 * leaves the plain city on its own, because nothing says which one was meant.
 *
 * `guestPlaces` have no say in that: anyone can finish a guest Rule, and one
 * "Boulder, MT" would hide every plain "Boulder".
 */
export function placeNamer(
  accountPlaces: Array<string | null>,
  guestPlaces: Array<string | null>,
) {
  const regionsByCity = new Map<string, Map<string, boolean>>();
  for (const raw of accountPlaces) {
    const label = placeLabel(raw);
    if (!label) continue;
    const { city, region, isState } = parsePlace(label);
    if (region === null) continue;
    const regions = regionsByCity.get(city) ?? new Map<string, boolean>();
    regions.set(region, isState);
    regionsByCity.set(city, regions);
  }

  const keyOf = (label: string): string => {
    const { city, region } = parsePlace(label);
    if (region !== null) return `${city},${region}`;
    // "Washington" or "New York" may mean the state, not the city.
    if (STATE_BY_REGION.has(regionKey(city))) return city;
    const [only, ...others] = regionsByCity.get(city) ?? [];
    return only?.[1] && others.length === 0 ? `${city},${only[0]}` : city;
  };

  const names = new Map<string, string>();
  // Accounts first, so a place is shown the way one of them wrote it.
  for (const raw of [...accountPlaces, ...guestPlaces]) {
    const label = placeLabel(raw);
    if (!label) continue;
    const key = keyOf(label);
    const existing = names.get(key);
    // Prefer a spelling that says which state it is.
    if (!existing || (!existing.includes(",") && label.includes(","))) {
      names.set(key, label);
    }
  }

  return (raw: string | null): string | null => {
    const label = placeLabel(raw);
    return label ? (names.get(keyOf(label)) ?? label) : null;
  };
}
