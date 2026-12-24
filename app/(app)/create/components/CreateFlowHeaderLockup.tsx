"use client";

import HeaderLockup from "../../../components/type/HeaderLockup";
import type { HeaderLockupProps } from "../../../components/type/HeaderLockup/HeaderLockup.types";
import { useCreateFlowMdUp } from "../hooks/useCreateFlowMdUp";

export type CreateFlowHeaderLockupProps = Omit<HeaderLockupProps, "size"> & {
  /** Omit for responsive `M` below `md`, `L` at/above `md` (matches `--breakpoint-md`). */
  size?: HeaderLockupProps["size"];
};

/**
 * Create-flow HeaderLockup: **`L` at/above `md`**, `M` below unless `size` is passed explicitly.
 * Left aligned only: centered text would lose its center to the measure.
 */
export function CreateFlowHeaderLockup({
  size: sizeProp,
  className = "",
  ...rest
}: CreateFlowHeaderLockupProps) {
  const mdUp = useCreateFlowMdUp();
  const size = sizeProp ?? (mdUp ? "L" : "M");
  const measure =
    size === "L" ? "[&>p]:measure-large" : "[&>p]:measure-medium";
  return (
    <HeaderLockup
      {...rest}
      size={size}
      className={`[&>h1]:text-balance ${measure} ${className}`.trim()}
    />
  );
}
