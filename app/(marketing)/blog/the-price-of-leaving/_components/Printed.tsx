/** A line of a receipt, printed with one character from edge to edge. */
export function Printed({ character }: { character: "=" | "-" | "." }) {
  return (
    <span
      aria-hidden="true"
      className="block min-w-0 flex-1 overflow-hidden whitespace-nowrap"
    >
      {character.repeat(90)}
    </span>
  );
}

export function PrintedRow({ character }: { character: "=" | "-" }) {
  return (
    <tr aria-hidden="true">
      <td colSpan={2} className="leading-[1.1]">
        <Printed character={character} />
      </td>
    </tr>
  );
}
