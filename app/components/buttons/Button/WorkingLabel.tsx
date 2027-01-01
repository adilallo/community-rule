"use client";

import { useEffect, useState } from "react";

/** A shorter wait is over before a new word could be read. */
const SHOW_AFTER_MS = 300;

interface WorkingLabelProps {
  label: React.ReactNode;
  workingLabel: string;
  working: boolean;
}

// Only the change of word fades. A color fade here would run after the button's own in Safari, and
// leave dark words on a dark button.
const WORD_CLASS =
  "col-start-1 row-start-1 motion-change [transition-property:opacity]";

/**
 * Both words share one place from the start, so the button is as wide as the
 * longer one and never changes size.
 */
export default function WorkingLabel({
  label,
  workingLabel,
  working,
}: WorkingLabelProps) {
  const [late, setLate] = useState(false);

  useEffect(() => {
    if (!working) return;
    const timer = window.setTimeout(() => setLate(true), SHOW_AFTER_MS);
    return () => {
      window.clearTimeout(timer);
      setLate(false);
    };
  }, [working]);

  const showWorking = working && late;

  return (
    <span className="grid justify-items-center">
      <span
        className={`${WORD_CLASS} ${showWorking ? "opacity-0" : ""}`}
        aria-hidden={showWorking || undefined}
      >
        {label}
      </span>
      <span
        className={`${WORD_CLASS} ${showWorking ? "" : "opacity-0"}`}
        aria-hidden={!showWorking || undefined}
      >
        {workingLabel}
      </span>
    </span>
  );
}
