"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { FOCUS } from "../../_components/focus";
import ScoreArt, { STILL, type Stage } from "./ScoreArt";
import {
  PIECES,
  drawLots,
  litFor,
  type Beat,
  type Piece,
  type PieceName,
} from "./beats";
import { FIRST_TURN, FRAMES, type Frame, type Place } from "./score";
import { openSound } from "./sound";

const FROM = [0, 375, 640, 1024];
const frameNow = (): Frame =>
  FRAMES[FROM.filter((width) => window.innerWidth >= width).length - 1];

const SHOWN = [
  "min-[375px]:hidden",
  "hidden min-[375px]:max-md:block",
  "hidden md:max-lg:block",
  "hidden lg:block",
];

/** Four values, one for each frame, that the classes below choose from. */
const BANDS = {
  "--w":
    "[--w:var(--w0)] min-[375px]:[--w:var(--w1)] md:[--w:var(--w2)] lg:[--w:var(--w3)]",
  "--x":
    "[--x:var(--x0)] min-[375px]:[--x:var(--x1)] md:[--x:var(--x2)] lg:[--x:var(--x3)]",
  "--y":
    "[--y:var(--y0)] min-[375px]:[--y:var(--y1)] md:[--y:var(--y2)] lg:[--y:var(--y3)]",
};
const band = (name: keyof typeof BANDS, values: readonly number[]) =>
  Object.fromEntries(
    values.map((value, index) => [`${name}${index}`, value]),
  ) as CSSProperties;

const UNIT =
  "[--u:calc(100cqw/320)] min-[375px]:[--u:calc(100cqw/390)] md:[--u:calc(100cqw/768)] lg:[--u:calc(100cqw/1280)]";

/** Stops the piece that plays, on this drawing or another one. */
let stopLast = () => {};

const after = (stage: Stage, beat: Beat): Stage => ({
  lit: beat.light ? new Set([...stage.lit, ...beat.light]) : stage.lit,
  steps: beat.moves ? { ...stage.steps, ...beat.moves } : stage.steps,
  white: beat.fill
    ? new Set([...stage.white].filter((note) => !beat.fill?.includes(note)))
    : stage.white,
  turns: beat.turn
    ? { ...stage.turns, [beat.turn.ring]: beat.turn.degrees }
    : stage.turns,
});

const ALIGN = { center: "text-center", right: "text-right" };

function Label({ words, places }: { words: string; places: Place[] }) {
  const { align } = places[0];
  return (
    <span
      className={`absolute top-[calc(var(--y)*var(--u))] left-[calc(var(--x)*var(--u))] w-[calc(var(--w)*var(--u))] text-[length:calc(13*var(--u))] leading-[calc(16/13)] min-[375px]:text-[length:calc(14*var(--u))] min-[375px]:leading-[calc(17/14)] md:text-[length:calc(17*var(--u))] md:leading-[calc(21/17)] ${Object.values(BANDS).join(" ")} ${align ? ALIGN[align] : ""} large-text:static large-text:mt-2 large-text:block large-text:w-auto large-text:text-left large-text:mx-5 md:large-text:mx-8 lg:large-text:mx-10 lg2:large-text:mx-16`}
      style={{
        ...band(
          "--x",
          places.map(({ x }) => x),
        ),
        ...band(
          "--y",
          places.map(({ y }) => y),
        ),
        ...band(
          "--w",
          places.map(({ width }) => width),
        ),
      }}
    >
      {words}
    </span>
  );
}

/**
 * Figma: "001" (26404:382916). A drawing of notes, and a button that sounds it
 * out and lights each note in turn.
 */
