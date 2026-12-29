/**
 * The drawings that play, one for each width Figma has a frame for. A step is
 * half the space between two lines: 0 is the top line of a staff, 8 the bottom.
 */
export const FRAMES = [320, 390, 768, 1280] as const;
export type Frame = (typeof FRAMES)[number];

export type Shape = "triangle" | "oval" | "square" | "diamond";
type Line = readonly [x1: number, y1: number, x2: number, y2: number];

export interface Note {
  x: number;
  y: number;
  step: number;
  /** The space between two lines of its staff. */
  gap: number;
  /** Without one the note is only its line. */
  shape?: Shape;
  size: number;
  outline: number;
  fill?: string;
  stem?: Line;
  stemWidth: number;
  dashed?: boolean;
  /** The short lines through a note that stands off the staff. */
  ledgers: readonly Line[];
}

/** A part that stays where it is. Without `width` it is a filled shape. */
export interface Mark {
  d: string;
  width?: number;
  fill?: string;
}

/** Where a label stands. `x` is its left edge. */
export interface Place {
  x: number;
  y: number;
  width: number;
  align?: "center" | "right";
}

/** Notes that go round together. */
export interface Ring {
  x: number;
  y: number;
  /** The first note of the ring and the one after its last. */
  from: number;
  to: number;
}

export interface Score {
  height: number;
  marks: readonly Mark[];
  notes: readonly Note[];
  rings?: readonly Ring[];
  places: readonly Place[];
  /** Clefs, sharps and the 3 over 2 at the start of a tune. */
  signs?: readonly {
    kind: "clef" | "sharp" | "3" | "2";
    x: number;
    y: number;
  }[];
  /** The space between two lines, for the signs. */
  gap?: number;
  /** The top of the button. */
  button: number;
}

export const BLACK = "#000";
export const BLUE = "#62a8e5";
export const YELLOW = "#ffe800";
export const GREEN = "#629800";
export const WHITE = "#fff";

export const FILLS: Record<Shape, string> = {
  triangle: BLACK,
  oval: YELLOW,
  square: BLUE,
  diamond: GREEN,
};

export const SIZES: Record<Shape, readonly [width: number, height: number]> = {
  triangle: [1.3, 1.1],
  oval: [1.42, 0.98],
  square: [1.08, 1.08],
  diamond: [1.5, 1.32],
};

export const round = (value: number) => Math.round(value * 100) / 100;

const line = (...points: Line): Line => points.map(round) as unknown as Line;

interface Page {
  frame: Frame;
  phone: boolean;
  tablet: boolean;
  margin: number;
  /** The space between two lines of a staff. */
  gap: number;
  /** A place across the text, from 0 to 1. */
  at: (_share: number) => number;
}

function pageFor(frame: Frame): Page {
  const phone = frame < 640;
  const tablet = frame === 768;
  const margin = phone ? 20 : tablet ? 32 : 64;
  return {
    frame,
    phone,
    tablet,
    margin,
    gap: phone ? 9 : tablet ? 12 : 15,
    at: (share) => margin + share * (frame - 2 * margin),
  };
}

interface NoteOptions {
  size?: number;
  up?: boolean;
  /** Without a length the note has no stem. */
  stem?: number;
  fill?: string;
  outline?: number;
}

function note(
  x: number,
  step: number,
  shape: Shape,
  top: number,
  gap: number,
  { size = gap * 1.55, up = step >= 4, stem, fill, outline = 0.9 }: NoteOptions,
): Note {
  const [width, height] = SIZES[shape].map((share) => share * size);
  const y = top + (step * gap) / 2;
  const ledgers: Line[] = [];
  const through = (at: number) =>
    ledgers.push(
      line(
        x - width * 0.66,
        top + (at * gap) / 2,
        x + width * 0.66,
        top + (at * gap) / 2,
      ),
    );
  for (let at = -2; at >= step; at -= 2) through(at);
  for (let at = 10; at <= step; at += 2) through(at);

  const side =
    shape === "diamond" ? 0 : shape === "oval" ? width * 0.46 : width / 2;
  const edge = shape === "diamond" ? height / 2 : 0;
  const start = !up && shape === "triangle" ? height / 2 : edge;
  const way = up ? -1 : 1;
  return {
    x: round(x),
    y: round(y),
    step,
    gap,
    shape,
    size: round(size),
    outline,
    fill,
    stem:
      stem === undefined
        ? undefined
        : line(
            x - way * side,
            y + way * start,
            x - way * side,
            y + way * (stem + edge),
          ),
    stemWidth: 0.9,
    ledgers,
  };
}

