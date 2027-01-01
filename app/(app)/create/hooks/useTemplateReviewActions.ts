"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildAppliedTemplateCreateFlowState,
  communityAnswersFromState,
  sectionsFromTemplateBody,
} from "../../../../lib/create/applyTemplatePrefill";
import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import { loadTemplateReviewBySlug } from "../../../../lib/create/loadTemplateReviewBySlug";
import { mergeIntoAccountDraft } from "../../../../lib/create/mergeIntoAccountDraft";
import { templateChipCounts } from "../../../../lib/create/templatePath";
import messages from "../../../../messages/en/createFlow";
import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import type { CreateFlowContextValue, CreateFlowState } from "../types";
import { hasBrowserCreateFlowDraft } from "../utils/createRuleEntry";
import { createFlowStepPath } from "../utils/createFlowPaths";
import {
  clearCardWordsOf,
  clearCardWordsSavedFor,
} from "../utils/openCardStorage";
import { mayTouchCardWordsSavedFor } from "../utils/savedDraftWords";
import { latchTemplateApply } from "../utils/prepareFreshCreateFlowEntry";
import type { SavedPlace } from "../utils/placeAnswer";
import { readAccountDraft } from "../utils/readAccountDraft";
import {
  clearAccountDraftUnread,
  isAccountDraftUnread,
  markAccountDraftUnread,
} from "../utils/unreadAccountDraft";

type TemplateAction = "customize" | "useWithoutChanges";
type AppRouterLike = { push: (_href: string) => void };
type ReplaceStateFn = CreateFlowContextValue["replaceState"];

/** `draft` is null when the account has none, or when the page already has it. */
type AccountDraftForTemplate = {
  draft: CreateFlowState | null;
  unread: boolean;
  /** Words that wait for the account's draft are this person's. */
  mayTouchWords: boolean;
};

export type TemplateCustomizeDialogModel = {
  slug: string;
  templateTitle: string;
  body: unknown;
  valuesCount: number;
  cardsCount: number;
  /** The draft's answers as the dialog opened; it only asks for the missing. */
  initial: TemplateCustomizeFields & { hasLogo: boolean };
  account: AccountDraftForTemplate;
};

export type TemplateCustomizeFields = {
  title: string;
  communityContext: string;
} & SavedPlace;

export type UseTemplateReviewActionsResult = {
  /** True iff the current pathname is a template-review route (locale/basePath tolerant). */
  isTemplateReviewRoute: boolean;
  /** Decoded slug parsed out of the template-review pathname, or null. */
  templateReviewSlug: string | null;
  /** True between the fetch start and resolution for either action. */
  isApplyingTemplate: boolean;
  /** Set when the template fetch failed or the body was malformed. Cleared at the start of each action. */
  templateReviewApplyError: string | null;
  setTemplateReviewApplyError: (_message: string | null) => void;
  /**
   * Customize: open the name / photo / description dialog. Continue applies
   * the template's cards and routes to `/create/core-values`. Setup questions
   * are skipped.
   */
  handleCustomize: () => Promise<void>;
  /**
   * Use without changes: seed the template's cards and go to the name screen,
   * then description and photo, then final review. The community answers of a
   * draft are kept, so those screens are pre-filled.
   */
  handleUseWithoutChanges: () => Promise<void>;
  customizeDialog: TemplateCustomizeDialogModel | null;
  closeCustomizeDialog: () => void;
  confirmCustomizeDialog: (_fields: TemplateCustomizeFields) => void;
};

/** A finished Rule being edited is no draft, so the account's stays apart. */
function draftWithAccount(
  page: CreateFlowState,
  account: CreateFlowState | null,
  ownerEmail: string | undefined,
): CreateFlowState {
  if (!account) return page;
  return page.editingPublishedRuleId
    ? account
    : mergeIntoAccountDraft(account, page, ownerEmail);
}

/** A field left as it opened says nothing about what has arrived since. */
function answerFromField(
  field: string,
  opened: string,
  draft: string | undefined,
): string | undefined {
  return field.trim() === opened.trim() ? draft : field;
}

function placeFromField(
  field: SavedPlace,
  opened: SavedPlace,
  draft: SavedPlace,
): SavedPlace {
  const isUnchanged =
    (field.communityLocation ?? "") === (opened.communityLocation ?? "") &&
    field.communityPlace?.id === opened.communityPlace?.id;
  const { communityLocation, communityPlace } = isUnchanged ? draft : field;
  return { communityLocation, communityPlace };
}

