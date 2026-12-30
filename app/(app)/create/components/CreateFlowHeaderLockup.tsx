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
 * The line under the title stays 16 on 24 at every width, also with `md:lockup-l`.
 * Titles fill each line before they wrap. Where Figma breaks one sooner, its
 * words are held together with non-breaking spaces in `messages/`.
 * Left aligned only: centered text would lose its center to the measure.
 */
export function CreateFlowHeaderLockup({
  size: sizeProp,
  className = "",
  ...rest
}: CreateFlowHeaderLockupProps) {
  const mdUp = useCreateFlowMdUp();
  const size = sizeProp ?? (mdUp ? "L" : "M");
  const line =
    sizeProp === "L"
      ? "[&>h1+*]:measure-large"
      : "[&>h1+*]:text-medium-paragraph! [&>h1+*]:measure-medium";
  return (
    <HeaderLockup
      {...rest}
      size={size}
      className={`[&>h1]:text-wrap ${line} ${className}`.trim()}
    />
  );
}
