import { createKeptPart } from "../../../../../lib/keptPart";

export interface Person {
  id: number;
  name: string;
  /** Where the person sits on the board, from 0 to 1. */
  x: number;
  y: number;
}

export type Line = readonly [number, number];

export interface Board {
  people: readonly Person[];
  lines: readonly Line[];
  /** The person who is out for two weeks. */
  away: number | null;
}

const PLACES: Line[] = [
  [0.44, 0.09],
  [0.7, 0.24],
  [0.89, 0.44],
  [0.86, 0.7],
  [0.66, 0.9],
  [0.33, 0.9],
  [0.12, 0.72],
  [0.1, 0.42],
  [0.2, 0.19],
];

/** Who talks to whom in the story the zine tells. */
const STORY: Line[] = [
  [1, 2],
  [2, 9],
  [1, 9],
  [2, 3],
  [3, 4],
  [2, 4],
  [2, 5],
  [2, 6],
  [2, 7],
  [2, 8],
  [5, 6],
];

const BLANK: Board = {
  people: PLACES.map(([x, y], index) => ({
    id: index + 1,
    name: `M${index + 1}`,
    x,
    y,
  })),
  lines: [],
  away: null,
};

export const THE_NINE: Board = { ...BLANK, lines: STORY };

const within = (place: number) => Math.min(0.95, Math.max(0.05, place));

const isNumber = (stored: unknown): stored is number =>
  typeof stored === "number" && Number.isFinite(stored);

const isBetween = ([a, b]: Line, one: number, other: number) =>
  (a === one && b === other) || (a === other && b === one);

export function readBoard(stored: unknown): Board | null {
  if (!stored || typeof stored !== "object") return null;
  const { people, lines, away } = stored as Record<string, unknown>;
  if (!Array.isArray(people) || !Array.isArray(lines)) return null;

  const seen = new Set<number>();
  const readable = people.flatMap((person): Person[] => {
    if (!person || typeof person !== "object") return [];
    const { id, name, x, y } = person as Record<string, unknown>;
    if (!isNumber(id) || !isNumber(x) || !isNumber(y)) return [];
    if (typeof name !== "string" || seen.has(id)) return [];
    seen.add(id);
    return [{ id, name, x: within(x), y: within(y) }];
  });
  const readLines = lines.filter(
    (line): line is Line =>
      Array.isArray(line) &&
      line.length === 2 &&
      line[0] !== line[1] &&
      line.every((id) => seen.has(id)),
  );
  return {
    people: readable,
    lines: readLines.filter(
      (line, index) =>
        readLines.findIndex((one) => isBetween(one, line[0], line[1])) ===
        index,
    ),
    away: isNumber(away) && seen.has(away) ? away : null,
  };
}

export const board = createKeptPart<Board>({
  key: "zine-007-map",
  empty: BLANK,
  read: readBoard,
});

export function areJoined({ lines }: Board, one: number, other: number) {
  return lines.some((line) => isBetween(line, one, other));
}

export function joinOrPart(now: Board, one: number, other: number): Board {
  return {
    ...now,
    lines: areJoined(now, one, other)
      ? now.lines.filter((line) => !isBetween(line, one, other))
      : [...now.lines, [one, other]],
  };
}

export function movePerson(
  now: Board,
  id: number,
  place: (_person: Person) => { x: number; y: number },
): Board {
  return {
    ...now,
    people: now.people.map((person) => {
      if (person.id !== id) return person;
      const { x, y } = place(person);
      return { ...person, x: within(x), y: within(y) };
    }),
  };
}

export function addPerson(now: Board, initials: string): Board {
  const count = now.people.length;
  const id = Math.max(0, ...now.people.map((person) => person.id)) + 1;
  // Newcomers land round the middle, each at another angle and distance.
  const angle = count * 2.4;
  const reach = 0.4 + (0.6 * ((count * 7) % 10)) / 10;
  return {
    ...now,
    people: [
      ...now.people,
      {
        id,
        name: initials.trim() || `M${id}`,
        x: within(0.5 + 0.3 * Math.cos(angle) * reach),
        y: within(0.5 + 0.36 * Math.sin(angle) * reach),
      },
    ],
  };
}

