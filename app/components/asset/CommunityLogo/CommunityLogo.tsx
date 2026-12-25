"use client";

import { memo, useState } from "react";
import CommunityMark from "../CommunityMark";

interface CommunityLogoProps {
  /** From `communityLogoUrl`. */
  src: string | null;
  /** The community's name. Its mark stands in for a logo that is missing. */
  name: string;
  alt?: string;
  className?: string;
}

/**
 * A community's uploaded logo, or its mark when there is none. It loads as a
 * plain image because the image optimizer sends no cookies, and a private
 * upload refuses a request without them. It blends into the Rule's color, so no
 * parent may have its own opacity, transform or z-index between the two.
 */
const CommunityLogo = memo<CommunityLogoProps>(
  ({ src, name, alt = "", className = "size-[72px]" }) => {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    if (!src || src === failedSrc) {
      return (
        <CommunityMark
          name={name}
          className={`text-[color:var(--color-content-invert-primary)] ${className}`}
        />
      );
    }

    return (
      // eslint-disable-next-line @next/next/no-img-element -- see above
      <img
        src={src}
        alt={alt}
        onError={() => setFailedSrc(src)}
        // On a server-rendered page the image can fail before React listens.
        ref={(image) => {
          if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
        }}
        className={`shrink-0 rounded-full object-cover mix-blend-luminosity ${className}`}
      />
    );
  },
);

CommunityLogo.displayName = "CommunityLogo";

export default CommunityLogo;