/**
 * Encapsulates the two template-review footer actions (Customize / Use
 * without changes) plus the Customize dialog they share.
 *
 * @example
 * const {
 *   handleCustomize,
 *   handleUseWithoutChanges,
 *   customizeDialog,
 *   closeCustomizeDialog,
 *   confirmCustomizeDialog,
 * } = useTemplateReviewActions({ ... });
 */
export function useTemplateReviewActions({
  pathname,
  state,
  replaceState,
  router,
  fromCreateWizard = false,
  user = null,
  draftRead = true,
  requestConfirm,
  markCreateFlowInteraction,
}: {
  pathname: string | null | undefined;
  state: CreateFlowState;
  replaceState: ReplaceStateFn;
  router: AppRouterLike;
  /**
   * True when this template-review URL was opened from the create wizard
   * (`?fromFlow=1`), so Back returns there. Direct catalog / marketing entry is
   * false.
   */
  fromCreateWizard?: boolean;
  user?: { id: string; email: string } | null;
  /** Until then nobody knows whether there is a draft, so a press waits. */
  draftRead?: boolean;
  requestConfirm: (_opts: AsyncConfirmOptions) => Promise<boolean>;
  markCreateFlowInteraction: () => void;
}): UseTemplateReviewActionsResult {
  const userId = user?.id ?? null;
  const ownerEmail = user?.email;
  const [isApplyingTemplate, setIsApplyingTemplate] = useState(false);
  const [templateReviewApplyError, setTemplateReviewApplyError] = useState<
    string | null
  >(null);
  const [customizeDialog, setCustomizeDialog] =
    useState<TemplateCustomizeDialogModel | null>(null);
  const latestStateRef = useRef(state);
  useEffect(() => {
    latestStateRef.current = state;
  });

  const templateReviewSlug = useMemo(() => {
    const m = pathname?.match(/\/create\/review-template\/([^/?#]+)/);
    return m?.[1] ? decodeURIComponent(m[1]) : null;
  }, [pathname]);

  const isTemplateReviewRoute = Boolean(
    pathname?.includes("/create/review-template/"),
  );

  /** Null when the person keeps the draft as it is. */
  const agreeToReplaceAgreements = useCallback(
    async (proceedText: string): Promise<AccountDraftForTemplate | null> => {
      const page = latestStateRef.current;
      const pageHasAnswers = createFlowStateHasAnswers(page);
      const mayHaveMore =
        !pageHasAnswers ||
        Boolean(page.editingPublishedRuleId) ||
        (userId !== null && isAccountDraftUnread(userId));
      const loaded =
        userId !== null && mayHaveMore ? await readAccountDraft(userId) : null;
      const account: AccountDraftForTemplate = {
        draft: loaded?.ok ? loaded.draft : null,
        unread: loaded?.ok === false,
        mayTouchWords:
          userId !== null &&
          loaded?.ok === true &&
          loaded.draft !== null &&
          (await mayTouchCardWordsSavedFor(userId)),
      };
      if (!pageHasAnswers && !account.draft && !hasBrowserCreateFlowDraft()) {
        return account;
      }
      const { keep, template } = messages.draftQuestion;
      const agreed = await requestConfirm({
        title: template.title,
        description: template.description,
        proceedText,
        cancelText: keep,
        keepFirst: true,
      });
      return agreed ? account : null;
    },
    [requestConfirm, userId],
  );

  /** The account's copy stays until the next save, so nothing is deleted here. */
  const applyTemplate = useCallback(
    (
      account: AccountDraftForTemplate,
      build: (_draft: CreateFlowState) => CreateFlowState,
    ) => {
      if (userId !== null) {
        if (account.unread) markAccountDraftUnread(userId);
        else clearAccountDraftUnread();
      }
      latchTemplateApply();
      const { editingPublishedRuleId } = latestStateRef.current;
      if (editingPublishedRuleId) clearCardWordsOf(editingPublishedRuleId);
      clearCardWordsOf(undefined);
      // The account's draft goes on with the template's agreements, so words
      // kept on its own agreements go too.
      if (userId !== null && account.mayTouchWords) {
        clearCardWordsSavedFor(userId);
      }
      // The account's draft can fill the page while the question is open.
      replaceState((prev) =>
        build(draftWithAccount(prev, account.draft, ownerEmail)),
      );
    },
    [ownerEmail, replaceState, userId],
  );

  const openCustomize = useCallback(async () => {
    if (!templateReviewSlug) return;
    markCreateFlowInteraction();
    setTemplateReviewApplyError(null);
    const account = await agreeToReplaceAgreements(
      messages.draftQuestion.template.customize,
    );
    if (!account) return;
    setIsApplyingTemplate(true);
    const loaded = await loadTemplateReviewBySlug(templateReviewSlug);
    setIsApplyingTemplate(false);
    if (loaded.ok === false) {
      setTemplateReviewApplyError(loaded.message);
      return;
    }
    const counts = templateChipCounts(templateReviewSlug);
    const draft = draftWithAccount(
      latestStateRef.current,
      account.draft,
      ownerEmail,
    );
    setCustomizeDialog({
      slug: templateReviewSlug,
      templateTitle: loaded.template.title,
      body: loaded.template.body,
      valuesCount: counts?.values ?? 0,
      cardsCount: counts?.cards ?? 0,
      initial: {
        title: draft.title ?? "",
        communityContext: draft.communityContext ?? "",
        communityLocation: draft.communityLocation,
        communityPlace: draft.communityPlace,
        hasLogo: Boolean(
          draft.communityAvatarUrl?.trim() ||
          draft.communityAvatarFileName?.trim(),
        ),
      },
      account,
    });
  }, [
    agreeToReplaceAgreements,
    markCreateFlowInteraction,
    ownerEmail,
    templateReviewSlug,
  ]);

  const closeCustomizeDialog = useCallback(() => {
    setCustomizeDialog(null);
  }, []);

  const confirmCustomizeDialog = useCallback(
    (fields: TemplateCustomizeFields) => {
      if (!customizeDialog) return;
      const { slug, body, initial, account } = customizeDialog;
      markCreateFlowInteraction();
      applyTemplate(account, (draft) =>
        buildAppliedTemplateCreateFlowState({
          slug,
          body,
          mode: "customize",
          identity: {
            ...communityAnswersFromState(draft),
            title: answerFromField(fields.title, initial.title, draft.title),
            communityContext: answerFromField(
              fields.communityContext,
              initial.communityContext,
              draft.communityContext,
            ),
            ...placeFromField(fields, initial, draft),
          },
          fromCreateFlow: fromCreateWizard,
        }),
      );
      setCustomizeDialog(null);
      router.push(createFlowStepPath("core-values"));
    },
    [
      applyTemplate,
      customizeDialog,
      fromCreateWizard,
      markCreateFlowInteraction,
      router,
    ],
  );

  const applyUnchanged = useCallback(async () => {
    if (!templateReviewSlug) return;
    markCreateFlowInteraction();
    setTemplateReviewApplyError(null);
    const account = await agreeToReplaceAgreements(
      messages.draftQuestion.template.useWithoutChanges,
    );
    if (!account) return;
    setIsApplyingTemplate(true);
    const loaded = await loadTemplateReviewBySlug(templateReviewSlug);
    setIsApplyingTemplate(false);
    if (loaded.ok === false) {
      setTemplateReviewApplyError(loaded.message);
      return;
    }
    const { template } = loaded;
    if (!sectionsFromTemplateBody(template.body)) {
      setTemplateReviewApplyError(
        messages.create.templateReview.errors.applyFailed,
      );
      return;
    }

    applyTemplate(account, (draft) =>
      buildAppliedTemplateCreateFlowState({
        slug: templateReviewSlug,
        body: template.body,
        mode: "useWithoutChanges",
        identity: communityAnswersFromState(draft),
        fromCreateFlow: fromCreateWizard,
      }),
    );
    router.push(createFlowStepPath("community-name"));
  }, [
    agreeToReplaceAgreements,
    applyTemplate,
    fromCreateWizard,
    markCreateFlowInteraction,
    router,
    templateReviewSlug,
  ]);

  const busyRef = useRef(false);
  const start = useCallback(async (action: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      await action();
    } finally {
      busyRef.current = false;
    }
  }, []);

  /** A press before the draft was read, kept so it is not lost. */
  const waitingActionRef = useRef<TemplateAction | null>(null);
  const press = useCallback(
    async (action: TemplateAction) => {
      if (!draftRead) {
        waitingActionRef.current = action;
        return;
      }
      await start(action === "customize" ? openCustomize : applyUnchanged);
    },
    [applyUnchanged, draftRead, openCustomize, start],
  );
  useEffect(() => {
    const waiting = waitingActionRef.current;
    if (!draftRead || waiting === null) return;
    waitingActionRef.current = null;
    void press(waiting);
  }, [draftRead, press]);

  const handleCustomize = useCallback(() => press("customize"), [press]);
  const handleUseWithoutChanges = useCallback(
    () => press("useWithoutChanges"),
    [press],
  );

  return {
    isTemplateReviewRoute,
    templateReviewSlug,
    isApplyingTemplate,
    templateReviewApplyError,
    setTemplateReviewApplyError,
    handleCustomize,
    handleUseWithoutChanges,
    customizeDialog,
    closeCustomizeDialog,
    confirmCustomizeDialog,
  };
}
