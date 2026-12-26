/** Letters that Unicode does not take apart into a plain letter and an accent. */
const PLAIN: Record<string, string> = {
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  æ: "ae",
  œ: "oe",
  ß: "ss",
  ı: "i",
  ħ: "h",
  ŧ: "t",
  ŋ: "n",
  ə: "e",
};
const SHORT_WORDS: Record<string, string> = {
  st: "saint",
  ft: "fort",
  mt: "mount",
};

/**
 * A name as it is searched: no capitals, accents or punctuation. The list is
 * stored in this form, so load it again after a change here.
 */
export function plainPlaceName(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[øłđðþæœßıħŧŋə]/g, (letter) => PLAIN[letter])
    .replace(/['’‘ʻʼ`´.]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/(?<=^| )(st|ft|mt)(?= )/g, (word) => SHORT_WORDS[word]);
}

const COUNTRY_SHORT: Record<string, string[]> = {
  "United States": ["us", "usa"],
  "United Kingdom": ["uk", "gb"],
};

const US_STATE_SHORT: Record<string, string> = {
  Alabama: "al",
  Alaska: "ak",
  Arizona: "az",
  Arkansas: "ar",
  California: "ca",
  Colorado: "co",
  Connecticut: "ct",
  Delaware: "de",
  "District of Columbia": "dc",
  Florida: "fl",
  Georgia: "ga",
  Hawaii: "hi",
  Idaho: "id",
  Illinois: "il",
  Indiana: "in",
  Iowa: "ia",
  Kansas: "ks",
  Kentucky: "ky",
  Louisiana: "la",
  Maine: "me",
  Maryland: "md",
  Massachusetts: "ma",
  Michigan: "mi",
  Minnesota: "mn",
  Mississippi: "ms",
  Missouri: "mo",
  Montana: "mt",
  Nebraska: "ne",
  Nevada: "nv",
  "New Hampshire": "nh",
  "New Jersey": "nj",
  "New Mexico": "nm",
  "New York": "ny",
  "North Carolina": "nc",
  "North Dakota": "nd",
  Ohio: "oh",
  Oklahoma: "ok",
  Oregon: "or",
  Pennsylvania: "pa",
  "Rhode Island": "ri",
  "South Carolina": "sc",
  "South Dakota": "sd",
  Tennessee: "tn",
  Texas: "tx",
  Utah: "ut",
  Vermont: "vt",
  Virginia: "va",
  Washington: "wa",
  "West Virginia": "wv",
  Wisconsin: "wi",
  Wyoming: "wy",
};

/**
 * How well the words after a name fit where the place is: "co", "colorado" and
 * "boulder county colorado usa" all fit Boulder whole, "colo" fits in part.
 */
export function regionFit(
  region: string,
  place: {
    name?: string;
    county: string | null;
    state: string | null;
    country: string;
  },
): "whole" | "part" | null {
  const countries = [
    plainPlaceName(place.country),
    ...(COUNTRY_SHORT[place.country] ?? []),
  ];
  const inUnitedStates = place.country === "United States";
  // "New York, NY" is the city, not the state the list calls New York.
  const isState =
    inUnitedStates && place.county === null && place.name === place.state;
  const states = place.state && !isState ? [plainPlaceName(place.state)] : [];
  if (inUnitedStates && place.state && !isState) {
    const short = US_STATE_SHORT[place.state];
    if (short) states.push(short);
  }
  const statesOn = states.flatMap((state) => [
    state,
    ...countries.map((country) => `${state} ${country}`),
  ]);
  const county = place.county ? plainPlaceName(place.county) : null;
  const all = [...countries, ...statesOn];
  if (county) all.push(county, ...all.map((rest) => `${county} ${rest}`));
  if (all.includes(region)) return "whole";
  return all.some((words) => words.startsWith(region)) ? "part" : null;
}
