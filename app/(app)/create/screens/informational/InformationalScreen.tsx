"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "../../../../components/navigation/Link";
import NumberedList from "../../../../components/type/NumberedList";
import { useEnabledPages } from "../../../../contexts/EnabledPagesContext";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useAsyncConfirm } from "../../../../hooks/useAsyncConfirm";
import {
  answersVersion,
  createFlowStateHasAnswers,
  withoutAddress,
} from "../../../../../lib/create/finishedAnswers";
import { MAIN_CONTENT_ID } from "../../../../../lib/mainContent";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useShownAccountId } from "../../context/ShownAccountContext";
import type { CreateFlowState } from "../../types";
import { readAnonymousCreateFlowStateUntracked } from "../../utils/anonymousDraftStorage";
import { replaceBrowserDraft } from "../../utils/continueSavedDraft";
import { clearCardWordsOf } from "../../utils/openCardStorage";
import { prepareFreshCreateFlowEntrySync } from "../../utils/prepareFreshCreateFlowEntry";
import { readAccountDraft } from "../../utils/readAccountDraft";

function hasSameAnswers(
  a: CreateFlowState | null,
  b: CreateFlowState | null,
): boolean {
  return (
    answersVersion(withoutAddress(a)) === answersVersion(withoutAddress(b))
  );
}

/**
 * Create Community — frame 1 (Figma [20094-16005](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=20094-16005)),
 * and with a draft (Figma [29015-249097](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=29015-249097)).
 * URL: /create/informational
 */
export function InformationalScreen() {
  const messages = useMessages();
  const copy = messages.create.community.informational;
  const { keep, createRule } = messages.draftQuestion;
  const { kit } = useEnabledPages();
  const {
    state,
    clearState,
    draftRead,
    draftSource,
    isDraftRefused,
    loadAccountDraft,
  } = useCreateFlow();
  const { requestConfirm, confirmDialog } = useAsyncConfirm();

  // The draft reaches `state` only after the session has answered. Until then
  // the page would look like a new Rule.
  const [early, setEarly] = useState<CreateFlowState | null>(null);
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- before the first paint
    setEarly(readAnonymousCreateFlowStateUntracked());
  }, []);
  const shown = draftRead ? state : (early ?? state);
  const hasDraft = createFlowStateHasAnswers(shown);

  // The question can stay open while another tab changes the draft.
  const shownRef = useRef<CreateFlowState | null>(shown);
  useLayoutEffect(() => {
    shownRef.current = shown;
  });
  useLayoutEffect(
    () => () => {
      shownRef.current = null;
    },
    [],
  );

  const userId = useShownAccountId();
  const busyRef = useRef(false);
  const startedNewRef = useRef(false);
  const startNew = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      let account = await readAccountDraft(userId);
      await replaceBrowserDraft({
        onScreen: () => shownRef.current ?? {},
        losesDraft: () => true,
        ask: async () => {
          for (;;) {
            const agreed = await requestConfirm({
              title: createRule.title,
              description: createRule.description,
              proceedText: createRule.proceed,
              cancelText: keep,
              keepFirst: true,
            });
            if (!agreed) return false;
            // A login's save can end while the question is open. The draft is
            // deleted in one version only, so that one has to be the latest.
            const latest = await readAccountDraft(userId);
            if (!latest.ok) return true;
            const known = [shownRef.current, account.ok ? account.draft : null];
            account = latest;
            const isKnown = known.some(
              (draft) => draft && hasSameAnswers(draft, latest.draft),
            );
            if (!latest.draft || isKnown) return true;
          }
        },
        write: () => {
          // Gone on to the next step, with the draft they still see there.
          if (!shownRef.current) return false;
          startedNewRef.current = true;
          setEarly(null);
          clearState();
          // `replaceBrowserDraft` clears those of the draft in this browser.
          // Beside the edit of a finished Rule, others can wait for a draft in
          // the account, and that one stays when it could not be read.
          if (account.ok) clearCardWordsOf(undefined);
          prepareFreshCreateFlowEntrySync({
            accountDraft: account.ok ? account.draft : null,
            userId,
          });
          // Nobody agreed to lose a draft that could not be read, so show it.
          if (!account.ok) loadAccountDraft();
          return true;
        },
      });
    } finally {
      busyRef.current = false;
    }
  }, [clearState, createRule, keep, loadAccountDraft, requestConfirm, userId]);

  // The pressed link is gone with the draft, and focus with it.
  useEffect(() => {
    if (hasDraft || !startedNewRef.current) return;
    startedNewRef.current = false;
    const main = document.getElementById(MAIN_CONTENT_ID);
    main?.focus({ preventScroll: true });
    main?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
  }, [hasDraft]);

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
    <CreateFlowStepShell titleStart="highFromLg">
      <div className="page-measure flex flex-col items-center gap-[var(--space-800)]">
        <CreateFlowHeaderLockup
          title={(hasDraft && shown.title?.trim()) || copy.title}
          description={
            !hasDraft || isDraftRefused
              ? copy.description
              : draftSource === "account"
                ? copy.draftInAccount
                : copy.draftInBrowser
          }
          justification="left"
          className="!pt-0 [&>p]:max-w-[534px]!"
        />
        <div
          className={`w-full ${
            hasDraft
              ? "md:[&_li:first-child_p]:max-w-[440px] lg:[&_li:first-child_p]:max-w-[384px]"
              : ""
          }`}
        >
          <NumberedList items={items} />
        </div>
        {hasDraft ? (
          <div
            className="flex w-full flex-col items-start gap-3 [--link-line:var(--text-small-paragraph--line-height)] [--link-text:var(--text-small-paragraph)] border-t border-[var(--color-border-default-tertiary)] pt-5 md:pt-6"
            data-figma-node="29015:249097"
          >
            <p className="w-full measure-medium text-medium-paragraph text-[var(--color-content-default-tertiary)]">
              {copy.startNewLine}
            </p>
            <Link
              onClick={() => void startNew()}
              variant="paragraph"
              type="primary"
              palette="inverse"
            >
              {copy.startNew}
            </Link>
          </div>
        ) : kit ? (
          <div
            className="flex w-full flex-col items-start gap-3 [--link-line:var(--text-small-paragraph--line-height)] [--link-text:var(--text-small-paragraph)] border-t border-[var(--color-border-default-tertiary)] pt-5 md:pt-6"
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
      {confirmDialog}
    </CreateFlowStepShell>
  );
}
