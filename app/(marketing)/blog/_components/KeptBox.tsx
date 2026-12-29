"use client";

import { keptWords, withWord } from "../../../../lib/keptPart";
import { FOCUS } from "./focus";
import { useKept } from "./useKept";

/** A box to tick that stays ticked in this browser. It goes inside its label. */
export default function KeptBox({
  part: key,
  name,
  className = "",
}: {
  part: string;
  name: string;
  className?: string;
}) {
  const part = keptWords(key);
  const { value } = useKept(part);
  return (
    <input
      type="checkbox"
      checked={Boolean(value[name])}
      onChange={(event) => {
        const ticked = event.target.checked ? "1" : "";
        part.update((words) => withWord(words, name, ticked));
      }}
      className={`appearance-none ${FOCUS} ${className}`}
    />
  );
}
