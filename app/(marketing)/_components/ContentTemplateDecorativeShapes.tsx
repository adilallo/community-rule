/**
 * Figma: Content page Template body ornaments (19003:23305).
 * Hidden below lg (1024), where the text fills the page and has no side
 * gutters. From lg, shapes sit in the gutters and the
 * page frame clips anything that bleeds past the viewport.
 *
 * - 19003:23575 / 19000:23008 — right
 * - 19003:23576 / 19000:23009 — left
 */
import { resolveArticleOrnamentPath } from "../../../lib/assetUtils";

const RIGHT_CLASS =
  "pointer-events-none absolute z-0 hidden aspect-square lg:block left-[87.19%] right-[-8.13%] top-[255px] lg2:left-[84.86%] lg2:right-[-9.28%]";
const LEFT_CLASS =
  "pointer-events-none absolute z-0 hidden aspect-square lg:block left-[-1.66%] right-[88.38%] top-[811px]";

export default function ContentTemplateDecorativeShapes({
  slug,
}: {
  slug?: string;
}) {
  const rightSrc = resolveArticleOrnamentPath(slug, "right");
  const leftSrc = resolveArticleOrnamentPath(slug, "left");

  return (
    <>
      <div
        aria-hidden
        className={RIGHT_CLASS}
        data-node-id="19003:23575"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={rightSrc}
          alt=""
          className="pointer-events-none size-full max-w-none object-contain"
        />
      </div>
      <div
        aria-hidden
        className={LEFT_CLASS}
        data-node-id="19003:23576"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={leftSrc}
          alt=""
          className="pointer-events-none size-full max-w-none object-contain"
        />
      </div>
    </>
  );
}