const staff = (
  from: number,
  to: number,
  top: number,
  gap: number,
  width = 0.8,
): Mark => ({
  width,
  d: [0, 1, 2, 3, 4]
    .map((at) => `M${round(from)} ${round(top + at * gap)}H${round(to)}`)
    .join(""),
});

const bars = (
  places: readonly number[],
  top: number,
  gap: number,
  width: number,
): Mark => ({
  width,
  d: places
    .map((x) => `M${round(x)} ${round(top)}V${round(top + 4 * gap)}`)
    .join(""),
});

/** The end of the piece: a thin bar and a thick one. */
const endBars = (x: number, top: number, gap: number): Mark[] => [
  bars([x - 5], top, gap, 0.9),
  bars([x - 1.3], top, gap, 2.6),
];

const dot = (x: number, y: number, radius: number): string =>
  `M${round(x - radius)} ${round(y)}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0`;

/** A repeat sign. `way` is 1 where the repeat starts and -1 where it ends. */
const repeat = (x: number, way: 1 | -1, top: number, gap: number): Mark[] => [
  bars([x + way * 1.3], top, gap, 2.6),
  bars([x + way * 5], top, gap, 0.9),
  {
    d: [1.5, 2.5].map((at) => dot(x + way * 9.5, top + at * gap, 1.5)).join(""),
  },
];

const rest = (x: number, top: number, gap: number): Mark => ({
  d: `M${round(x - 6)} ${round(top + 1.5 * gap)}h12v${gap / 2}h-12z`,
});

/** Thin at both ends and thick in the middle. */
const slur = (
  [x1, y1, x2, y2]: Line,
  height: number,
  thickness: number,
): Mark => {
  const reach = (x2 - x1) * 0.24;
  const curve = (rise: number) => [
    `${round(x1 + reach)} ${round(y1 - rise)}`,
    `${round(x2 - reach)} ${round(y2 - rise)}`,
  ];
  const outer = curve(height + thickness / 2);
  const inner = curve(height - thickness / 2);
  return {
    d: `M${round(x1)} ${round(y1)}C${outer[0]} ${outer[1]} ${round(x2)} ${round(y2)}C${inner[1]} ${inner[0]} ${round(x1)} ${round(y1)}z`,
  };
};

const fromRight = (x: number, y: number, width: number): Place => ({
  x: round(x - width),
  y: round(y),
  width,
  align: "right",
});
const fromCenter = (x: number, y: number, width: number): Place => ({
  x: round(x - width / 2),
  y: round(y),
  width,
  align: "center",
});
const fromLeft = (x: number, y: number, width: number): Place => ({
  x: round(x),
  y: round(y),
  width,
});

/** At 1280 the button stands in the margin, beside the text under the drawing. */
const withButton = (
  { frame }: Page,
  height: number,
  top: number,
  saved: number,
): { height: number; button: number } =>
  frame === 1280
    ? { height: round(height - saved), button: round(height - saved - 6) }
    : { height: round(height), button: round(top) };

export function consensus(frame: Frame): Score {
  const page = pageFor(frame);
  const { phone, margin, gap } = page;
  const top = phone ? 100 : 150;
  const bottom = top + 4 * gap;
  const at = (x: number) => margin + ((x - 36) / 346) * (frame - 2 * margin);
  const notes = [
    note(at(46), 2, "diamond", top, gap, {
      size: gap * 2.1,
      up: false,
      stem: gap * 2.8,
    }),
  ];
  [
    [-8, 9, -3, 8],
    [-2, 8, 0, 6],
    [2, 6, 3, 5],
  ].forEach((steps, bar) =>
    steps.forEach((step, index) =>
      notes.push(
        note(at(92 + bar * 70 + index * 15.5), step, "diamond", top, gap, {
          stem: gap * 2.4,
        }),
      ),
    ),
  );
  for (let index = 0; index < 4; index++) {
    notes.push(
      note(at(320 + index * 13.5), 4, "diamond", top, gap, {
        stem: gap * 2.2,
        up: false,
      }),
    );
  }
  return {
    ...withButton(page, bottom + 116, bottom + (phone ? 52 : 44), 44),
    marks: [
      staff(0, frame, top, gap),
      ...repeat(at(72), 1, top, gap),
      bars([at(149), at(219)], top, gap, 1.2),
      ...repeat(at(305), -1, top, gap),
      rest(at(phone ? 376 : 374), top, gap),
    ],
    notes,
    places: [
      fromLeft(at(36), top - (phone ? 94 : 104), phone ? 62 : 150),
      fromLeft(
        at(phone ? 140 : 118),
        top - (phone ? 72 : 80),
        phone ? 160 : 300,
      ),
      fromRight(at(382), top - (phone ? 34 : 36), 100),
      fromRight(at(382), bottom + (phone ? 16 : 24), phone ? 170 : 320),
    ],
  };
}

