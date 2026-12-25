import Link from "next/link";
import type { ReactNode } from "react";
import { zineHref, zinePdfHref, type ZineNumber } from "../../../../lib/zines";

/**
 * The title of another zine, in the type of the words around it. A zine that is
 * held back stays plain words, because its address opens an older article on
 * another subject.
 */
export default function ZineLink({
  number,
  className = "",
  children,
}: {
  number: ZineNumber;
  className?: string;
  children: ReactNode;
}) {
  if (!zinePdfHref(number)) return <>{children}</>;

  return (
    <Link
      href={zineHref(number)}
      prefetch={false}
      className={`rounded-[var(--radius-100)] underline decoration-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${className}`}
    >
      {children}
    </Link>
  );
}
