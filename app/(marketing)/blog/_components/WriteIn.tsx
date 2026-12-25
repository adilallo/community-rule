import messages from "../../../../messages/en/index";

const { blank, blankDate } = messages.pages.blogPost.writeIn;

/** A line to write on, on paper. A screen reader hears the word instead. */
export function Blank({ kind }: { kind?: "date" }) {
  return (
    <>
      <span
        aria-hidden="true"
        className={`inline-block max-w-full border-b border-current align-baseline ${
          kind === "date" ? "w-[6em]" : "w-[9em]"
        }`}
      />
      <span className="sr-only">{kind === "date" ? blankDate : blank}</span>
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