export function consent(frame: Frame): Score {
  const page = pageFor(frame);
  const { phone, margin, gap, at } = page;
  const top = phone ? 92 : 130;
  const bottom = top + 4 * gap;
  const proposal = at(phone ? 0.06 : 0.03);
  const better = at(0.38);
  const agreed = at(0.62);
  const review = at(phone ? 0.95 : 0.96);
  const over = (from: number, to: number, y1: number, y2: number) =>
    slur([from + gap, y1, to - gap, y2], gap * 3.4, 3.4);
  return {
    ...withButton(
      page,
      bottom + (phone ? 116 : 100),
      bottom + (phone ? 62 : 44),
      34,
    ),
    marks: [
      staff(0, frame, top, gap),
      over(proposal, better, top - 2, top - gap * 1.6),
      over(better, agreed, top - gap * 1.6, top - 2),
    ],
    notes: [
      note(proposal, 4, "oval", top, gap, { size: gap * 2.4 }),
      note(better, 0.8, "square", top, gap, { size: gap * 2.2 }),
      note(agreed, 4, "diamond", top, gap, { size: gap * 2.5 }),
      {
        x: review,
        y: top,
        step: -1,
        gap,
        size: 0,
        outline: 0,
        stem: line(review, top - gap * 3.4, review, bottom + 8),
        stemWidth: 2,
        dashed: true,
        ledgers: [],
      },
    ],
    places: [
      fromLeft(margin, bottom + 14, phone ? 86 : 200),
      fromLeft(
        agreed - (frame === 320 ? 24 : phone ? 10 : gap * 2),
        bottom + 14,
        phone ? 72 : 200,
      ),
      fromRight(at(1), bottom + 14, phone ? 61 : 160),
      fromCenter(better, top - gap * 6 - (phone ? 18 : 6), phone ? 170 : 240),
      fromRight(at(1), top - gap * 3.4 - (phone ? 38 : 26), phone ? 80 : 200),
    ],
  };
}

export function doOcracy(frame: Frame): Score {
  const page = pageFor(frame);
  const { phone, tablet, margin, gap, at } = page;
  const top = phone ? 70 : 90;
  const bottom = top + 4 * gap;
  const pause = at(0.42);
  const half = gap * 1.6;
  const shapes: Shape[] = [
    "triangle",
    "triangle",
    "oval",
    "triangle",
    "oval",
    "triangle",
    "square",
  ];
  const run = shapes.map((shape, index) => {
    const x = at(0.66 + index * 0.054);
    const step = 8 - index * 1.15;
    const side = shape === "oval" ? 0.86 : shape === "square" ? 0.7 : 0.85;
    return {
      x,
      step,
      shape,
      stem: x + gap * side,
      foot: top + (step * gap) / 2,
      head: top - gap * 1.6 - index * gap * 0.36,
    };
  });
  const first = run[0];
  const last = run[run.length - 1];
  const beam = phone ? 5 : 8;
  return {
    ...withButton(
      page,
      bottom + (phone || tablet ? 122 : 104),
      bottom + (phone ? 70 : 66),
      38,
    ),
    marks: [
      staff(0, frame, top, gap),
      bars([at(0.24), at(0.6)], top, gap, 1.2),
      rest(pause, top, gap),
      {
        d: `M${round(pause - half)} ${round(top - gap * 1.2)}a${round(half)} ${round(half * 0.9)} 0 0 1 ${round(2 * half)} 0`,
        width: phone ? 1.8 : 2.6,
      },
      { d: dot(pause, top - gap * 1.6, phone ? 2 : 3) },
      {
        width: 1.2,
        d: run
          .map(
            ({ stem, foot, head }) =>
              `M${round(stem)} ${round(foot)}V${round(head)}`,
          )
          .join(""),
      },
      {
        d: `M${round(first.stem - 0.6)} ${round(first.head)}L${round(last.stem + 0.6)} ${round(last.head)}v${beam}L${round(first.stem - 0.6)} ${round(first.head + beam)}z`,
      },
    ],
    notes: [
      note(at(0.05), 3, "triangle", top, gap, {
        size: gap * 1.8,
        up: true,
        stem: gap * 2.8,
      }),
      ...run.map(({ x, step, shape }) =>
        note(x, step, shape, top, gap, { size: gap * 1.3 }),
      ),
    ],
    places: [
      fromLeft(margin, bottom + 14, phone ? 86 : tablet ? 150 : 240),
      fromCenter(
        frame === 320 ? pause + 8 : pause,
        bottom + 14,
        phone ? 90 : tablet ? 150 : 220,
      ),
      fromRight(at(1), bottom + 14, phone ? 100 : 240),
    ],
  };
}

