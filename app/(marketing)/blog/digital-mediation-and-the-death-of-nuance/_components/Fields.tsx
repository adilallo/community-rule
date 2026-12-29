import { FOCUS } from "../../_components/focus";
import { MONO } from "./styles";

/*
 * Nothing written on this page may be stored. `autoComplete="off"` also stops
 * the browser from bringing the words back after a reload.
 */

/** One line to write on. `label` is only for a line without words of its own. */
export function Line({
  label,
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <input
      type="text"
      autoComplete="off"
      aria-label={label}
      className={`min-w-0 rounded-none border-current bg-transparent font-normal tracking-normal text-inherit [color-scheme:light] ${MONO} ${FOCUS} ${className}`}
    />
  );
}

/** A box to tick, inside its label. */
export function Tick() {
  return (
    <input
      type="checkbox"
      autoComplete="off"
      className={`size-6 shrink-0 appearance-none rounded-none border border-current bg-white [print-color-adjust:exact] checked:bg-[linear-gradient(45deg,transparent_44%,#111_44%_56%,transparent_56%),linear-gradient(-45deg,transparent_44%,#111_44%_56%,transparent_56%)] forced-colors:appearance-auto ${FOCUS}`}
    />
  );
}
