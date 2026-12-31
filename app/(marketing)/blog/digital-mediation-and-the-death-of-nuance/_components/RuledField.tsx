"use client";

import { useState } from "react";
import { GrowingField } from "../../_components/TypedField";
import { MONO } from "./styles";

/** Ruled lines to write on. More appear with the text, and none of it is stored. */
export default function RuledField({
  lines,
  className,
  ...name
}: ({ label: string; id?: never } | { id: string; label?: never }) & {
  /** How high it is while it is empty; a line is 31px. */
  lines: string;
  className?: string;
}) {
  const [text, setText] = useState("");
  return (
    <GrowingField
      {...name}
      value={text}
      onChange={setText}
      className={className}
      textClassName={`bg-[repeating-linear-gradient(transparent_0_29px,currentColor_29px_30px,transparent_30px_31px)] large-text:bg-[repeating-linear-gradient(transparent_0_calc(1lh-2px),currentColor_calc(1lh-2px)_calc(1lh-1px),transparent_calc(1lh-1px)_1lh)] px-0.5 text-[18px] leading-[31px] tracking-normal [print-color-adjust:exact] ${lines} ${MONO}`}
    />
  );
}
