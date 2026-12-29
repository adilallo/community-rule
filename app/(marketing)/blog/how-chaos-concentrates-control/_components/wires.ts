import type { Board, Person, Routes } from "./board";

type Point = [number, number];

interface Wire {
  key: string;
  path: string;
  width: number;
  /** It ends at one of the people most routes run through. */
  busy: boolean;
  away: boolean;
}

/** Half the width and height of a chip, in pixels. */
export function chipSize(
  { lines }: Board,
  { through }: Routes,
  { id }: Person,
  narrow: boolean,
): { width: number; height: number } {
  const share = Math.min(1, through.get(id) ?? 0);
  const ends = lines.filter((line) => line.includes(id)).length;
  // A chip with many lines is wide enough for all of their pins.
  const crowd = Math.max(0, ends - 4) * (narrow ? 2 : 3);
  return narrow
    ? { width: 26 + share * 26 + crowd, height: 22 + share * 10 }
    : { width: 32 + share * 58 + crowd, height: 23 + share * 26 };
}

/** The feet along the top and the bottom of a chip, nine pixels tall. */
export function pinsOf(
  { x, y }: Person,
  { width, height }: { width: number; height: number },
  field: { width: number; height: number },
): string {
  const count = Math.max(3, Math.round(width / 9));
  const middle = x * field.width;
  const top = y * field.height - height - 8;
  const bottom = y * field.height + height - 1;
  return Array.from({ length: count }, (_, index) => {
    const step = (width * 2) / (count + 0.4);
    const left = (middle + (index - (count - 1) / 2) * step - 3.5).toFixed(1);
    return [top, bottom]
      .map((at) => `M${left} ${at.toFixed(1)}h7v9h-7z`)
      .join("");
  }).join("");
}

const CORNER = 14;

/** Cuts the corners off a line that only runs across and down. */
function cutCorners(points: Point[]): Point[] {
  return points.flatMap((point, index): Point[] => {
    const before = points[index - 1];
    const after = points[index + 1];
    if (!before || !after) return [point];
    const toward = ([x, y]: Point): Point => {
      const length = Math.hypot(x - point[0], y - point[1]);
      const cut = Math.min(CORNER, length / 2) / length;
      return [point[0] + (x - point[0]) * cut, point[1] + (y - point[1]) * cut];
    };
    return [toward(before), toward(after)];
  });
}

export function wiresOf(
  board: Board,
  routes: Routes,
  field: { width: number; height: number },
  narrow: boolean,
): Wire[] {
  const people = new Map(board.people.map((person) => [person.id, person]));
  const place = (id: number): Point => {
    const person = people.get(id);
    return [(person?.x ?? 0) * field.width, (person?.y ?? 0) * field.height];
  };
  const size = (id: number) => {
    const person = people.get(id);
    return person
      ? chipSize(board, routes, person, narrow)
      : { width: 0, height: 0 };
  };

  const ends = board.lines.map(([a, b]) => {
    const [, topA] = place(a);
    const [, topB] = place(b);
    const flat = Math.abs(topA - topB) < size(a).height + size(b).height + 26;
    return { a, b, flat };
  });

  // Every line has a pin of its own at both ends. A side shares its pins out
  // from left to right, so that the lines cross as little as they can.
  const pin = (line: (typeof ends)[number], id: number): Point => {
    const sideOf = (one: (typeof ends)[number]) => {
      const other = one.a === id ? one.b : one.a;
      return one.flat || place(other)[1] > place(id)[1] ? 1 : -1;
    };
    const across = (one: (typeof ends)[number]) =>
      place(one.a === id ? one.b : one.a)[0];
    const side = sideOf(line);
    const shared = ends
      .filter((one) => (one.a === id || one.b === id) && sideOf(one) === side)
      .sort((one, other) => across(one) - across(other));
    const [x, y] = place(id);
    const { width, height } = size(id);
    const share = (shared.indexOf(line) + 0.5) / shared.length - 0.5;
    return [x + share * (width * 2 - 12), y + side * height];
  };

  return ends
    .map((line, index): Wire => {
      const { a, b, flat } = line;
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      const from = pin(line, a);
      const to = pin(line, b);
      const load = Math.max(0, (routes.over.get(key) ?? 0) - 0.028);
      const width = 2 + load * (narrow ? 70 : 150);
      const top = Math.min(from[1], to[1]);
      const bottom = Math.max(from[1], to[1]);
      const level = flat
        ? bottom + 20 + (index % 3) * (width > 12 ? 16 : 9)
        : top + (bottom - top) * (0.3 + (0.4 * ((index * 5) % 7)) / 6);
      const corners: Point[] = [from, [from[0], level], [to[0], level], to];
      const points = cutCorners(
        corners.filter(([x, y], corner) => {
          const before = corners[corner - 1];
          return !before || Math.hypot(x - before[0], y - before[1]) > 1;
        }),
      );
      const away = a === board.away || b === board.away;
      return {
        key,
        path: `M${points.map((point) => point.map((at) => at.toFixed(1)).join(" ")).join("L")}`,
        width: away ? 1.6 : width,
        busy: !away && [a, b].some((id) => routes.busiest.includes(id)),
        away,
      };
    })
    .sort((one, other) => one.width - other.width);
}
