"use client";

import { memo, useId } from "react";
import {
  COMMUNITY_MARK_LETTER_SIZE,
  COMMUNITY_MARK_SIZE,
  communityMark,
} from "../../../../lib/create/communityMark";

interface CommunityMarkProps {
  /** The community's name. */
  name: string;
  className?: string;
}

/**
 * Figma: "Community mark" (27159:1130). Stands for a community with no logo.
 * It takes the color of the text around it, and the letter is a hole.
 */
const CommunityMark = memo<CommunityMarkProps>(({ name, className = "" }) => {
  // React's id has characters `url(#…)` cannot hold.
  const maskId = `mark${useId().replace(/\W/g, "")}`;
  const { shape, letter, baseline } = communityMark(name);

  return (
    <svg
      viewBox={`0 0 ${COMMUNITY_MARK_SIZE} ${COMMUNITY_MARK_SIZE}`}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {letter ? (
        <mask id={maskId}>
          <rect
            width={COMMUNITY_MARK_SIZE}
            height={COMMUNITY_MARK_SIZE}
            fill="white"
          />
          <text
            x={COMMUNITY_MARK_SIZE / 2}
            y={baseline}
            textAnchor="middle"
            fontSize={COMMUNITY_MARK_LETTER_SIZE}
            className="font-inter font-bold"
            fill="black"
          >
            {letter}
          </text>
        </mask>
      ) : null}
      <path
        d={shape}
        fill="currentColor"
        mask={letter ? `url(#${maskId})` : undefined}
      />
    </svg>
  );
});

CommunityMark.displayName = "CommunityMark";

export default CommunityMark;
