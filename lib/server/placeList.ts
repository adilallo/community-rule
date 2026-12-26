import { plainPlaceName } from "./placeNames";

/** One row of the place list. Names, codes and ids are from GeoNames. */
export type PlaceRow = {
  id: number;
  label: string;
  name: string;
  county: string | null;
  state: string | null;
  country: string;
  population: number;
  search: string;
};

export const PLACE_LIST_FILES = {
  places: "cities500.txt",
  counties: "admin2Codes.txt",
  states: "admin1CodesASCII.txt",
  countries: "countryInfo.txt",
} as const;

export type PlaceListFiles = Record<
  keyof typeof PLACE_LIST_FILES,
  AsyncIterable<Uint8Array>
>;

/** Set to 500 to leave out smaller places and those with no number recorded. */
const SMALLEST_PLACE = 0;

/** Abandoned, historical, destroyed or a former capital: nobody lives there. */
const FORMER_PLACES = new Set(["PPLQ", "PPLH", "PPLW", "PPLCH"]);
/** Its people are already counted in the town it belongs to. */
const PART_OF_A_TOWN = "PPLX";

type Kind = "country" | "state" | "county" | "place";
type Unlabelled = Omit<PlaceRow, "label" | "search"> & {
  kind: Kind;
  inUnitedStates: boolean;
};

/**
 * A piece of a line keeps the whole line in memory, and 290,000 of them would.
 * Single spaces only: a Rule's place is saved that way, and must equal its label.
 */
function ownCopy(text: string): string {
  return Buffer.from(text.replace(/\s+/g, " ").trim()).toString();
}

async function* linesOf(file: AsyncIterable<Uint8Array>) {
  let rest: Uint8Array = new Uint8Array();
  for await (const chunk of file) {
    const bytes = Buffer.concat([rest, chunk]);
    let from = 0;
    for (let end; (end = bytes.indexOf(10, from)) >= 0; from = end + 1) {
      yield bytes.toString("utf8", from, end);
    }
    rest = Buffer.from(bytes.subarray(from));
  }
  if (rest.length > 0) yield Buffer.from(rest).toString("utf8");
}

async function* columnsOf(
  files: PlaceListFiles,
  file: keyof PlaceListFiles,
  columns: number,
) {
  let rows = 0;
  for await (const line of linesOf(files[file])) {
    if (line.trim() === "" || line.startsWith("#")) continue;
    const cells = line.replace(/\r$/, "").split("\t");
    if (cells.length < columns) {
      throw new Error(
        `${PLACE_LIST_FILES[file]} is not in the expected form (row ${rows + 1}).`,
      );
    }
    rows += 1;
    yield cells;
  }
  if (rows === 0) throw new Error(`${PLACE_LIST_FILES[file]} is empty.`);
}

function idOf(cell: string): number {
  const id = Number(cell);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("A place has no usable number. Nothing was loaded.");
  }
  return id;
}

