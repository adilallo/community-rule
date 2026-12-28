import {
  VERSE_NOTES,
  VOTES,
  circles,
  consensus,
  consent,
  doOcracy,
  newBritain,
  rotation,
  voting,
  type Frame,
  type Pitch,
  type Score,
  type Shape,
} from "./score";
import { frequencyOf } from "./sound";

export interface Beat {
  /** Milliseconds after the press. */
  at: number;
  light?: readonly number[];
  /** How long the notes stay lit, in milliseconds. */
  lasts?: number;
  /** The new step of each note that moves. */
  moves?: Readonly<Record<number, number>>;
  /** Notes that were white until now. */
  fill?: readonly number[];
  /** The ring that goes round, and which way. */
  turn?: { ring: number; degrees: number };
  tones?: readonly (readonly [frequency: number, seconds: number])[];
}

export interface Piece {
  draw: (_frame: Frame, _shapes?: readonly Shape[]) => Score;
  /** What stands elsewhere, or white, when the piece starts. */
  start?: Pick<Beat, "moves"> & { white: readonly number[] };
  /** The beats, and when the piece is over. */
  play: (_score: Score, _frame: Frame) => { beats: Beat[]; end: number };
}

const LIT = 200;
/** A ring goes round while its ten notes sound, so this is a time of the music. */
export const TURN = 2600;

/** One note lights up and sounds. */
const hit = (at: number, note: number, step: number, seconds = 0.9): Beat => ({
  at,
  light: [note],
  tones: [[frequencyOf(step), seconds]],
});

const from = (start: number, count: number) =>
  Array.from({ length: count }, (_, index) => start + index);

const consensusPiece: Piece = {
  draw: consensus,
  play({ notes }) {
    const people = from(1, 12);
    const beats = [hit(0, 0, notes[0].step)];
    let at = 500;
    // Each time round they stand closer together, and at the end on one line.
    [1, 0.45, 0].forEach((apart, round) => {
      const stepOf = (note: number) =>
        4 + Math.round((notes[note].step - 4) * apart);
      if (round) {
        beats.push({
          at,
          moves: Object.fromEntries(people.map((note) => [note, stepOf(note)])),
        });
        at += 360;
      }
      people.forEach((note) => {
        beats.push(hit(at, note, stepOf(note), 0.6));
        at += 175;
      });
      at += 160;
    });
    beats.push(
      { at, light: from(13, 4), tones: [[frequencyOf(4), 2]] },
      {
        at: at + 60,
        tones: [
          [frequencyOf(-1), 2],
          [frequencyOf(8), 2],
        ],
      },
    );
    return { beats, end: at + 2200 };
  },
};

const consentPiece: Piece = {
  draw: consent,
  play: () => ({
    beats: [
      hit(0, 0, 4, 1.6),
      hit(900, 1, -1, 1.4),
      { at: 1900, moves: { 1: 4 }, tones: [[frequencyOf(2), 0.8]] },
      hit(2500, 2, 4, 1.8),
      { at: 2500, tones: [[frequencyOf(8), 1.8]] },
      hit(3700, 3, -1, 0.5),
    ],
    end: 5000,
  }),
};

const doOcracyPiece: Piece = {
  draw: doOcracy,
  play: () => ({
    beats: [
      hit(0, 0, 3),
      ...from(0, 7).map((index) =>
        hit(1700 + index * 190, index + 1, 8 - index, 0.6),
      ),
    ],
    end: 1700 + 7 * 190 + 900,
  }),
};

const circlesPiece: Piece = {
  draw: circles,
  play({ notes, rings = [] }) {
    const group = from(0, rings[0].from);
    const beats = group.map((note, index) =>
      hit(index * 70, note, notes[note].step, 1),
    );
    let at = 1000;
    [
      { degrees: 360, higher: 0 },
      { degrees: -360, higher: 3 },
      { degrees: 360, higher: -3 },
    ].forEach(({ degrees, higher }, ring) => {
      const { from: first, to } = rings[ring];
      beats.push({ at, turn: { ring, degrees } });
      from(first, to - first).forEach((note, index) =>
        beats.push(
          hit(
            at + index * 230,
            note,
            [4, 6, 2, 5, 3, 7, 2, 5, 3, 6][index] - higher,
            0.7,
          ),
        ),
      );
      at += 2700;
    });
    const last = rings[rings.length - 1].to;
    // A phone has no room for the notes that report back: the first ones do.
    const back = last < notes.length ? from(last, 3) : group.slice(0, 3);
    back.forEach((note, index) => {
      beats.push(hit(at, note, 6 - index * 2, 1.6));
      at += 260;
    });
    return { beats, end: at + 1300 };
  },
};

const votes = from(0, VOTES.yes + VOTES.no);

const votingPiece: Piece = {
  draw: voting,
  start: {
    moves: Object.fromEntries(votes.map((note) => [note, 4])),
    white: votes,
  },
  play({ notes }) {
    const order = [0, 1, 8, 2, 3, 9, 4, 5, 10, 6, 11, 7];
    const at = (index: number) => 600 + index * 230;
    const count = at(order.length) + 250;
    return {
      beats: [
        ...order.map((note, index) => {
          const { step } = notes[note];
          return {
            ...hit(at(index), note, step, 0.6),
            moves: { [note]: step },
            fill: [note],
          };
        }),
        {
          at: count,
          light: from(0, VOTES.yes),
          lasts: 400,
          tones: [1, 4, 6].map((step) => [frequencyOf(step), 2] as const),
        },
      ],
      end: count + 1650,
    };
  },
};

const rotationPiece: Piece = {
  draw: rotation,
  play: ({ notes }) => ({
    beats: notes.map(({ step }, note) => hit(note * 230, note, step)),
    end: notes.length * 230 + 900,
  }),
};

const HERTZ: Record<Pitch, number> = {
  D: 293.66,
  E: 329.63,
  G: 392,
  A: 440,
  B: 493.88,
  "high D": 587.33,
};

const newBritainPiece: Piece = {
  draw: newBritain,
  play() {
    let at = 0;
    const beats = VERSE_NOTES.map(([pitch, length], note): Beat => {
      const held = length * 235;
      const beat = {
        at,
        light: [note],
        lasts: Math.min(held - 30, 420),
        tones: [[HERTZ[pitch], held / 1000 + 0.35]] as const,
      };
      at += held;
      return beat;
    });
    return { beats, end: at + 600 };
  },
};

export const PIECES = {
  consensus: consensusPiece,
  consent: consentPiece,
  "do-ocracy": doOcracyPiece,
  circles: circlesPiece,
  voting: votingPiece,
  rotation: rotationPiece,
  "new-britain": newBritainPiece,
} satisfies Record<string, Piece>;

export type PieceName = keyof typeof PIECES;

export const litFor = ({ lasts = LIT }: Beat) => lasts;

/** A new order for the four shapes, never the one they had. */
export function drawLots(
  shapes: readonly Shape[],
  random = Math.random,
): readonly Shape[] {
  const next = [...shapes];
  for (let left = next.length - 1; left > 0; left--) {
    const pick = Math.floor(random() * (left + 1));
    [next[left], next[pick]] = [next[pick], next[left]];
  }
  return next.join() === shapes.join() ? [...next.slice(1), next[0]] : next;
}
