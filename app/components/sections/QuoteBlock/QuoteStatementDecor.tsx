"use client";

import { memo } from "react";
import {
  getAssetPath,
  quoteStatementShapePath,
} from "../../../../lib/assetUtils";
import { SVG_GRAIN_MULTIPLY_FILTER } from "../../../../lib/svgGrainFilter";

/**
 * Figma: Section / Quote, "Shapes" (21967:24623). Two `shape-quote.svg` at
 * their drawn size, centered on the card and cut off by it at every width.
 */
const QuoteStatementDecor = memo<{ className?: string }>(
  ({ className = "" }) => {
    const shape = (
      <span
        className="block size-[1034px] shrink-0 bg-contain bg-no-repeat"
        style={{
          backgroundImage: `url("${getAssetPath(quoteStatementShapePath())}")`,
        }}
      />
    );

    return (
      <div
        className={`pointer-events-none absolute top-0 left-1/2 z-0 flex w-[2122px] -translate-x-1/2 justify-between select-none ${className}`.trim()}
        aria-hidden
        style={{
          filter: SVG_GRAIN_MULTIPLY_FILTER,
          WebkitFilter: SVG_GRAIN_MULTIPLY_FILTER,
        }}
      >
        {shape}
        {shape}
      </div>
    );
  },
);

QuoteStatementDecor.displayName = "QuoteStatementDecor";

export default QuoteStatementDecor;
