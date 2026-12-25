"use client";

import Link from "next/link";
import { useCreateRuleLink } from "../../hooks/useCreateRuleLink";

/** Create rule inside a sentence. */
export default function LegalCreateRuleLink({
  label,
  href,
  className,
}: {
  label: string;
  href: string;
  className: string;
}) {
  const { createRuleLink } = useCreateRuleLink();
  return (
    <Link {...createRuleLink} href={href} className={className}>
      {label}
    </Link>
  );
}