/** How many notes the whole group has, before the first circle. */
export const groupNotes = (phone: boolean) => (phone ? 4 : 8);

const RING_NOTES: (readonly [degrees: number, step: number, shape: Shape])[][] =
  [
    [
      [38, 3, "oval"],
      [70, 6, "diamond"],
      [98, 2, "oval"],
      [131, 5, "square"],
      [166, 3, "oval"],
      [199, 7, "diamond"],
      [232, 2, "oval"],
      [262, 5, "oval"],
      [300, 3, "square"],
      [328, 6, "oval"],
    ],
    [
      [-42, 3, "square"],
      [8, 5, "square"],
      [52, 2, "diamond"],
      [96, 6, "square"],
      [228, 3, "square"],
      [272, 5, "oval"],
    ],
    [
      [95, 3, "diamond"],
      [180, 5, "oval"],
      [262, 3, "diamond"],
    ],
  ];

export function circles(frame: Frame): Score {
  const page = pageFor(frame);
  const { phone, tablet, margin, gap, at } = page;
  const [one, two, three] = phone
    ? [132, 88, 46]
    : tablet
      ? [192, 140, 74]
      : [262, 186, 96];
  const top = 2 * two - 4 * gap + 6;
  const bottom = top + 4 * gap;
  const centers = [
    { x: phone ? at(0.42) : frame * 0.37, y: top + one, radius: one },
    { x: phone ? at(0.79) : frame * 0.7, y: bottom - two, radius: two },
    {
      x: phone ? at(0.88) : frame * (tablet ? 0.665 : 0.59),
      y: top + three,
      radius: three,
    },
  ];
  const group = (
    [
      [2, "diamond"],
      [6, "square"],
      [1, "oval"],
      [5, "diamond"],
      [7, "oval"],
      [3, "square"],
      [6, "oval"],
      [2, "diamond"],
    ] as const
  ).slice(0, groupNotes(phone));
  const notes: Note[] = group.map(([step, shape], index) =>
    note(margin + gap + index * (phone ? 17 : 25), step, shape, top, gap, {
      size: gap * 1.45,
      up: true,
      stem: gap * 2.8,
    }),
  );
  const rings = centers.map(({ x, y, radius }, ring): Ring => {
    const from = notes.length;
    RING_NOTES[ring].forEach(([degrees, step, shape]) => {
      const size = gap * 1.75 * (ring === 2 ? 0.8 : 1);
      const turn = (degrees * Math.PI) / 180;
      const out = radius - (step * gap) / 2;
      const [noteX, noteY] = [
        x + out * Math.sin(turn),
        y - out * Math.cos(turn),
      ];
      notes.push({
        x: round(noteX),
        y: round(noteY),
        step,
        gap,
        shape,
        size: round(size),
        outline: 1.2,
        stem: line(
          noteX,
          noteY,
          noteX - size * 1.8 * Math.sin(turn),
          noteY + size * 1.8 * Math.cos(turn),
        ),
        stemWidth: 1.1,
        ledgers: [],
      });
    });
    return { x: round(x), y: round(y), from, to: notes.length };
  });
  if (!phone) {
    (
      [
        [2, "diamond"],
        [4, "square"],
        [6, "oval"],
      ] as const
    ).forEach(([step, shape], index) =>
      notes.push(
        note(at(1) - gap - (2 - index) * 34, step, shape, top, gap, {
          size: gap * 1.45,
          up: true,
          stem: gap * 2.8,
        }),
      ),
    );
  }
  const [first, second, third] = centers;
  const inner = phone || tablet ? first : third;
  const above = top - (phone ? 58 : 66);
  return {
    ...withButton(page, top + 2 * one + 12, 0, -20),
    marks: [
      { d: dot(first.x, first.y, one - 4 * gap), fill: YELLOW },
      { d: dot(second.x, second.y, two - 4 * gap), fill: BLUE },
      staff(0, frame, top, gap),
      {
        width: 0.8,
        d: centers
          .flatMap(({ x, y, radius }) =>
            [0, 1, 2, 3, 4]
              .filter((at) => radius - at * gap > 4)
              .map((at) => dot(x, y, radius - at * gap)),
          )
          .join(""),
      },
    ],
    notes,
    rings,
    places: [
      fromLeft(margin, phone || tablet ? above : bottom + 12, 160),
      fromCenter(second.x, second.y - 10, 80),
      fromCenter(inner.x, inner.y - 10, 80),
      fromRight(
        at(1),
        phone ? third.y + three + (frame === 320 ? 14 : 8) : bottom + 12,
        frame === 320 ? 60 : 120,
      ),
    ],
  };
}

