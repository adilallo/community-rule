"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { printPart } from "../../../../../lib/printPart";
import { FOCUS } from "../../_components/focus";
import { useKept } from "../../_components/useKept";
import {
  THE_NINE,
  addPerson,
  areJoined,
  board as kept,
  joinOrPart,
  movePerson,
  removePerson,
  routesOf,
  type Board,
  type Person,
} from "./board";
import { chipSize, pinsOf, wiresOf } from "./wires";

const STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-0.02, 0],
  ArrowRight: [0.02, 0],
  ArrowUp: [0, -0.03],
  ArrowDown: [0, 0.03],
};
/** A finger never holds quite still, so a shorter way is still a press. */
const DRAG_FROM = 6;
/** What fits between the margins of a sheet of paper, in pixels. */
const PAPER = 690;

const BUTTON = `h-12 cursor-pointer border-2 border-[#121212] px-3 font-semibold -outline-offset-6! enabled:hover:bg-[#121212] enabled:hover:text-[#deded8] disabled:cursor-default disabled:border-dashed max-md:flex-auto md:px-[18px] large-text:h-auto large-text:min-h-12 large-text:py-2 ${FOCUS}`;

interface PeopleMapLabels {
  hint: string;
  initials: string;
  add: string;
  away: string;
  back: string;
  remove: string;
  clear: string;
  nine: string;
  print: string;
}

interface Drag {
  id: number;
  pointer: [number, number];
  start: Pick<Person, "x" | "y">;
  at: Pick<Person, "x" | "y"> | null;
}