export default function PlayedDrawing({
  name,
  alt,
  play,
  title,
  labels = [],
  className = "",
}: {
  name: PieceName;
  alt: string;
  /** The word on the button. */
  play: string;
  /** What the button plays, for those who cannot see where it stands. */
  title: string;
  labels?: readonly string[];
  className?: string;
}) {
  const piece: Piece = PIECES[name];
  const id = useId();
  const [shapes, setShapes] = useState(FIRST_TURN);
  const [playing, setPlaying] = useState<Frame | null>(null);
  const [stage, setStage] = useState(STILL);
  const stop = useRef<(() => void) | null>(null);

  const scores = useMemo(
    () => FRAMES.map((frame) => piece.draw(frame, shapes)),
    [piece, shapes],
  );

  useEffect(() => () => stop.current?.(), []);

  const toggle = useCallback(() => {
    const wasPlaying = stop.current;
    stopLast();
    if (wasPlaying) return;

    const frame = frameNow();
    const sound = openSound();
    const order = name === "rotation" ? drawLots(shapes) : shapes;
    setShapes(order);
    const { beats, end } = piece.play(piece.draw(frame, order), frame);
    const timers = beats.flatMap((beat) => [
      setTimeout(() => {
        setStage((stage) => after(stage, beat));
        beat.tones?.forEach(([pitch, seconds]) => sound.tone(pitch, seconds));
      }, beat.at),
      ...(beat.light
        ? [
            setTimeout(
              () =>
                setStage((stage) => ({
                  ...stage,
                  lit: new Set(
                    [...stage.lit].filter(
                      (note) => !beat.light?.includes(note),
                    ),
                  ),
                })),
              beat.at + litFor(beat),
            ),
          ]
        : []),
    ]);
    // The drawing of another width has its notes in other places.
    const onResize = () => frameNow() !== frame && finish(true);
    const finish = (early: boolean) => {
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", onResize);
      if (early) sound.end();
      stop.current = null;
      stopLast = () => {};
      setPlaying(null);
      setStage(STILL);
    };
    timers.push(setTimeout(() => finish(false), end));
    window.addEventListener("resize", onResize);
    stopLast = stop.current = () => finish(true);
    setPlaying(frame);
    setStage({
      ...STILL,
      steps: piece.start?.moves ?? STILL.steps,
      white: new Set(piece.start?.white),
    });
  }, [name, piece, shapes]);

  return (
    <div className={`relative ${UNIT} ${className}`}>
      <div role="img" aria-label={alt}>
        {FRAMES.map((frame, index) => (
          <ScoreArt
            key={frame}
            id={`${id}${frame}`}
            score={scores[index]}
            frame={frame}
            stage={playing === frame ? stage : STILL}
            className={SHOWN[index]}
          />
        ))}
      </div>
      {labels.map((words, index) => (
        <Label
          key={index}
          words={words}
          places={scores.map(({ places }) => places[index])}
        />
      ))}
      <button
        type="button"
        aria-pressed={playing !== null}
        onClick={toggle}
        className={`absolute top-[calc(var(--y)*var(--u))] left-5 inline-flex min-h-11 cursor-pointer items-center justify-center gap-3 px-[18px] py-[9px] font-[family-name:var(--font-libre-caslon-condensed)] text-[22px] leading-6 -outline-offset-4! hover:bg-[#629800] hover:text-black md:left-8 lg:top-[calc(100%-6px)] lg:left-10 lg2:left-[max(4rem,calc(50cqw-36rem))] large-text:static large-text:mt-4 large-text:mx-5 md:large-text:mx-8 lg:large-text:mx-10 lg2:large-text:mx-16 print:hidden ${BANDS["--y"]} ${playing === null ? "bg-black text-white" : "bg-[#ffe800] text-black"} ${FOCUS}`}
        style={band(
          "--y",
          scores.map(({ button }) => button),
        )}
      >
        <svg
          viewBox="0 0 18 16"
          width="18"
          height="16"
          aria-hidden="true"
          fill="currentColor"
        >
          <path d="M18 0V16H0z" />
        </svg>
        {play}
        <span className="sr-only">{` ${title}`}</span>
      </button>
    </div>
  );
}
