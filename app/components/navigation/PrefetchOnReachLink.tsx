"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

export type PrefetchOnReachLinkProps = Omit<
  ComponentProps<typeof Link>,
  "prefetch" | "onPointerEnter" | "onFocus"
>;

/**
 * For links into the create flow from pages outside it, and for Read the whole
 * Rule on Review. By default a link that is merely in view fetches its page, and
 * for these that is several hundred kilobytes. This one waits until a pointer,
 * finger or the focus is on it.
 */
export default function PrefetchOnReachLink(props: PrefetchOnReachLinkProps) {
  const [isReached, setIsReached] = useState(false);
  const reach = () => setIsReached(true);
  return (
    <Link
      {...props}
      prefetch={isReached ? null : false}
      onPointerEnter={reach}
      onFocus={reach}
    />
  );
}