/** Figma: "007" fig. 2 (26404:391858). A board of people, and who talks to whom. */
export default function PeopleMap({
  id: anchor,
  alt,
  labels,
  children,
}: {
  id: string;
  alt: string;
  labels: PeopleMapLabels;
  /** The caption. */
  children: ReactNode;
}) {
  const t = useTranslation("pages.blogPost.peopleMap");
  const { value } = useKept(kept);
  const [picked, setPicked] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [said, setSaid] = useState("");
  const [initials, setInitials] = useState("");
  const [field, setField] = useState<{ width: number; height: number }>();
  const figure = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const element = fieldRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      setField({ width: element.clientWidth, height: element.clientHeight }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const now = useMemo<Board>(() => {
    const place = drag?.at;
    return place ? movePerson(value, drag.id, () => place) : value;
  }, [value, drag]);
  const routes = useMemo(() => routesOf(now), [now]);
  const narrow = !!field && field.width < 640;
  const wires = useMemo(
    () => (field ? wiresOf(now, routes, field, narrow) : []),
    [now, routes, field, narrow],
  );

  const nameOf = (id: number) =>
    now.people.find((person) => person.id === id)?.name ?? "";
  // Another tab may have removed the person this one had picked.
  const chosen = now.people.some(({ id }) => id === picked) ? picked : null;

  const say = (key: string, words: Record<string, string>) =>
    setSaid(
      Object.entries(words).reduce(
        (text, [name, word]) => text.replace(`{${name}}`, () => word),
        t(key),
      ),
    );

  const letGo = () => {
    setPicked(null);
    setSaid("");
  };

  const pick = (event: MouseEvent, id: number) => {
    // A drag ends in a click too. A press of a key has no `detail`.
    if (dragged.current && event.detail > 0) return;
    if (chosen === null) {
      setPicked(id);
      say("picked", { name: nameOf(id) });
    } else if (chosen === id) {
      letGo();
    } else {
      say(areJoined(value, chosen, id) ? "parted" : "joined", {
        one: nameOf(chosen),
        other: nameOf(id),
      });
      kept.update((board) => joinOrPart(board, chosen, id));
      setPicked(null);
    }
  };

  const remove = (id: number) => {
    const name = nameOf(id);
    flushSync(() => {
      kept.update((board) => removePerson(board, id));
      setPicked(null);
      say("removed", { name });
    });
    // What had the focus is gone or off now.
    (
      fieldRef.current?.querySelector<HTMLElement>("button") ?? input.current
    )?.focus();
  };

  const onChipKey = (event: KeyboardEvent, focused: number) => {
    const id = chosen ?? focused;
    const step = STEPS[event.key];
    if (step) {
      event.preventDefault();
      kept.update((board) =>
        movePerson(board, id, ({ x, y }) => ({
          x: x + step[0],
          y: y + step[1],
        })),
      );
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      remove(id);
    }
  };

  const onPointerDown = (event: PointerEvent, { id, x, y }: Person) => {
    if (event.button !== 0) return;
    dragged.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      id,
      pointer: [event.clientX, event.clientY],
      start: { x, y },
      at: null,
    });
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!drag || !field) return;
    const across = event.clientX - drag.pointer[0];
    const down = event.clientY - drag.pointer[1];
    if (!drag.at && Math.hypot(across, down) < DRAG_FROM) return;
    dragged.current = true;
    setDrag({
      ...drag,
      at: {
        x: drag.start.x + across / field.width,
        y: drag.start.y + down / field.height,
      },
    });
  };

  const drop = () => {
    const place = drag?.at;
    if (place) kept.update((board) => movePerson(board, drag.id, () => place));
    setDrag(null);
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    let name = "";
    kept.update((board) => {
      const next = addPerson(board, initials);
      name = next.people[next.people.length - 1].name;
      return next;
    });
    setInitials("");
    say("added", { name });
  };

  const sendAway = () => {
    if (chosen === null) return;
    const name = nameOf(chosen);
    const away = value.away === chosen ? null : chosen;
    kept.update((board) => ({ ...board, away }));
    if (away === null) {
      say("back", { name });
    } else {
      const { cutOff } = routesOf({ ...value, away });
      say("away", { name, count: String(cutOff.length) });
    }
  };

  const stateOf = ({ id }: Person) => {
    const others = now.lines
      .filter((line) => line.includes(id))
      .map(([a, b]) => nameOf(a === id ? b : a));
    return [
      now.away === id && t("isAway"),
      routes.cutOff.includes(id) && t("isCutOff"),
      routes.busiest.includes(id) && t("isBusy"),
      others.length
        ? t("isJoined").replace("{names}", () => others.join(", "))
        : t("isAlone"),
    ]
      .filter(Boolean)
      .join(", ");
  };

  return (
    <figure
      ref={figure}
      id={anchor}
      onKeyDown={(event) => {
        if (event.key === "Escape") letGo();
      }}
      className="mt-11 font-[family-name:var(--font-archivo)] md:mt-16 lg:col-span-full lg:mt-20"
    >
      <p className="mb-5 text-[17px] leading-[25px] font-medium print:hidden">
        {labels.hint}
      </p>
      {/* Paper is narrower than the board, so it prints at its size on the
          screen, made smaller as a whole. */}
      <div
        ref={fieldRef}
        role="group"
        aria-label={alt}
        style={
          field &&
          ({
            "--across": `${field.width + 4}px`,
            "--down": `${field.height + 4}px`,
            "--shrink": Math.min(1, PAPER / field.width),
          } as CSSProperties)
        }
        className="@container relative h-[560px] touch-pan-y overflow-hidden border-2 md:h-[680px] print:h-(--down) print:w-(--across) print:[zoom:var(--shrink)]"
      >
        {field ? (
          <svg
            viewBox={`0 0 ${field.width} ${field.height}`}
            aria-hidden="true"
            className="absolute inset-0 size-full"
          >
            <g className="fill-none [stroke-linejoin:round]">
              {wires.map(({ key, path, width, busy, away }) => (
                <path
                  key={key}
                  d={path}
                  strokeWidth={width}
                  strokeDasharray={away ? "3 8" : undefined}
                  className={busy ? "stroke-[#c94355]" : "stroke-[#121212]"}
                />
              ))}
            </g>
            {now.people.map((person) => (
              <path
                key={person.id}
                d={pinsOf(person, chipSize(now, routes, person, narrow), field)}
                className={
                  routes.busiest.includes(person.id)
                    ? "fill-[#c94355]"
                    : "fill-[#121212]"
                }
              />
            ))}
          </svg>
        ) : null}
        {now.people.map((person) => {
          const { id, name, x, y } = person;
          const wide = chipSize(now, routes, person, false);
          const small = chipSize(now, routes, person, true);
          const isOut = now.away === id || routes.cutOff.includes(id);
          const isBusy = routes.busiest.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={chosen === id}
              aria-label={`${name}, ${stateOf(person)}`}
              onClick={(event) => pick(event, id)}
              onKeyDown={(event) => onChipKey(event, id)}
              onPointerDown={(event) => onPointerDown(event, person)}
              onPointerMove={onPointerMove}
              onPointerUp={drop}
              onPointerCancel={drop}
              style={
                {
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  "--w": `${wide.width}px`,
                  "--h": `${wide.height}px`,
                  "--w-small": `${small.width}px`,
                  "--h-small": `${small.height}px`,
                } as CSSProperties
              }
              className={`absolute flex h-[calc(2*var(--h-small))] w-[calc(2*var(--w-small))] -translate-1/2 cursor-grab touch-none items-center justify-center border-2 text-[length:clamp(15px,calc(0.75*var(--h-small)),36px)] leading-none font-bold select-none @min-[640px]:h-[calc(2*var(--h))] @min-[640px]:w-[calc(2*var(--w))] @min-[640px]:text-[length:clamp(15px,calc(0.75*var(--h)),36px)] large-text:min-w-fit large-text:px-1 large-text:text-[length:clamp(12px,calc(0.5*var(--h-small)),18px)] @min-[640px]:large-text:text-[length:clamp(12px,calc(0.5*var(--h)),24px)] ${FOCUS} ${isOut ? "border-dashed" : ""} ${
                chosen === id
                  ? "border-[#121212] bg-[#121212] text-[#deded8] -outline-offset-6!"
                  : isBusy
                    ? "border-[#c94355] bg-[#c94355]"
                    : "border-[#121212] bg-[#deded8]"
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>
      <p
        role="status"
        className="mt-4 min-h-[25px] text-[17px] leading-[25px] font-medium print:hidden"
      >
        {said}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-[16px] leading-none print:hidden">
        <form
          onSubmit={add}
          className="flex items-center gap-3 max-md:flex-[1_1_100%] large-text:flex-wrap"
        >
          <label className="flex items-center gap-3 font-medium large-text:flex-wrap">
            {labels.initials}
            <input
              ref={input}
              value={initials}
              maxLength={4}
              autoComplete="off"
              onChange={(event) => setInitials(event.target.value)}
              className={`h-12 w-24 large-text:w-[6em] rounded-none border-2 border-[#121212] bg-transparent px-3 font-semibold ${FOCUS}`}
            />
          </label>
          <button type="submit" className={BUTTON}>
            {labels.add}
          </button>
        </form>
        <button
          type="button"
          disabled={chosen === null}
          onClick={sendAway}
          className={BUTTON}
        >
          {chosen !== null && chosen === now.away ? labels.back : labels.away}
        </button>
        <button
          type="button"
          disabled={chosen === null}
          onClick={() => {
            if (chosen !== null) remove(chosen);
          }}
          className={BUTTON}
        >
          {labels.remove}
        </button>
        <button
          type="button"
          onClick={() => {
            kept.update((board) => ({ ...board, lines: [] }));
            letGo();
          }}
          className={BUTTON}
        >
          {labels.clear}
        </button>
        <button
          type="button"
          onClick={() => {
            kept.update(() => THE_NINE);
            letGo();
          }}
          className={BUTTON}
        >
          {labels.nine}
        </button>
        <button
          type="button"
          onClick={() => {
            if (figure.current) printPart(figure.current);
          }}
          className={BUTTON}
        >
          {labels.print}
        </button>
      </div>
      {children}
    </figure>
  );
}
