import { useEffect, useState } from "react";
import { useAfterMotion } from "../../../hooks/useAfterMotion";
import { prefersReducedMotion } from "../../../../lib/motion";
import type { FooterLine } from "./CreateFlowFooter.types";

type ShownLine = FooterLine & { place: string };

/**
 * Keeps the old line a moment after the words change, then lets it fade out
 * while the new one fades in. In a new place the words change at once.
 */
export function useFooterLine(
  message: string | undefined,
  shortMessage: string | undefined,
  place: string,
): { line: FooterLine; leavingLine: FooterLine | null } {
  const [lines, setLines] = useState<{
    line: ShownLine;
    leavingLine: FooterLine | null;
  }>({
    line: { key: 0, message, shortMessage, place, fadesIn: false },
    leavingLine: null,
  });
  const waitThen = useAfterMotion();
  const fadeThen = useAfterMotion();
  const { line, leavingLine } = lines;

  const isShown =
    line.message === message && line.shortMessage === shortMessage;
  if (
    line.place !== place ||
    (!isShown && (line.message === undefined || message === undefined))
  ) {
    setLines({
      line: { key: line.key + 1, message, shortMessage, place, fadesIn: false },
      leavingLine: null,
    });
  }

  useEffect(() => {
    if (isShown) return;
    return waitThen("wait", () =>
      setLines(({ line: old }) => ({
        line: { key: old.key + 1, message, shortMessage, place, fadesIn: true },
        leavingLine: prefersReducedMotion() ? null : old,
      })),
    );
  }, [isShown, message, place, shortMessage, waitThen]);

  useEffect(() => {
    if (!leavingLine) return;
    return fadeThen("change", () =>
      setLines((last) => ({ ...last, leavingLine: null })),
    );
  }, [fadeThen, leavingLine]);

  return { line, leavingLine };
}
