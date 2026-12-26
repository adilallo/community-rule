"use client";

import { useEffect, useRef } from "react";
import { addLiveRegions } from "../../lib/announce";

/**
 * Where `announce` and `announceFailure` write. One pair is on the page from
 * the start. Each dialog has its own, because a screen reader may ignore
 * everything outside an open dialog.
 */
export default function LiveRegions() {
  const politeRef = useRef<HTMLDivElement>(null);
  const assertiveRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!politeRef.current || !assertiveRef.current) return;
    return addLiveRegions({
      polite: politeRef.current,
      assertive: assertiveRef.current,
    });
  }, []);

  return (
    <>
      <div ref={politeRef} aria-live="polite" className="sr-only" />
      <div ref={assertiveRef} aria-live="assertive" className="sr-only" />
    </>
  );
}