/** Reads the four GeoNames files into rows that each have a label of their own. */
export async function readPlaceList(
  files: PlaceListFiles,
): Promise<PlaceRow[]> {
  const countries = new Map<string, Unlabelled>();
  for await (const cells of columnsOf(files, "countries", 17)) {
    // A few former countries carry no number.
    if (!cells[16]) continue;
    const name = ownCopy(cells[4]);
    countries.set(ownCopy(cells[0]), {
      id: idOf(cells[16]),
      kind: "country",
      inUnitedStates: false,
      name,
      county: null,
      state: null,
      country: name,
      population: Number(cells[7]) || 0,
    });
  }

  const states = new Map<string, Unlabelled>();
  for await (const cells of columnsOf(files, "states", 4)) {
    const countryCode = cells[0].split(".")[0];
    const country = countries.get(countryCode);
    if (!country) continue;
    const name = ownCopy(cells[1]);
    states.set(ownCopy(cells[0]), {
      id: idOf(cells[3]),
      kind: "state",
      inUnitedStates: countryCode === "US",
      name,
      county: null,
      state: name,
      country: country.name,
      population: 0,
    });
  }

  const counties = new Map<string, Unlabelled>();
  for await (const cells of columnsOf(files, "counties", 4)) {
    const [countryCode, stateCode] = cells[0].split(".");
    const country = countries.get(countryCode);
    if (!country) continue;
    const name = ownCopy(cells[1]);
    counties.set(ownCopy(cells[0]), {
      id: idOf(cells[3]),
      kind: "county",
      inUnitedStates: countryCode === "US",
      name,
      county: name,
      state: states.get(`${countryCode}.${stateCode}`)?.name ?? null,
      country: country.name,
      population: 0,
    });
  }

  const rows: Unlabelled[] = [];
  for await (const cells of columnsOf(files, "places", 19)) {
    const country = countries.get(cells[8]);
    if (!country || FORMER_PLACES.has(cells[7])) continue;
    const state = states.get(`${cells[8]}.${cells[10]}`);
    const county = counties.get(`${cells[8]}.${cells[10]}.${cells[11]}`);
    const population = Number(cells[14]) || 0;
    if (cells[7] !== PART_OF_A_TOWN) {
      if (state) state.population += population;
      if (county) county.population += population;
    }
    if (population < SMALLEST_PLACE) continue;
    rows.push({
      id: idOf(cells[0]),
      kind: "place",
      inUnitedStates: cells[8] === "US",
      name: ownCopy(cells[1]),
      county: county?.name ?? null,
      state: state?.name ?? null,
      country: country.name,
      population,
    });
  }

  const byId = new Map<number, Unlabelled>();
  for (const row of [
    ...rows,
    ...countries.values(),
    ...states.values(),
    ...counties.values(),
  ]) {
    if (!byId.has(row.id)) byId.set(row.id, row);
  }
  return withLabels([...byId.values()]);
}

function joined(...parts: Array<string | null>): string {
  return parts
    .filter((part) => part)
    .filter((part, index, all) => part !== all[index - 1])
    .join(", ");
}

/** The wordings a row can have, shortest first. */
function wordings(row: Unlabelled): string[] {
  const { name, county, state, country } = row;
  switch (row.kind) {
    case "country":
      return [name];
    case "state":
      return [joined(name, country), joined(`${name} (state)`, country)];
    case "county":
      return [name, `${name} (county)`].flatMap((words) => [
        joined(words, row.inUnitedStates ? (state ?? country) : country),
        joined(words, state, country),
      ]);
    case "place":
      return row.inUnitedStates
        ? [joined(name, state ?? country), joined(name, county, state)]
        : [
            joined(name, country),
            joined(name, state, country),
            joined(name, county, state, country),
          ];
  }
}

/**
 * Gives each row the shortest wording that no other row has. Of the rows that
 * nothing tells apart, only the largest stays, so that two matches never read
 * the same.
 */
function withLabels(rows: Unlabelled[]): PlaceRow[] {
  const taken = new Set<string>();
  const labelled: PlaceRow[] = [];
  const give = (row: Unlabelled, label: string) => {
    taken.add(label);
    const search = plainPlaceName(row.name);
    if (search === "") return;
    labelled.push({
      id: row.id,
      label,
      name: row.name,
      county: row.county,
      state: row.state,
      country: row.country,
      population: row.population,
      search,
    });
  };

  // Towns first, so a state or county with a town's wording says what it is.
  for (const kind of ["country", "place", "state", "county"] as const) {
    let open = rows.filter((row) => row.kind === kind);
    for (let step = 0; open.length > 0; step += 1) {
      const found = open.map((row) => wordings(row)[step]);
      if (found.every((label) => label === undefined)) break;
      const times = new Map<string, number>();
      for (const label of found) {
        if (label) times.set(label, (times.get(label) ?? 0) + 1);
      }
      const free = new Set(
        [...times.keys()].filter(
          (label) => times.get(label) === 1 && !taken.has(label),
        ),
      );
      open = open.filter((row, index) => {
        const label = found[index];
        if (!label || !free.has(label)) return true;
        give(row, label);
        return false;
      });
    }
    for (const row of open.sort((a, b) => b.population - a.population)) {
      const label = wordings(row).at(-1) as string;
      if (!taken.has(label)) give(row, label);
    }
  }
  return labelled;
}
