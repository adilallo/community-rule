"use client";

import { memo, useId, forwardRef } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { SwitchView } from "./Switch.view";
import type { SwitchProps } from "./Switch.types";

/**
 * Figma: "Control / Switch Block" (5944:60858). On/off switch with an optional
 * label after it.
 */
const SwitchContainer = memo(
  forwardRef<HTMLButtonElement, SwitchProps>(
    ({ on = false, onChange, text, className = "", ...rest }, ref) => {
      const t = useTranslation("controlsChrome");
      const switchId = useId();

      return (
        <SwitchView
          ref={ref}
          switchId={switchId}
          on={on}
          text={text}
          className={className}
          switchAriaLabel={text ?? t("toggleSwitch")}
          onClick={onChange}
          {...rest}
        />
      );
    },
  ),
);

SwitchContainer.displayName = "Switch";

export default SwitchContainer;
