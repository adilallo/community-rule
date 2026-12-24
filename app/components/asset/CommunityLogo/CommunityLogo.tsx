"use client";

import { memo, useState } from "react";

interface CommunityLogoProps {
  /** From `communityLogoUrl`. Nothing is drawn when it is null. */
  src: string | null;
  className?: string;
}

/**
 * A community's uploaded logo, beside its name. It loads as a plain image
 * because the image optimizer sends no cookies, and a private upload refuses
 * a request without them. It blends into the Rule's color, so no parent may
 * have its own opacity, transform or z-index between the two.
 */
const CommunityLogo = memo<CommunityLogoProps>(({ src, className = "" }) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || src === failedSrc) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- see above
    <img
      src={src}
      alt=""
      onError={() => setFailedSrc(src)}
      // On a server-rendered page the image can fail before React listens.
      ref={(image) => {
        if (image?.complete && image.naturalWidth === 0) setFailedSrc(src);
      }}
      className={`size-[72px] shrink-0 rounded-full object-cover mix-blend-luminosity ${className}`}
    />
  );
});

CommunityLogo.displayName = "CommunityLogo";

export default CommunityLogo;