export function removePerson(now: Board, id: number): Board {
  return {
    people: now.people.filter((person) => person.id !== id),
    lines: now.lines.filter((line) => !line.includes(id)),
    away: now.away === id ? null : now.away,
  };
}

const lineKey = (one: number, other: number) =>
  one < other ? `${one}-${other}` : `${other}-${one}`;

export interface Routes {
  /** The share of all routes between two others that runs through a person. */
  through: Map<number, number>;
  /** The share of all routes that runs over a line. */
  over: Map<string, number>;
  /** People who had a line, and lost the others while somebody is away. */
  cutOff: number[];
  /** The people most of the group's news runs through. */
  busiest: number[];
}

/**
 * Counts the shortest routes between every two people who are here
 * (Brandes, "A faster algorithm for betweenness centrality", 2001).
 */
export function routesOf({ people, lines, away }: Board): Routes {
  const here = people.map(({ id }) => id).filter((id) => id !== away);
  const beside = new Map<number, number[]>(here.map((id) => [id, []]));
  const through = new Map<number, number>(here.map((id) => [id, 0]));
  const over = new Map<string, number>();
  for (const [a, b] of lines) {
    if (!beside.has(a) || !beside.has(b)) continue;
    beside.get(a)?.push(b);
    beside.get(b)?.push(a);
    over.set(lineKey(a, b), 0);
  }

  const groups: number[][] = [];
  const grouped = new Set<number>();
  for (const start of here) {
    const steps = new Map([[start, 0]]);
    const routes = new Map([[start, 1]]);
    const before = new Map<number, number[]>([[start, []]]);
    const met = [start];
    // The list grows while it is walked, nearest people first.
    for (const person of met) {
      for (const next of beside.get(person) ?? []) {
        if (!steps.has(next)) {
          steps.set(next, (steps.get(person) ?? 0) + 1);
          routes.set(next, 0);
          before.set(next, []);
          met.push(next);
        }
        if (steps.get(next) === (steps.get(person) ?? 0) + 1) {
          routes.set(next, (routes.get(next) ?? 0) + (routes.get(person) ?? 0));
          before.get(next)?.push(person);
        }
      }
    }
    if (!grouped.has(start)) {
      met.forEach((id) => grouped.add(id));
      groups.push(met);
    }

    const share = new Map<number, number>();
    for (const person of [...met].reverse()) {
      for (const previous of before.get(person) ?? []) {
        const part =
          ((routes.get(previous) ?? 0) / (routes.get(person) ?? 1)) *
          (1 + (share.get(person) ?? 0));
        share.set(previous, (share.get(previous) ?? 0) + part);
        const key = lineKey(previous, person);
        over.set(key, (over.get(key) ?? 0) + part);
      }
      if (person !== start) {
        through.set(
          person,
          (through.get(person) ?? 0) + (share.get(person) ?? 0),
        );
      }
    }
  }

  const count = here.length;
  const pairs = Math.max(1, (count - 1) * (count - 2));
  through.forEach((value, id) => through.set(id, value / pairs));
  const ends = Math.max(1, count * (count - 1));
  over.forEach((value, key) => over.set(key, value / ends));

  const largest = groups.reduce<number[]>(
    (most, group) => (group.length > most.length ? group : most),
    [],
  );
  const main = largest.length > 1 ? largest : [];
  return {
    through,
    over,
    cutOff:
      away === null
        ? []
        : here.filter(
            (id) =>
              !main.includes(id) && lines.some((line) => line.includes(id)),
          ),
    busiest:
      people.length > 3
        ? here.filter((id) => (through.get(id) ?? 0) > 0.3)
        : [],
  };
}
