"use client";

import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import InputLabelView from "./InputLabel.view";
import type { InputLabelProps } from "./InputLabel.types";

/**
 * Figma: "Utility / Input Label" (19832:12274); canonical code under `type/`.
 * Form label with an optional asterisk, help icon and text on the right.
 */
const InputLabelContainer = memo<InputLabelProps>(
  ({
    label,
    hasHelpIcon = false,
    hasAsterisk = false,
    hasOptionalText = false,
    helperText,
    size = "s",
    palette = "default",
    tone = "secondary",
    htmlFor,
    id,
    className = "",
  }) => {
    const t = useTranslation("controlsChrome");

    return (
      <InputLabelView
        label={label}
        hasHelpIcon={hasHelpIcon}
        hasAsterisk={hasAsterisk}
        helperText={
          helperText || (hasOptionalText ? t("inputLabelOptional") : undefined)
        }
        size={size}
        palette={palette}
        tone={tone}
        htmlFor={htmlFor}
        id={id}
        className={className}
        helpIconAlt={t("helpIconAlt")}
      />
    );
  },
);

InputLabelContainer.displayName = "InputLabel";

export default InputLabelContainer;
