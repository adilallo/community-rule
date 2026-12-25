import messages from "../../../../messages/en/index";

const { blank, blankDate } = messages.pages.blogPost.writeIn;

const LINE =
  "inline-block h-[1.1em] max-w-full border-b border-current align-[-0.27em]";

/**
 * A line to write on, on paper. A screen reader hears the word instead.
 * `className` sets the width; a date always has the same three lines.
 */
export function Blank({
  kind,
  className = "w-[9em]",
}: {
  kind?: "date";
  className?: string;
}) {
  if (kind === "date") {
    return (
      <>
        <span aria-hidden="true" className="whitespace-nowrap">
          <span className={`${LINE} w-[2em]`} /> /{" "}
          <span className={`${LINE} w-[2em]`} /> /{" "}
          <span className={`${LINE} w-[2.6em]`} />
        </span>
        <span className="sr-only">{blankDate}</span>
      </>
    );
  }

  return (
    <>
      <span aria-hidden="true" className={`${LINE} ${className}`} />
      <span className="sr-only">{blank}</span>
    </>
  );
}

export function WriteInLines({ count }: { count: number }) {
  return (
    <span className="block">
      <span className="sr-only">{blank}</span>
      {Array.from({ length: count }, (_, line) => (
        <span
          key={line}
          aria-hidden="true"
          className="block h-[2em] border-b border-current"
        />
      ))}
    </span>
  );
}

/** `rows` is a number of empty rows, or the heading of each row. */
export function WriteInTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: number | string[];
}) {
  const headings = Array.isArray(rows) ? rows : Array<null>(rows).fill(null);

  return (
    <table>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {headings.map((heading, row) => (
          <tr key={row}>
            {columns.map((column, cell) =>
              heading && cell === 0 ? (
                <th key={column} scope="row">
                  {heading}
                </th>
              ) : (
                <td key={column}>
                  <span className="sr-only">{blank}</span>
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
