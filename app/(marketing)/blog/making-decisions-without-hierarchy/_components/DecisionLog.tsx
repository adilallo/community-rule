"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { keptWords } from "../../../../../lib/keptPart";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { writtenRows } from "../../_components/rows";
import { TypedBox } from "../../_components/TypedField";
import { useKept } from "../../_components/useKept";
import { OUTLINED } from "./buttons";

const PART = "zine-001";
const ROWS = 4;
const MOST_ROWS = 60;
const part = keptWords(PART);

/** Where each column stands on a phone, where a row is a card of two columns. */
const CARD = [
  "max-md:col-start-1",
  "max-md:col-span-2",
  "max-md:col-span-2",
  "",
  "",
  "max-md:col-start-1",
];

/**
 * Figma: "001" Keep a decision log (26404:382916, 29024:412627, 26404:384431).
 * One line for each decision, with a line more each time one is asked for.
 */
export default function DecisionLog({
  columns,
  add,
  className = "",
}: {
  columns: readonly string[];
  /** The words on the button. */
  add: string;
  className?: string;
}) {
  const t = useTranslation("pages.blogPost.writeIn");
  const { value } = useKept(part);
  const [asked, setAsked] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  const filled = Math.max(1, asked, writtenRows(value, "log"));
  const rows = Math.min(MOST_ROWS, Math.max(ROWS, filled));

  const shownRows = () =>
    [...(list.current?.children ?? [])].filter(
      (row) => row.getClientRects().length > 0,
    );

  return (
    <div className={className}>
      <ol ref={list}>
        {Array.from({ length: rows }, (_, row) => (
          <li
            key={row}
            // A phone and enlarged text show one empty card, but never hide one that was written in.
            className={`grid grid-cols-2 gap-x-4 border-b-2 border-black py-2.5 text-[17px] leading-6 md:grid-cols-[minmax(0,117fr)_minmax(0,279fr)_minmax(0,279fr)_minmax(0,175fr)_minmax(0,175fr)_minmax(0,128fr)] md:gap-x-0 md:border-b md:py-0 md:text-[18px] md:large-text:grid-cols-1 md:large-text:border-b-2 md:large-text:py-2.5 ${row < filled ? "" : "max-md:hidden large-text:hidden"}`}
          >
            {columns.map((column, index) => (
              <div
                key={column}
                className={`flex flex-col border-black max-md:pb-1 md:large-text:pb-1 md:not-first:border-l large-text:border-l-0! ${CARD[index]}`}
              >
                <label
                  htmlFor={`log-${row}-${index}`}
                  className={`text-[13px] leading-[18px] md:text-[14px] md:large-text:block md:large-text:border-b-0 md:large-text:p-0 ${
                    row
                      ? "md:hidden"
                      : `md:border-b-2 md:border-black md:pb-2 ${index ? "md:pl-2.5" : ""}`
                  }`}
                >
                  {column}
                </label>
                <TypedBox
                  part={PART}
                  id={`log-${row}-${index}`}
                  name={`log-${row}-${index}`}
                  label={t("cell")
                    .replace("{column}", column)
                    .replace("{line}", String(row + 1))}
                  className="min-h-9 grow border-black max-md:border-b md:min-h-14 md:large-text:min-h-9 md:large-text:border-b"
                  textClassName={`py-1 md:pt-3.5 md:pr-2.5 md:pb-1.5 md:large-text:px-0 md:large-text:py-1 ${index ? "md:pl-2.5" : ""}`}
                />
              </div>
            ))}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => {
          const next = Math.min(MOST_ROWS, shownRows().length + 1);
          flushSync(() => setAsked(next));
          shownRows()[next - 1]?.querySelector("textarea")?.focus();
        }}
        className={`mt-6 ${OUTLINED}`}
      >
        {add}
      </button>
    </div>
  );
}