/** The first eight are the votes for, the last four the votes against. */
export const VOTES = { yes: 8, no: 4 };

export function voting(frame: Frame): Score {
  const page = pageFor(frame);
  const { phone, margin, gap, at } = page;
  const top = phone ? 64 : 120;
  const bottom = top + 4 * gap;
  const across = phone ? 0.082 : 0.081;
  const size = gap * (phone ? 1.9 : 2.3);
  return {
    ...withButton(page, bottom + 104, bottom + (phone ? 56 : 48), 38),
    marks: [
      staff(0, frame, top, gap),
      bars([at(phone ? 0.675 : 0.67)], top, gap, 1.4),
    ],
    notes: [
      ...Array.from({ length: VOTES.yes }, (_, index) =>
        note(at(0.03 + index * across), 1, "square", top, gap, {
          size,
          stem: gap * (phone ? 5 : 6.4),
          up: true,
        }),
      ),
      ...Array.from({ length: VOTES.no }, (_, index) =>
        note(at(0.73 + index * across), 7, "square", top, gap, {
          size,
          fill: WHITE,
        }),
      ),
    ],
    places: [
      fromLeft(margin, bottom + 14, 40),
      fromLeft(margin + (phone ? 34 : 60), bottom + 14, phone ? 170 : 400),
      fromLeft(at(0.73) - gap * 1.2, bottom + 14, 50),
    ],
  };
}

export const FIRST_TURN: readonly Shape[] = [
  "triangle",
  "oval",
  "square",
  "diamond",
];

export function rotation(frame: Frame, shapes = FIRST_TURN): Score {
  const page = pageFor(frame);
  const { phone, gap, at } = page;
  const top = 60;
  const bottom = top + 4 * gap;
  return {
    ...withButton(page, bottom + 84, bottom + 36, 44),
    marks: [
      staff(0, frame, top, gap),
      bars([0.238, 0.488, 0.738].map(at), top, gap, 1.2),
    ],
    notes: [0, 1, 2, 3].flatMap((bar) =>
      shapes.map((_, index) =>
        note(
          at(0.04 + bar * 0.25 + index * (phone ? 0.058 : 0.05)),
          7 - index * 2,
          shapes[(index + bar) % 4],
          top,
          gap,
          { size: gap * (phone ? 1.4 : 1.9), up: index < 2, stem: gap * 2.8 },
        ),
      ),
    ),
    places: [],
  };
}

export type Pitch = "D" | "E" | "G" | "A" | "B" | "high D";
/** How long a note is held, in quarter notes. */
type Length = 1 | 2 | 4 | 6;

