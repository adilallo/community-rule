"use client";

import Link from "../../../../components/navigation/Link";
import NumberedList from "../../../../components/type/NumberedList";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";

/**
 * Create Community — frame 1 (Figma [20094-16005](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=20094-16005)).
 * URL: /create/informational
 */
export function InformationalScreen() {
  const mdUp = useCreateFlowMdUp();
  const copy = useMessages().create.community.informational;

  const items = [
    {
      title: copy.steps["0"].title,
      description: copy.steps["0"].description,
    },
    {
      title: copy.steps["1"].title,
      description: copy.steps["1"].description,
    },
    {
      title: copy.steps["2"].title,
      description: copy.steps["2"].description,
    },
  ];

  return (
    <CreateFlowStepShell
      variant="centeredNarrow"
      contentTopBelowMd="space-1400"
    >
      <div
        className="flex w-full max-w-[760px] flex-col items-center gap-10"
      >
        <CreateFlowHeaderLockup
          title={copy.title}
          description={copy.description}
          justification="left"
        />
        <NumberedList items={items} size={mdUp ? "M" : "S"} />
        <div
          className="flex w-full flex-col items-start gap-3 border-t border-[var(--color-border-default-tertiary)] pt-6"
          data-figma-node="25849:15228"
        >
          <p className="w-full text-medium-paragraph text-[var(--color-content-default-tertiary)]">
            {copy.kitLine}
          </p>
          <Link
            href="/kit"
            target="_blank"
            rel="noopener noreferrer"
            variant="paragraph"
            type="primary"
            theme="dark"
            aria-label={copy.kitLinkAriaLabel}
          >
            {copy.kitLink}
          </Link>
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
