"use client";

import { useState } from "react";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { keptWords, withWord } from "../../../../../lib/keptPart";
import { FOCUS } from "../../_components/focus";
import { useKept } from "../../_components/useKept";
import { stitch } from "./ringArt";

const MARKS = 10;
const MARK = stitch((x, y) => [4.4 + x * 24, 4 + y * 22]);

const page = keptWords("zine-003");

const nameOf = (index: number) => `mark-${index + 1}`;

/** Ten boxes for every word. A press on the word or an empty box fills one. */
export default function ListenFor({
  words,
  className = "",
}: {
  words: string[];
  className?: string;
}) {
  const t = useTranslation("pages.blogPost.listenFor");
  const { value } = useKept(page);
  // Only a press is read out, not the marks that come back with the page.
  const [said, setSaid] = useState("");

  const countText = (count: number) =>
    t("count")
      .replace("{count}", String(count))
      .replace("{most}", String(MARKS));

  const add = (index: number, more: number) => {
    const name = nameOf(index);
    page.update((typed) => {
      const count = countOf(typed[name]) + more;
      const next = Math.min(MARKS, Math.max(0, count));
      return withWord(typed, name, next ? String(next) : "");
    });
    const count = countOf(page.getSnapshot().value[name]);
    setSaid(`${words[index]}, ${countText(count)}`);
  };

  return (
    <>
      <p id="listen-for-help" className="sr-only">
        {t("help")}
      </p>
      <p role="status" className="sr-only">
        {said}
      </p>
      <ul className={className}>
        {words.map((word, index) => {
          const count = countOf(value[nameOf(index)]);
          return (
            <li key={word}>
              <button
                type="button"
                aria-describedby="listen-for-help"
                onClick={(event) => {
                  const box = (event.target as Element).closest("[data-mark]");
                  const onMark =
                    box !== null &&
                    Number(box.getAttribute("data-mark")) < count;
                  add(index, onMark ? -1 : 1);
                }}
                onKeyDown={(event) => {
                  if (!["Backspace", "Delete", "-"].includes(event.key)) return;
                  event.preventDefault();
                  add(index, -1);
                }}
                className={`block w-full cursor-pointer py-[9px] text-left ${FOCUS}`}
              >
                {word}
                <span className="sr-only">, {countText(count)}</span>
                <span
                  aria-hidden="true"
                  className="mt-1.5 grid aspect-[330/34] grid-cols-10 divide-x-2 divide-current border-2 border-current md:max-lg:max-w-[460px]"
                >
                  {Array.from({ length: MARKS }, (_, box) => (
                    <span key={box} data-mark={box} className="min-h-0">
                      {box < count ? (
                        <svg
                          viewBox="0 0 32.8 32"
                          focusable="false"
                          className="size-full fill-[#ff5e1f] print:[print-color-adjust:exact]"
                        >
                          <path d={MARK} />
                        </svg>
                      ) : null}
                    </span>
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function countOf(stored: string | undefined): number {
  const count = Number(stored);
  return Number.isInteger(count) ? Math.min(MARKS, Math.max(0, count)) : 0;
}