const PITCHES: Record<Pitch, readonly [step: number, shape: Shape]> = {
  D: [9, "oval"],
  E: [8, "square"],
  G: [6, "triangle"],
  A: [5, "oval"],
  B: [4, "square"],
  "high D": [2, "oval"],
};

const START: readonly (readonly [Pitch, Length])[][] = [
  [["D", 2]],
  [
    ["G", 4],
    ["B", 1],
    ["G", 1],
  ],
  [
    ["B", 4],
    ["A", 2],
  ],
];
const HOME: typeof START = [
  [
    ["G", 4],
    ["E", 2],
  ],
  [["D", 4]],
];

/** New Britain, four lines of the verse. Each line is a list of bars. */
const VERSE: (typeof START)[] = [
  [...START, ...HOME],
  [...START, [["high D", 6]], [["high D", 4]]],
  [
    [["B", 2]],
    [
      ["high D", 4],
      ["B", 1],
      ["G", 1],
    ],
    START[2],
    ...HOME,
  ],
  [...START, [["G", 6]], [["G", 4]]],
];

export const VERSE_NOTES = VERSE.flat(2);

const ROOM: Record<Length, number> = { 1: 1.5, 2: 1.75, 4: 2.1, 6: 3 };

export function newBritain(frame: Frame): Score {
  const page = pageFor(frame);
  const { phone, tablet, margin, at } = page;
  const gap = phone ? 9.5 : tablet ? 10 : 13.5;
  const apart = phone ? 88 : gap * 10.5;
  // Two lines of the verse share one staff where there is room.
  const lines = phone
    ? VERSE
    : [
        [
          ...VERSE[0].slice(0, -1),
          [...VERSE[0][4], ...VERSE[1][0]],
          ...VERSE[1].slice(1),
        ],
        [
          ...VERSE[2].slice(0, -1),
          [...VERSE[2][4], ...VERSE[3][0]],
          ...VERSE[3].slice(1),
        ],
      ];
  const top = gap * 3.4;
  const end = at(1);
  const bottom = top + apart * (lines.length - 1) + 4 * gap;

  const marks: Mark[] = [];
  const notes: Note[] = [];
  const signs: NonNullable<Score["signs"]>[number][] = [];
  lines.forEach((verse, index) => {
    const y = top + index * apart;
    const isLast = index === lines.length - 1;
    marks.push(staff(margin, end, y, gap, 0.7));
    signs.push(
      { kind: "clef", x: round(margin + gap * 0.35), y: round(y + 4 * gap) },
      { kind: "sharp", x: round(margin + gap * 3.3), y: round(y) },
    );
    if (index === 0) {
      signs.push(
        { kind: "3", x: round(margin + gap * 5.4), y: round(y + gap * 1.88) },
        { kind: "2", x: round(margin + gap * 5.4), y: round(y + gap * 3.88) },
      );
    }
    let x = margin + gap * (index ? 5.4 : 7.4);
    const total =
      verse.flat().reduce((sum, [, length]) => sum + ROOM[length], 0) +
      (verse.length - 1) * 0.5 +
      0.35;
    const unit = (end - x - (isLast ? gap * 0.8 : 0)) / total;
    verse.forEach((bar, number) => {
      bar.forEach(([pitch, length]) => {
        const [step, shape] = PITCHES[pitch];
        const center = x + unit * 0.62;
        notes.push(
          note(center, step, shape, y, gap, {
            size: gap * 1.16,
            fill: length === 1 ? BLACK : WHITE,
            outline: length === 1 ? 0.9 : 1.25,
            stem: length < 4 ? gap * 3 : undefined,
          }),
        );
        if (length === 6) {
          const beside = step % 2 ? step : step - 1;
          marks.push({
            d: dot(
              center + gap * 1.35,
              y + (beside * gap) / 2,
              round(gap * 0.2),
            ),
          });
        }
        x += unit * ROOM[length];
      });
      if (number < verse.length - 1) {
        marks.push(bars([x + unit * 0.12], y, gap, 0.9));
        x += unit * 0.5;
      } else if (isLast) marks.push(...endBars(end, y, gap));
      else marks.push(bars([end], y, gap, 0.9));
    });
  });
  return {
    ...withButton(page, bottom + (phone ? 100 : 110), bottom + 34, 40),
    marks,
    notes,
    signs,
    gap,
    places: [],
  };
}
