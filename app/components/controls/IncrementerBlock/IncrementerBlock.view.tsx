"use client";

import { memo } from "react";
import Incrementer from "../Incrementer";
import InputLabel from "../../type/InputLabel";
import type { IncrementerBlockViewProps } from "./IncrementerBlock.types";

function IncrementerBlockView({
  label,
  hasHelpIcon,
  helperText,
  hasAsterisk,
  labelSize,
  palette,
  blockClassName,
  state: _state,
  disabled,
  className,
  ...incrementerProps
}: IncrementerBlockViewProps) {
  return (
    <div
      className={`flex flex-col items-start gap-[var(--space-300)] py-[var(--space-200)] ${disabled ? "opacity-60" : ""} ${blockClassName}`.trim()}
      data-figma-node="19883:13283"
    >
      <InputLabel
        label={label}
        hasHelpIcon={hasHelpIcon}
        helperText={helperText}
        hasAsterisk={hasAsterisk}
        size={labelSize}
        palette={palette}
      />
      <Incrementer
        {...incrementerProps}
        disabled={disabled}
        className={className}
      />
    </div>
  );
}

IncrementerBlockView.displayName = "IncrementerBlockView";

export default memo(IncrementerBlockView);
