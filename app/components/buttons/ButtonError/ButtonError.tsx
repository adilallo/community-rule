"use client";

import { useEffect } from "react";
import { announceFailure } from "../../../../lib/announce";

export interface ButtonErrorProps {
  /**
   * What went wrong when the button was pressed, or `null`. Clear it before
   * the next try: the same words are then spoken again.
   */
  error: string | null;
  /** Point the button's `aria-describedby` here while there are words. */
  id?: string;
  className?: string;
}

/**
 * The red words beside a button on a page. They keep one line free, so nothing
 * moves when they come. A dialog has its own place for them: `error` on `Create`
 * and `Dialog`.
 */
export default function ButtonError({
  error,
  id,
  className = "",
}: ButtonErrorProps) {
  useEffect(() => {
    if (error) announceFailure(error);
  }, [error]);

  return (
    <div className={`min-h-4 ${className}`}>
      {error ? (
        <p
          id={id}
          className="motion-fade measure-x-small text-x-small-paragraph text-[var(--color-content-default-negative-primary)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
