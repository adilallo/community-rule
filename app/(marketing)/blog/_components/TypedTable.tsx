"use client";

import { useTranslation } from "../../../contexts/MessagesContext";
import { TypedBox } from "./TypedField";

export interface TypedColumn {
  label: string;
  numeric?: boolean;
}

/**
 * A table to write in. The words of a cell are kept as `<name>-<row>-<column>`,
 * so a row or a column that moves takes the wrong words with it.
 */
export default function TypedTable({
  part,
  name,
  columns,
  rows,
  rowNames,
  rowClassName,
  cellClassName = "",
  textClassName = "",
}: {
  part: string;
  name: string;
  columns: TypedColumn[];
  rows: number;
  /** Shown before the first field of each row. */
  rowNames?: string[];
  rowClassName?: (_row: number) => string;
  cellClassName?: string;
  textClassName?: string;
}) {
  const t = useTranslation("pages.blogPost.writeIn");
  return (
    <table>
      <thead>
        <tr>
          {columns.map(({ label }) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }, (_, row) => (
          <tr
            key={row}
            className={`print:break-inside-avoid ${rowClassName?.(row) ?? ""}`}
          >
            {columns.map(({ label, numeric }, column) => (
              <td key={label}>
                <div className="flex min-w-0 flex-1 items-end gap-1.5 md:gap-3">
                  {column === 0 && rowNames && (
                    <b className="leading-7">{rowNames[row]}</b>
                  )}
                  <TypedBox
                    part={part}
                    name={`${name}-${row}-${column}`}
                    label={t("cell")
                      .replace("{column}", label)
                      .replace("{line}", rowNames?.[row] ?? String(row + 1))}
                    inputMode={numeric ? "decimal" : undefined}
                    className={`flex-1 ${cellClassName}`}
                    textClassName={textClassName}
                  />
                </div>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
