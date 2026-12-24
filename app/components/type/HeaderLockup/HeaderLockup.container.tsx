"use client";

/**
 * Figma: "Type / HeaderLockup" (17860:41767)
 */

import { memo } from "react";
import HeaderLockupView from "./HeaderLockup.view";
import type { HeaderLockupProps } from "./HeaderLockup.types";

const HeaderLockupContainer = memo<HeaderLockupProps>(
  ({
    title,
    description,
    justification = "left",
    size = "L",
    palette = "default",
    titleId,
    className = "",
  }) => (
    <HeaderLockupView
      title={title}
      description={description}
      justification={justification}
      size={size}
      palette={palette}
      titleId={titleId}
      className={className}
    />
  ),
);

HeaderLockupContainer.displayName = "HeaderLockup";

export default HeaderLockupContainer;
