"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type InputEvent,
  type SyntheticEvent,
} from "react";
import { CREATE_FLOW_CARD_PART_MAX_CHARS } from "../../../../lib/create/createFlowFieldLimits";

/**
 * Says when typing or pasting ran past the end of a text box. The box cuts the
 * rest off itself, through `maxLength`: cutting it in `onChange` would empty
 * the browser's own Undo. A box with a smaller limit stays quiet, because the
 * line names the 8,000 characters of a section.
 */
export function useEndLeftOut(value: string, maxLength: number) {
  const [ranOver, setRanOver] = useState(false);
  const isAtEndRef = useRef(false);
  const lineRef = useRef<HTMLParagraphElement>(null);
  const endLeftOut =
    ranOver &&
    maxLength === CREATE_FLOW_CARD_PART_MAX_CHARS &&
    value.length >= maxLength;

  // Firefox leaves the line under the fold. Someone who types in the middle
  // would lose their place to it.
  useEffect(() => {
    if (endLeftOut && isAtEndRef.current)
      lineRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [endLeftOut]);

  const check = (
    { currentTarget: box }: SyntheticEvent<HTMLTextAreaElement>,
    added: string,
  ) => {
    const kept = box.value.length - (box.selectionEnd - box.selectionStart);
    // The box counts a line break as one character.
    const length = kept + added.replace(/\r\n/g, "\n").length;
    isAtEndRef.current = box.selectionEnd === box.value.length;
    setRanOver(length > maxLength);
  };

  return {
    endLeftOut,
    lineRef,
    boxProps: {
      onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) =>
        check(event, event.clipboardData.getData("text")),
      onBeforeInput: (event: InputEvent<HTMLTextAreaElement>) =>
        check(event, event.data ?? ""),
    },
  };
}
