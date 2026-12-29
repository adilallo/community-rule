"use client";

import { Fragment } from "react";
import { keptWords, withWord } from "../../../../lib/keptPart";
import { useTranslation } from "../../../contexts/MessagesContext";
import { FOCUS } from "./focus";
import { useKept } from "./useKept";

const FIELD = `rounded-none bg-transparent text-inherit [color-scheme:light] caret-current ${FOCUS}`;

/** A field needs a name: words of its own, the id of its label, or an id for one. */
type FieldName =
  | { label: string; labelId?: never; id?: string }
  | { label?: never; labelId: string; id?: string }
  | { label?: never; labelId?: never; id: string };

/**
 * A box to write in that grows with its text. The text is there twice, because
 * a print has other line breaks than the screen and a textarea keeps its height.
 * It breaks anywhere, or a long web address would widen the column around it.
 */
export function GrowingField({
  id,
  label,
  labelId,
  inputMode,
  value,
  onChange,
  className = "",
  textClassName = "",
}: FieldName & {
  inputMode?: "decimal";
  value: string;
  onChange: (_text: string) => void;
  className?: string;
  /** Padding goes here, so that both copies have it. */
  textClassName?: string;
}) {
  return (
    <span className={`relative block min-w-0 ${className}`}>
      <span
        aria-hidden="true"
        className={`invisible block wrap-anywhere whitespace-pre-wrap ${textClassName}`}
      >
        {`${value}\u200b`}
      </span>
      <textarea
        id={id}
        rows={1}
        autoComplete="off"
        inputMode={inputMode}
        value={value}
        aria-label={label}
        aria-labelledby={labelId}
        onChange={(event) => onChange(event.target.value)}
        className={`absolute inset-0 block size-full resize-none overflow-hidden ${FIELD} ${textClassName}`}
      />
    </span>
  );
}

/** A box to write in whose words stay in this browser. */
export function TypedBox({
  part: key,
  name,
  ...field
}: FieldName & {
  /** The part of the zine that one Clear button empties. */
  part: string;
  name: string;
  inputMode?: "decimal";
  className?: string;
  textClassName?: string;
}) {
  const part = keptWords(key);
  const { value } = useKept(part);
  return (
    <GrowingField
      {...field}
      value={value[name] ?? ""}
      onChange={(text) => part.update((words) => withWord(words, name, text))}
    />
  );
}

/** One line to write on inside a sentence. `className` sets how wide and high it is. */
export function TypedBlank({
  part: key,
  name,
  label,
  inputMode,
  className = "",
}: {
  part: string;
  name: string;
  label: string;
  inputMode?: "decimal" | "numeric";
  className?: string;
}) {
  const part = keptWords(key);
  const { value } = useKept(part);
  return (
    <input
      type="text"
      autoComplete="off"
      inputMode={inputMode}
      aria-label={label}
      value={value[name] ?? ""}
      onChange={({ target }) =>
        part.update((words) => withWord(words, name, target.value))
      }
      className={`max-w-full border-b-[1.5px] border-black px-1.5 align-baseline ${FIELD} ${className}`}
    />
  );
}

const DATE = [
  { unit: "month", width: "w-[2em]" },
  { unit: "day", width: "w-[2em]" },
  { unit: "year", width: "w-[2.6em]" },
];

/** Three lines for a date. */
export function TypedDate({
  label,
  name,
  className = "",
  ...field
}: {
  part: string;
  name: string;
  label: string;
  /** How high each line is. */
  className?: string;
}) {
  const t = useTranslation("pages.blogPost.writeIn");
  return (
    <span className="whitespace-nowrap">
      {DATE.map(({ unit, width }, index) => (
        <Fragment key={unit}>
          {index ? " / " : null}
          <TypedBlank
            {...field}
            name={`${name}-${unit}`}
            label={t(unit).replace("{label}", () => label)}
            inputMode="numeric"
            className={`${width} ${className}`}
          />
        </Fragment>
      ))}
    </span>
  );
}
