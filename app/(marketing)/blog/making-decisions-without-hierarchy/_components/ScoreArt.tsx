import { memo, type CSSProperties } from "react";
import { TURN } from "./beats";
import {
  BLACK,
  FILLS,
  SIZES,
  round,
  type Frame,
  type Note,
  type Score,
} from "./score";
import { CLEF, SHARP } from "./signs";

/** What the notes do while a piece plays. */
export interface Stage {
  lit: ReadonlySet<number>;
  /** The step a note stands on now, where it is not its own. */
  steps: Readonly<Record<number, number>>;
  /** Notes that are white until their turn. */
  white: ReadonlySet<number>;
  /** How far each ring has gone round, in degrees. */
  turns: Readonly<Record<number, number>>;
}

export const STILL: Stage = {
  lit: new Set(),
  steps: {},
  white: new Set(),
  turns: {},
};

function Head({
  note: { x, y, shape, size, outline, fill },
  white,
}: {
  note: Note;
  white: boolean;
}) {
  if (!shape) return null;
  const [width, height] = SIZES[shape].map((share) => (share * size) / 2);
  const paint = {
    fill: white ? "#fff" : (fill ?? FILLS[shape]),
    stroke: BLACK,
    strokeWidth: outline,
  };
  if (shape === "oval") {
    return (
      <ellipse
        cx={x}
        cy={y}
        rx={round(width)}
        ry={round(height)}
        transform={`rotate(-20 ${x} ${y})`}
        {...paint}
      />
    );
  }
  const corners = {
    triangle: [
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    square: [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ],
    diamond: [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ],
  }[shape];
  return (
    <polygon
      points={corners
        .map(([a, b]) => `${round(x + a * width)},${round(y + b * height)}`)
        .join(" ")}
      {...paint}
    />
  );
}

const NoteArt = memo(function NoteArt({
  note,
  step = note.step,
  lit,
  white,
}: {
  note: Note;
  step?: number;
  lit: boolean;
  white: boolean;
}) {
  const moved = step !== note.step;
  return (
    <g
      className="motion-progress"
      style={
        moved
          ? {
              transform: `translateY(${((step - note.step) * note.gap) / 2}px)`,
            }
          : undefined
      }
    >
      <g
        className={`motion-progress origin-center! [transform-box:fill-box] ${
          lit
            ? "scale-[1.35] motion-reduce:scale-100 motion-reduce:[&_*]:[stroke-width:3.5]"
            : ""
        }`}
      >
        {note.ledgers.length ? (
          <path
            d={note.ledgers.map(([a, b, c]) => `M${a} ${b}H${c}`).join("")}
            stroke={BLACK}
            strokeWidth={0.6}
            className={`motion-change ${moved ? "opacity-0" : ""}`}
          />
        ) : null}
        {note.stem ? (
          <path
            d={`M${note.stem[0]} ${note.stem[1]}L${note.stem[2]} ${note.stem[3]}`}
            stroke={BLACK}
            strokeWidth={note.stemWidth}
            strokeDasharray={note.dashed ? "7 5" : undefined}
          />
        ) : null}
        <Head note={note} white={white} />
      </g>
    </g>
  );
});

/** One drawing at the size of one Figma frame. It has no name of its own. */
export default function ScoreArt({
  score: { height, marks, notes, rings = [], signs = [], gap = 0 },
  frame,
  stage,
  id,
  className,
}: {
  score: Score;
  frame: Frame;
  stage: Stage;
  /** For the clef and the sharp, which are drawn once and used again. */
  id: string;
  className: string;
}) {
  const draw = (note: Note, index: number) => (
    <NoteArt
      key={index}
      note={note}
      step={stage.steps[index]}
      lit={stage.lit.has(index)}
      white={stage.white.has(index)}
    />
  );
  const inRing = (index: number) =>
    rings.some(({ from, to }) => index >= from && index < to);
  const scale = gap / 250;

  return (
    <svg
      viewBox={`0 0 ${frame} ${height}`}
      aria-hidden="true"
      className={`h-auto w-full ${className}`}
    >
      {marks.map(({ d, width, fill }, index) => (
        <path
          key={index}
          d={d}
          fill={width ? "none" : fill}
          stroke={width ? BLACK : undefined}
          strokeWidth={width}
        />
      ))}
      {signs.length ? (
        <defs>
          <path id={`${id}-clef`} d={CLEF} />
          <path id={`${id}-sharp`} d={SHARP} />
        </defs>
      ) : null}
      {signs.map(({ kind, x, y }, index) =>
        kind === "clef" || kind === "sharp" ? (
          <use
            key={index}
            href={`#${id}-${kind}`}
            transform={`translate(${x} ${y}) scale(${scale} ${-scale})`}
          />
        ) : (
          <text
            key={index}
            x={x}
            y={y}
            textAnchor="middle"
            fontSize={gap * 2.65}
            className="font-[family-name:var(--font-old-standard)] font-bold"
          >
            {kind}
          </text>
        ),
      )}
      {notes.map((note, index) => (inRing(index) ? null : draw(note, index)))}
      {rings.map(({ x, y, from, to }, ring) => (
        <g
          key={ring}
          style={{
            transformOrigin: `${x}px ${y}px`,
            // Only on the way there: a stop puts the ring back at once.
            ...(stage.turns[ring]
              ? ({
                  transform: `rotate(${stage.turns[ring]}deg)`,
                  "--turn": `${TURN}ms`,
                } as CSSProperties)
              : undefined),
          }}
          className={
            stage.turns[ring]
              ? "[transition:transform_var(--turn)_var(--ease-change)] motion-reduce:transform-none!"
              : undefined
          }
        >
          {notes.slice(from, to).map((note, index) => draw(note, from + index))}
        </g>
      ))}
    </svg>
  );
}
