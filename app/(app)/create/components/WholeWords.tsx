import { Fragment } from "react";

/**
 * A line may break after a hyphen, which leaves "Step-by-" on a line of its
 * own. A box moves to the next line in one piece, and still breaks inside when
 * it is wider than its row, as at 200 percent text.
 */
export function WholeWords({ text }: { text: string }) {
  return text.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="inline-block">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}
