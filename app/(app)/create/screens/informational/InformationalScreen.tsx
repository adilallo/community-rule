"use client";

import Link from "../../../../components/navigation/Link";
import NumberedList from "../../../../components/type/NumberedList";
import { useEnabledPages } from "../../../../contexts/EnabledPagesContext";
import { useMessages } from "../../../../contexts/MessagesContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";

/**
 * Create Community — frame 1 (Figma [20094-16005](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=20094-16005)).
 * URL: /create/informational
 */
export function InformationalScreen() {
  const copy = useMessages().create.community.informational;
  const { kit } = useEnabledPages();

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
    <CreateFlowStepShell className="max-md:grow py-[var(--space-800)] md:my-auto">
      <div className="page-measure flex flex-col items-center max-md:grow gap-[var(--space-800)] md:gap-[var(--space-1000)]">
        <CreateFlowHeaderLockup
          title={copy.title}
          description={copy.description}
          justification="left"
          className="[&>p]:text-medium-paragraph [&>p]:max-w-[534px]!"
        />
        <div className="mt-auto w-full">
          <NumberedList items={items} />
        </div>
        {kit ? (
          <div
            className="flex w-full flex-col items-start gap-3 [--link-line:var(--text-medium-paragraph--line-height)] [--link-text:var(--text-medium-paragraph)] border-t border-[var(--color-border-default-tertiary)] pt-5 md:pt-6"
            data-figma-node="25849:15228"
          >
            <p className="w-full measure-medium text-medium-paragraph text-[var(--color-content-default-tertiary)]">
              {copy.kitLine}
            </p>
            <Link
              href="/kit"
              target="_blank"
              rel="noopener noreferrer"
              variant="paragraph"
              type="primary"
              palette="inverse"
              aria-label={copy.kitLinkAriaLabel}
            >
              {copy.kitLink}
            </Link>
          </div>
        ) : null}
      </div>
    </CreateFlowStepShell>
  );
}
