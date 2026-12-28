"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { useMediaQuery } from "../../../../hooks/useMediaQuery";
import { FOCUS } from "../../_components/focus";
import { ringPaths, ringPeople, type RingFrame } from "./ringArt";

const WIDE: RingFrame = {
  width: 1280,
  height: 870,
  start: 17,
  fresh: 9,
  full: 48,
  narrow: false,
};
const TABLET: RingFrame = { ...WIDE, width: 768, height: 1152 };
const NARROW: RingFrame = {
  width: 390,
  height: 585,
  start: 11,
  fresh: 5,
  full: 26,
  narrow: true,
};
const SMALL: RingFrame = { ...NARROW, width: 320, height: 480 };

/**
 * Figma: "003" fig. 3 (26404:387416), and at 768 (29024:425090) and 320
 * (29024:427143). A press lets one more person in.
 */
export default function Ring({
  alt,
  drawing,
  children,
}: {
  alt: string;
  /** The ring as it starts, which needs no script. */
  drawing: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslation("pages.blogPost.ring");
  const isWide = useMediaQuery("lg");
  const isTablet = useMediaQuery("md");
  const isSmall = useMediaQuery("(max-width: 374px)");
  const frame = isWide ? WIDE : isTablet ? TABLET : isSmall ? SMALL : NARROW;
  const [pressed, setPressed] = useState(0);
  const [said, setSaid] = useState("");
  const most = frame.full - frame.start - frame.fresh;
  const added = Math.min(pressed, most);
  const paths = useMemo(
    () => (added ? ringPaths(ringPeople(frame, added), frame) : null),
    [added, frame],
  );

  const press = () => {
    const next = added === most ? 0 : added + 1;
    const count = frame.start + frame.fresh + next;
    setPressed(next);
    setSaid(
      t(next === most ? "full" : "people").replace("{count}", String(count)),
    );
  };

  return (
    <div className="relative grid place-items-center">
      {paths ? (
        <svg
          viewBox={`0 0 ${frame.width} ${frame.height}`}
          role="img"
          aria-label={alt}
          className="isolate block h-auto w-full"
        >
          <path d={paths.purple} className="fill-[#5b3f9e]" />
          <path d={paths.orange} className="fill-[#ff5e1f]" />
          <path d={paths.both} className="fill-[#ff5e1f] mix-blend-multiply" />
        </svg>
      ) : (
        drawing
      )}
      {children}
      <button
        type="button"
        aria-label={t(added === most ? "startOver" : "letIn")}
        onClick={press}
        className={`absolute inset-0 cursor-pointer -outline-offset-4! ${FOCUS}`}
      />
      <p role="status" className="sr-only">
        {said}
      </p>
    </div>
  );
}
