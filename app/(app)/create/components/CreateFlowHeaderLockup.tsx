"use client";

import HeaderLockup from "../../../components/type/HeaderLockup";
import type { HeaderLockupProps } from "../../../components/type/HeaderLockup/HeaderLockup.types";

export type CreateFlowHeaderLockupProps = Omit<HeaderLockupProps, "size"> & {
  /** Omit for `M` below `md` and `L` from there. */
  size?: HeaderLockupProps["size"];
};

/**
 * Create-flow HeaderLockup: **`L` at/above `md`**, `M` below unless `size` is passed explicitly.
 * The size comes from the stylesheet. Read from the window, a phone would paint the
 * large title first, and a centered step would keep the place of that taller title.
 * The line under the title stays 16 on 24 at every width, also with `md:lockup-l`.
 * Titles fill each line before they wrap. Where Figma breaks one sooner, its
 * words are held together with non-breaking spaces in `messages/`.
 * Left aligned only: centered text would lose its center to the measure.
 */
export function CreateFlowHeaderLockup({
  size,
  className = "",
  ...rest
}: CreateFlowHeaderLockupProps) {
  const line =
    size === "L"
      ? "[&>h1+*]:measure-large"
      : "[&>h1+*]:text-medium-paragraph! [&>h1+*]:measure-medium";
  return (
    <HeaderLockup
      {...rest}
      size={size ?? "M"}
      className={`${size ? "" : "md:lockup-l "}[&>h1]:text-wrap ${line} ${className}`.trim()}
    />
  );
}
