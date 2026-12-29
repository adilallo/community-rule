"use client";

import { useTranslation } from "../../../../contexts/MessagesContext";
import { keptWords } from "../../../../../lib/keptPart";
import { writtenRows } from "../../_components/rows";
import { TypedBox } from "../../_components/TypedField";
import TypedTable, { type TypedColumn } from "../../_components/TypedTable";
import { useKept } from "../../_components/useKept";

const PART = "zine-009";
const part = keptWords(PART);

// The 320 and 768 frames have one row more than the 390 and 1280 frames.
const EXTRA = "min-[375px]:max-md:hidden lg:hidden";

export function PactLines({
  label,
  className,
  lineClassName,
  textClassName,
}: {
  label: string;
  className: string;
  lineClassName: string;
  textClassName: string;
}) {
  const t = useTranslation("pages.blogPost.writeIn");
  const { value } = useKept(part);
  const written = writtenRows(value, "pact");
  return (
    <ul className={className}>
      {Array.from({ length: 6 }, (_, line) => (
        <li key={line} className={line < Math.max(5, written) ? "" : EXTRA}>
          <TypedBox
            part={PART}
            name={`pact-${line}-0`}
            label={t("cell")
              .replace("{column}", label)
              .replace("{line}", String(line + 1))}
            className={lineClassName}
            textClassName={textClassName}
          />
        </li>
      ))}
    </ul>
  );
}

export function GroupsTable({
  columns,
  cellClassName,
  textClassName,
}: {
  columns: TypedColumn[];
  cellClassName: string;
  textClassName: string;
}) {
  const { value } = useKept(part);
  const written = writtenRows(value, "groups");
  return (
    <TypedTable
      part={PART}
      name="groups"
      columns={columns}
      rows={5}
      rowClassName={(row) => (row < Math.max(4, written) ? "" : EXTRA)}
      cellClassName={cellClassName}
      textClassName={textClassName}
    />
  );
}
