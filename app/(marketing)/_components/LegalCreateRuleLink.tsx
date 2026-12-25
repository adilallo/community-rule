"use client";

import Link from "next/link";
import { useCreateRuleLink } from "../../hooks/useCreateRuleLink";

/** Create rule inside a sentence. It asks before a draft is deleted. */
export default function LegalCreateRuleLink({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  const { createRuleLink, draftQuestion } = useCreateRuleLink();
  return (
    <>
      <Link {...createRuleLink} className={className}>
        {label}
      </Link>
      {draftQuestion}
    </>
  );
}
