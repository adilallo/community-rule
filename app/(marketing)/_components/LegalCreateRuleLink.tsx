"use client";

import Link from "next/link";
import { useCreateRuleLink } from "../../hooks/useCreateRuleLink";

/** Create rule inside a sentence. It asks before a draft is deleted. */
export default function LegalCreateRuleLink({
  label,
  href,
  className,
}: {
  label: string;
  href: string;
  className: string;
}) {
  const { createRuleLink, draftQuestion } = useCreateRuleLink();
  return (
    <>
      <Link {...createRuleLink} href={href} className={className}>
        {label}
      </Link>
      {draftQuestion}
    </>
  );
}
