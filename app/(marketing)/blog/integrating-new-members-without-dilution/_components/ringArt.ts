/** The ring of fig. 3, knitted stitch by stitch for the people in it. */

type Point = readonly [x: number, y: number];

export interface RingFrame {
  width: number;
  height: number;
  /** People from the start, the new ones among them, and the most it holds. */
  start: number;
  fresh: number;
  full: number;
  narrow: boolean;
}

export interface RingPaths {
  purple: string;
  orange: string;
  /** Orange over purple, which prints as a third color. */
  both: string;
}

// Half a stitch, as a full thread. The other half is its mirror image.
const LEAF: readonly Point[] = [
  [0.04, 0.1],
  [0.05, -0.1],
  [0.24, -0.1],
  [0.33, 0.08],
  [0.45, 0.32],
  [0.5, 0.62],
  [0.49, 1.0],
  [0.485, 1.17],
  [0.4, 1.18],
  [0.32, 1.05],
  [0.13, 0.78],
  [0.03, 0.45],
  [0.04, 0.1],
];

const round = (value: number) => Math.round(value * 10) / 10;

/** One knit stitch: two leaves that lean into a V. */
export function stitch(place: (_x: number, _y: number) => Point): string {
  let path = "";
  for (const mirrored of [false, true]) {
    const points = LEAF.map(([x, y]) =>
      place(mirrored ? 1 - x : x, y)
        .map(round)
        .join(" "),
    );
    path += `M${points[0]}C${points.slice(1).join(" ")}Z`;
  }
  return path;
}

/** A line between an ellipse and a rectangle, clockwise from the top. */
function roundedLine(
  [x, y]: Point,
  [a, b]: Point,
  bend: number,
  steps = 720,
): Point[] {
  return Array.from({ length: steps }, (_, step) => {
    const turn = (step / steps) * Math.PI * 2 - Math.PI / 2;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    return [
      x + a * Math.sign(cos) * Math.abs(cos) ** (2 / bend),
      y + b * Math.sign(sin) * Math.abs(sin) ** (2 / bend),
    ];
  });
}

interface Place {
  x: number;
  y: number;
  /** Which way is out. */
  outX: number;
  outY: number;
}

/** Places at the same distance from each other along a closed line. */
function evenly(points: Point[], count: number): Place[] {
  const closed = [...points, points[0]];
  const lengths = points.map(([x, y], index) =>
    Math.hypot(closed[index + 1][0] - x, closed[index + 1][1] - y),
  );
  const step = lengths.reduce((sum, length) => sum + length, 0) / count;
  const places: Place[] = [];
  let passed = 0;
  points.forEach(([x, y], index) => {
    const length = lengths[index];
    const [nextX, nextY] = closed[index + 1];
    while (
      length > 0 &&
      places.length < count &&
      places.length * step <= passed + length
    ) {
      const part = (places.length * step - passed) / length;
      places.push({
        x: x + (nextX - x) * part,
        y: y + (nextY - y) * part,
        outX: (nextY - y) / length,
        outY: -(nextX - x) / length,
      });
    }
    passed += length;
  });
  return places;
}

/**
 * Who stands where. `true` is somebody new. Newcomers are spread over the ring
 * instead of queueing at one end.
 */
export function ringPeople(
  { start, fresh }: Pick<RingFrame, "start" | "fresh">,
  added: number,
): boolean[] {
  const people = Array<boolean>(start).fill(false);
  for (let index = 0; index < fresh + added; index += 1) {
    const at = Math.floor(((index * 0.618) % 1) * people.length);
    people.splice(at + 1, 0, true);
  }
  return people;
}

/** Every person is one repeat of the pattern. The ring lets out to make room. */
export function ringPaths(people: boolean[], frame: RingFrame): RingPaths {
  const { width, height, narrow, start, full } = frame;
  const grown = (people.length - start) / (full - start);
  const wide = narrow ? 4 : 6;
  const rounds = narrow ? 4 : 5;
  const size = narrow ? 9.6 - 2.2 * grown : 18 - 5 * grown;
  const margin = rounds * size + 6;
  const across = Math.min(
    width / 2 - margin,
    narrow ? Infinity : width * (0.33 + 0.1 * grown),
  );
  const line = evenly(
    roundedLine(
      [width / 2, height / 2],
      [across, height / 2 - margin - 4],
      narrow ? 3.6 : 3.2,
    ),
    2400,
  );
  const columns = people.length * wide;
  const paths: RingPaths = { purple: "", orange: "", both: "" };

  for (let row = 0; row < rounds; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const place = (x: number, y: number): Point => {
        const along =
          ((((column + x) / columns) * line.length) % line.length) +
          line.length;
        const index = Math.floor(along);
        const part = along - index;
        const here = line[index % line.length];
        const next = line[(index + 1) % line.length];
        const out = (row + 1 - y) * size;
        const mix = (from: number, to: number) => from * (1 - part) + to * part;
        return [
          mix(here.x, next.x) + mix(here.outX, next.outX) * out,
          mix(here.y, next.y) + mix(here.outY, next.outY) * out,
        ];
      };
      const isNew = people[Math.floor(column / wide)];
      if (!isNew) {
        paths.purple += stitch(place);
      } else if (((column % wide) + row * 2) % wide < wide / 2) {
        paths.purple += stitch(place);
        paths.both += stitch((x, y) => place(x + 0.13, y + 0.1));
      } else {
        paths.orange += stitch(place);
      }
    }
  }
  return paths;
}
