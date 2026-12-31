"use client";

import { flushSync } from "react-dom";
import { keptWords, withWord } from "../../../../../lib/keptPart";
import PrintPart from "../../_components/PrintPart";
import { FOCUS } from "../../_components/focus";
import TypedTable, { type TypedColumn } from "../../_components/TypedTable";
import { writtenRows } from "../../_components/rows";
import { useKept } from "../../_components/useKept";

const PART = "zine-009";
const SHEET = "giving-sheet";
const ROWS = 8;
const PHONE_ROWS = 6;
const part = keptWords(PART);

const addedRows = (count = "") =>
  Math.min(Number.parseInt(count, 10) || 0, 200);

/** The sheet of dollars and hours, with a row more each time one is asked for. */
export default function Ledger({
  columns,
  className,
  buttonsClassName,
  buttonClassName,
  addLabel,
  printLabel,
}: {
  columns: TypedColumn[];
  className: string;
  buttonsClassName: string;
  buttonClassName: string;
  addLabel: string;
  printLabel: string;
}) {
  const { value } = useKept(part);
  const added = addedRows(value["ledger-added"]);
  const rows = ROWS + added;
  // A phone shows fewer empty rows, but never hides one that was written in.
  const phoneRows = Math.max(PHONE_ROWS + added, writtenRows(value, "ledger"));

  return (
    <>
      <div id={SHEET} className={className}>
        <TypedTable
          part={PART}
          name="ledger"
          columns={columns}
          rows={rows}
          rowClassName={(row) => (row < phoneRows ? "" : "max-md:hidden!")}
          cellClassName="min-h-[46px] md:min-h-11"
          textClassName="px-1.5 py-[11px] text-[16px] leading-6 md:px-3 md:py-2.5"
        />
      </div>
      <div className={buttonsClassName}>
        <button
          type="button"
          onClick={() => {
            flushSync(() =>
              part.update((words) =>
                withWord(
                  words,
                  "ledger-added",
                  String(addedRows(words["ledger-added"]) + 1),
                ),
              ),
            );
            const shown = [
              ...document.querySelectorAll(`#${SHEET} tbody tr`),
            ].filter((row) => row.getClientRects().length > 0);
            shown.at(-1)?.querySelector("textarea")?.focus();
          }}
          className={`print:hidden ${FOCUS} ${buttonClassName}`}
        >
          {addLabel}
        </button>
        <PrintPart target={SHEET} className={buttonClassName}>
          {printLabel}
        </PrintPart>
      </div>
    </>
  );
}
