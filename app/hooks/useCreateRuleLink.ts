import { useCallback, useRef, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useMessages } from "../contexts/MessagesContext";
import { isPlainClick } from "../../lib/isPlainClick";
import {
  createRuleEntryPath,
  hasBrowserCreateFlowDraft,
} from "../(app)/create/utils/createRuleEntry";
import { prepareFreshCreateFlowEntrySync } from "../(app)/create/utils/prepareFreshCreateFlowEntry";
import { readAccountDraft } from "../(app)/create/utils/readAccountDraft";
import { useAsyncConfirm } from "./useAsyncConfirm";

/**
 * Link props for a **Create rule** control. The link works before the page's
 * scripts run and starts at the first step; once they have, a plain click asks
 * before a draft is deleted, whether this browser or the account holds it.
 *
 * @returns `createRuleLink`, the `href` and `onClick` for a `Button`;
 * `openCreateRule`, the same for a control that cannot be a link; and
 * `draftQuestion`, the dialog to render beside either
 *
 * @example
 * ```tsx
 * const { createRuleLink, draftQuestion } = useCreateRuleLink();
 * return (
 *   <>
 *     <Button {...createRuleLink}>{label}</Button>
 *     {draftQuestion}
 *   </>
 * );
 * ```
 */
export function useCreateRuleLink(): {
  createRuleLink: { href: string; onClick: (event: MouseEvent) => void };
  openCreateRule: () => void;
  draftQuestion: ReactNode;
} {
  const router = useRouter();
  const { keep, createRule } = useMessages().draftQuestion;
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const busyRef = useRef(false);

  const askThenOpen = useCallback(async () => {
    const account = await readAccountDraft();
    const accountDraft = account.ok ? account.draft : null;

    // An account draft that could not be read is not asked about. It stays,
    // and the create flow loads it or says that it could not.
    if (accountDraft || hasBrowserCreateFlowDraft()) {
      const startsNew = await requestConfirm({
        title: createRule.title,
        description: createRule.description,
        proceedText: createRule.proceed,
        cancelText: keep,
        keepFirst: true,
      });
      if (!startsNew) return;
      prepareFreshCreateFlowEntrySync({ accountDraft });
    }
    router.push(createRuleEntryPath());
  }, [createRule, keep, requestConfirm, router]);

  const openCreateRule = useCallback(() => {
    if (busyRef.current) return;
    busyRef.current = true;
    void askThenOpen().finally(() => {
      busyRef.current = false;
    });
  }, [askThenOpen]);

  const onClick = useCallback(
    (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      openCreateRule();
    },
    [openCreateRule],
  );

  return {
    createRuleLink: { href: "/create", onClick },
    openCreateRule,
    draftQuestion: confirmDialog,
  };
}
