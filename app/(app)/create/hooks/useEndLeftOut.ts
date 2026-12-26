"use client";

import {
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

  const check = (
    { currentTarget: box }: SyntheticEvent<HTMLTextAreaElement>,
    added: string,
  ) => {
    const kept = box.value.length - (box.selectionEnd - box.selectionStart);
    // The box counts a line break as one character.
    const length = kept + added.replace(/\r\n/g, "\n").length;
    setRanOver(length > maxLength);
  };

  return {
    endLeftOut:
      ranOver &&
      maxLength === CREATE_FLOW_CARD_PART_MAX_CHARS &&
      value.length >= maxLength,
    boxProps: {
      onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) =>
        check(event, event.clipboardData.getData("text")),
      onBeforeInput: (event: InputEvent<HTMLTextAreaElement>) =>
        check(event, event.data ?? ""),
    },
  };
}
