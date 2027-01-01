"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CreateFlowProvider, useCreateFlow } from "./context/CreateFlowContext";
import {
  CommunityLogoUploadProvider,
  useCommunityLogoUpload,
} from "./context/CommunityLogoUploadContext";
import { ShownAccountProvider } from "./context/ShownAccountContext";
import {
  TemplateShownProvider,
  useTemplateShown,
} from "./context/TemplateShownContext";
import { CreateFlowFinishingProvider } from "./context/CreateFlowFinishingContext";
import {
  CompletedNoticeContext,
  type CompletedNotice,
  type CompletedNoticeAbout,
  type ShowCompletedNotice,
} from "./context/CompletedNoticeContext";
import { useCreateFlowNavigation } from "./hooks/useCreateFlowNavigation";
import {
  ServerAccount,
  useCreateFlowSession,
} from "./hooks/useCreateFlowSession";
import { useKeepPlaceOnLayoutSwitch } from "./hooks/useKeepPlaceOnLayoutSwitch";
import { useCommunityCardStep } from "./hooks/useCommunityCardStep";
import { useCommunityPlaceStep } from "./hooks/useCommunityPlaceStep";
import { CommunityPlaceAnswerProvider } from "./context/CommunityPlaceAnswerContext";
import type { SavedPlace } from "./utils/placeAnswer";
import { useCreateFlowExit } from "./hooks/useCreateFlowExit";
import { useDeckDraft } from "./hooks/useDeckDraft";
import { useLeaveEditRule } from "./hooks/useLeaveEditRule";
import { openInPlaceOfDialog } from "./hooks/useCreateFlowDialogHistory";
import { useSaveLinkMessage } from "./hooks/useSaveLinkMessage";
import { useCreateFlowFinalize } from "./hooks/useCreateFlowFinalize";
import { useTemplateReviewActions } from "./hooks/useTemplateReviewActions";
import { TemplateCustomizeDialog } from "./components/TemplateCustomizeDialog";
import { useCompletedRuleShareExport } from "./hooks/useCompletedRuleShareExport";
import CreateFlowFooter from "../../components/navigation/CreateFlowFooter";
import CreateFlowTopNav from "../../components/navigation/CreateFlowTopNav";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
  CREATE_FLOW_COMPLETED_SHARE_QUERY,
  CREATE_FLOW_COMPLETED_SHARE_VALUE,
  CREATE_FLOW_REVIEW_RETURN_QUERY_KEY,
  FIRST_STEP,
  draftStepToContinue,
  getNextStep,
  parseReviewReturnSearchParam,
  templatePathSkippedCommunityRedirect,
  shouldOfferCreateFlowSaveAndExit,
  isDirectTemplateReviewEntry,
  createFlowStepUsesDeckLayout,
  createFlowStepUsesSelectSplitScroll,
  isCreateFlowReadRulePath,
  isCreateFlowTemplatesPickerPath,
  TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY,
  TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE,
} from "./utils/flowSteps";
import {
  CREATE_FLOW_COMMUNITY_SAVE_FORM_ID,
  CREATE_FLOW_TEXT_STEP_FORM_ID,
  CREATE_FLOW_SYNC_DRAFT_QUERY,
  CREATE_FLOW_SYNC_DRAFT_VALUE,
  CREATE_ROUTES,
  createCompletedPath,
  createFlowStepPath,
  createFlowStepPathAfterStrippingReviewReturn,
  createFlowStepPathWithSyncDraft,
  withDraftSaveId,
} from "./utils/createFlowPaths";
import { getProportionBarProgressForCreateFlowStep } from "./utils/createFlowProportionProgress";
import Button from "../../components/buttons/Button";
import type { CreateFlowStep } from "./types";
import { isValidCreateFlowSaveEmail } from "../../../lib/create/isValidCreateFlowSaveEmail";
import { buildCreateFlowDraftPayload } from "../../../lib/create/buildCreateFlowDraftPayload";
import { requestMagicLink } from "../../../lib/create/api";
import { draftGoesTo } from "../../../lib/create/draftAccount";
import { safeInternalPath } from "../../../lib/safeInternalPath";
import {
  CREATE_FLOW_DRAFT_TAB_CONFLICT_EVENT,
  clearAnonymousCreateFlowStorage,
  hasTransferPendingFlag,
  isStoredDraftUnreadable,
  readAnonymousCreateFlowStateUntracked,
  setInvitesPending,
  setTransferPendingFlag,
  writeAnonymousCreateFlowState,
} from "./utils/anonymousDraftStorage";
import { rememberLoginEmail } from "./utils/lastLoginEmail";
import {
  createFlowStateFromPublishedRule,
  isPublishedRuleHydratePatchIncomplete,
  methodSectionsPinsFromPublishedHydratePatch,
} from "../../../lib/create/publishedDocumentToCreateFlowState";
import { METHOD_FACET_API_SECTION_IDS } from "../../../lib/create/customRuleFacets";
import {
  readLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../lib/create/lastPublishedRule";
import { ruleSurfaceColor } from "../../../lib/create/previewSurfaceColor";
import { useAsyncConfirm } from "../../hooks/useAsyncConfirm";
import { useBeforeUnloadGuard } from "../../hooks/useBeforeUnloadGuard";
import { useWorking } from "../../hooks/useWorking";
import {
  CREATE_FLOW_COPIED_QUERY,
  CREATE_FLOW_COPIED_VALUE,
} from "../../../lib/create/invitePaths";
import { SendInvitesLabel } from "./components/SendInvitesLabel";
import { announce } from "../../../lib/announce";
import {
  createFlowStateForEditingPublishedRule,
  publishedRuleEditWouldReplaceDraft,
  ruleEditHasChanges,
} from "../../../lib/create/beginEditingPublishedRule";
import { createFlowStateHasProgress } from "../../../lib/create/draftHydrationUtils";
import { readInviteList } from "../../../lib/create/inviteList";
import { capitalizeCountWord } from "../../../lib/create/inviteSendFailedCopy";
import { seedContinuedDraftLocalStorage } from "./utils/seedContinuedDraftLocalStorage";
import { useEditFinishedRule } from "./hooks/useEditFinishedRule";
import { useFinishedRuleOwner } from "./hooks/useFinishedRuleOwner";
import { useStoredWordsInEarlierDraft } from "./hooks/useStoredWordsInEarlierDraft";
import { useLastPublishedRule } from "./hooks/useLastPublishedRule";
import {
  useReopenedRuleEdit,
  type CheckRuleBeforeSave,
} from "./hooks/useReopenedRuleEdit";
import { createFlowStateHasAnswers } from "../../../lib/create/finishedAnswers";
import { loginLinkWaitMessage } from "../../../lib/create/loginLinkWait";
import { saveLinkSentMessage } from "../../../lib/create/exitMessages";
import { isCreateDialogOpen } from "./utils/isCreateDialogOpen";
import { hasCardWordsOf } from "./utils/openCardStorage";
import { setComingBack } from "./utils/stepPlace";
import { runCompletedStepExit } from "./utils/runCompletedStepExit";
import { isAccountDraftUnread } from "./utils/unreadAccountDraft";
import messages from "../../../messages/en/createFlow";
import { isPlainClick } from "../../../lib/isPlainClick";
import { MAIN_CONTENT_ID } from "../../../lib/mainContent";
import {
  CREATE_FLOW_FOOTER_MESSAGE_ID,
  CREATE_FLOW_NOTICES_ID,
  CREATE_FLOW_SCROLL_REGION_CLASS,
  CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS,
  CREATE_FLOW_VIEWPORT_FRAME_CLASS,
} from "./components/createFlowLayoutTokens";
import {
  CUSTOM_RULE_CONFIRM_FOOTER_STEP_BY_STEP,
  methodCardFacetSectionForConfirmStep,
  type CustomRuleConfirmFooterStep,
} from "./utils/customRuleConfirmFooterSteps";
import {
  createFlowFooterMessage,
  getDefaultFooterLabel,
  isCommunityContextStepBlocked,
  isCommunityNameStepBlocked,
  isCommunitySizeStepBlocked,
  isCommunityStructureStepBlocked,
  isFinalReviewContinueBlocked,
} from "./utils/createFlowFooterLabels";
import {
  EMPTY_SETUP_TRAITS,
  hasTickedSetupTrait,
} from "../../../lib/create/setupTraits";
import { templatePathFromState } from "../../../lib/create/templatePath";
import {
  absorbTemplateReviewReferrer,
  readStoredTemplateReviewBackTarget,
} from "../../../lib/create/templateReviewBackTarget";
import { useAuthModal } from "../../contexts/AuthModalContext";
import { useMessages, useTranslation } from "../../contexts/MessagesContext";
import { PendingGuestClaimsPrompt } from "../_components/PendingGuestClaimsPrompt";
import { PostLoginDraftTransfer } from "./PostLoginDraftTransfer";
import { SignedInDraftHydration } from "./SignedInDraftHydration";
import { CreateFlowPendingAvatarFlush } from "./components/CreateFlowPendingAvatarFlush";
import { CreateFlowStepArrival } from "./components/CreateFlowStepArrival";
import { CreateFlowSaveLinkAlert } from "./components/CreateFlowSaveLinkAlert";
import Share, { ShareGuest } from "../../components/modals/Share";
import {
  CreateFlowDraftSaveBannerProvider,
  useCreateFlowDraftSaveBanner,
} from "./context/CreateFlowDraftSaveBannerContext";
import {
  CreateFlowContinueAttemptProvider,
  useCreateFlowContinueAttempt,
} from "./context/CreateFlowContinueAttemptContext";
import {
  CreateFlowInviteBoxProvider,
  useCreateFlowInviteBox,
  type SentInvites,
} from "./context/CreateFlowInviteBoxContext";
import { CommunitySaveErrorProvider } from "./context/CommunitySaveErrorContext";
import {
  CreateFlowToast,
  CreateFlowToastProvider,
} from "./context/CreateFlowToastContext";

const NO_PLACE: SavedPlace = {};
/**
 * For a finished Rule filled in over the account's draft. A Rule without a logo
 * has no field for it, so that draft's logo would stay and be saved with it, and
 * saving the Rule would delete that draft from the account.
 */
const NOT_FROM_ACCOUNT_DRAFT = {
  communityAvatarUrl: undefined,
  communityAvatarFileName: undefined,
  serverDraftRevision: undefined,
};
const DRAFT_TOO_LONG = /must contain at most|too_big|String must contain/i;

/** `serverAccount`: see `ServerAccount`. */
export default function CreateFlowLayoutClient({
  children,
  serverAccount,
}: {
  children: ReactNode;
  serverAccount?: string | null;
}) {
  const {
    sessionUser,
    pendingGuestRules,
    clearPendingGuestRules,
    isAskingAgain,
  } = useCreateFlowSession();

  useFinishedRuleOwner(sessionUser?.id, pendingGuestRules.length > 0);

  const sessionResolved = sessionUser !== undefined;
  // Mirror in-progress draft to localStorage for ALL visitors once we know who
  // they are. Refresh-survival is the same UX for guest and signed-in users.
  const enableLocalDraftMirroring = sessionResolved;

  return (
    <>
    <ServerAccount id={serverAccount} />
    <CreateFlowProvider enableLocalDraftMirroring={enableLocalDraftMirroring}>
      <CreateFlowDraftSaveBannerProvider>
        <CreateFlowContinueAttemptProvider>
        <CreateFlowInviteBoxProvider>
        <ShownAccountProvider userId={sessionUser?.id}>
        <CommunityLogoUploadProvider>
        <TemplateShownProvider>
        <CreateFlowToastProvider>
        {/* No Suspense here and no loading.tsx for the steps. The step's scripts
            can arrive after the layout's; React would then replace the
            server-drawn step, and text already typed into it is lost. */}
        <CreateFlowLayoutContent
          sessionUser={sessionUser}
          sessionResolved={sessionResolved}
          isSessionLate={isAskingAgain}
          guestClaims={
            <PendingGuestClaimsPrompt
              rules={pendingGuestRules}
              userId={sessionUser?.id}
              onResolved={clearPendingGuestRules}
            />
          }
        >
          {children}
        </CreateFlowLayoutContent>
        </CreateFlowToastProvider>
        </TemplateShownProvider>
        </CommunityLogoUploadProvider>
        </ShownAccountProvider>
        </CreateFlowInviteBoxProvider>
        </CreateFlowContinueAttemptProvider>
      </CreateFlowDraftSaveBannerProvider>
    </CreateFlowProvider>
    </>
  );
}

function CreateFlowLayoutContent({
  children,
  sessionUser,
  sessionResolved,
  isSessionLate,
  guestClaims,
}: {
  children: ReactNode;
  sessionUser: { id: string; email: string } | null | undefined;
  sessionResolved: boolean;
  isSessionLate: boolean;
  guestClaims: ReactNode;
}) {
  const { create } = useMessages();
  const footer = create.footer;
  const communitySaveMessages = create.community.communitySave;
  const tLogin = useTranslation("pages.login");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reviewReturnTarget = parseReviewReturnSearchParam(searchParams);
  const isReadRulePage = isCreateFlowReadRulePath(pathname);
  const { openLogin: openLoginDialog } = useAuthModal();
  const skipCommunitySave = sessionResolved && Boolean(sessionUser);
  const {
    currentStep,
    nextStep,
    goToNextStep,
    goToPreviousStep,
    canGoBack,
    templateReviewFooterBackToCreateReview,
  } = useCreateFlowNavigation(
    skipCommunitySave ? { skipCommunitySave: true } : undefined,
  );
  const {
    state,
    clearState,
    updateState,
    setMethodSectionsPinCommitted,
    replaceState,
    markCreateFlowInteraction,
    draftRead,
    draftSource,
    isBesideOtherDraft,
    isDraftRefused,
    setUnsavedEditCheck,
  } = useCreateFlow();
  const { state: storedOrShownState } = useDeckDraft();
  const onFirstStep = currentStep === FIRST_STEP;
  const hasDraft = createFlowStateHasAnswers(state);
  const draftStep = onFirstStep && hasDraft ? draftStepToContinue(state) : null;
  const shownStateRef = useRef(state);
  useLayoutEffect(() => {
    shownStateRef.current = state;
  });
  /** A login link takes the stored draft along, and the page's when that is newer. */
  const openLogin = useCallback<typeof openLoginDialog>(
    (opts) =>
      openLoginDialog(
        isDraftRefused
          ? { ...opts, unstoredDraft: () => shownStateRef.current }
          : opts,
      ),
    [openLoginDialog, isDraftRefused],
  );
  /** Going on would start a second draft over one nobody could read. */
  const isDraftUnread = onFirstStep && !hasDraft && draftSource === "unread";
  const [isOpening, , openPage] = useWorking();
  const [isGoingBack, , openPageBack] = useWorking();
  const [openedBy, setOpenedBy] = useState<"main" | "skip" | null>(null);
  /** Opens the next page. The pressed button says so until it is there. */
  const open = useCallback(
    (button: "main" | "skip", go: () => void) => {
      if (isOpening) return;
      setComingBack(false);
      setOpenedBy(button);
      openPage(go);
    },
    [isOpening, openPage],
  );
  const openingBy = (button: "main" | "skip") => ({
    loading: isOpening && openedBy === button,
    loadingText: footer.opening,
  });
  const goBack = (go: () => void) => () => {
    if (isGoingBack) return;
    setComingBack(true);
    openPageBack(go);
  };
  const returnToCard = useCommunityCardStep(currentStep, reviewReturnTarget);
  const isPlaceFromCard = returnToCard !== null;
  const {
    answer: placeAnswer,
    changeAnswer,
    button: placeButton,
    confirmPlace,
  } = useCommunityPlaceStep(currentStep === "community-place", isPlaceFromCard);
  const placeAnswerValue = useMemo(
    () => ({
      answer: placeAnswer,
      onAnswerChange: changeAnswer,
      fromCard: isPlaceFromCard,
    }),
    [placeAnswer, changeAnswer, isPlaceFromCard],
  );
  const manageStakeholdersIntent =
    searchParams?.get(CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY) ===
    CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE;
  const editingPublishedRuleIdTrimmed =
    state.editingPublishedRuleId?.trim() ?? "";
  const {
    takeTypedAddress,
    hasTypedAddress,
    unsentOnRule,
    sentInvites,
    setSentInvites,
  } = useCreateFlowInviteBox();
  /** Inviting to a finished Rule: opened for that, or just sent. */
  const isInvitingToRule =
    currentStep === "confirm-stakeholders" &&
    (manageStakeholdersIntent || sentInvites !== null);
  const inviteList = readInviteList(state, sessionUser?.email);
  const hasNobodyToInvite =
    isInvitingToRule &&
    inviteList.waiting.length === 0 &&
    inviteList.notSent.length === 0;
  const isAnyoneOnlyHere =
    inviteList.waiting.length > 0 ||
    inviteList.notSent.some((email) => !unsentOnRule.includes(email));
  const isInvitingDone = hasNobodyToInvite && !hasTypedAddress;
  const { draftSaveBannerMessage, setDraftSaveBannerMessage } =
    useCreateFlowDraftSaveBanner();
  const { markAttempted, clearAttempted } = useCreateFlowContinueAttempt();
  const {
    status: logoStatus,
    busy: uploadBusy,
    retry: retryLogoUpload,
    cancel: cancelLogoUpload,
    settled: settledLogo,
  } = useCommunityLogoUpload();
  const uploadFailure = logoStatus.kind === "failed" ? logoStatus : null;
  const { shown: templateShown } = useTemplateShown();
  const [communitySaveMagicLinkSubmitting, setCommunitySaveMagicLinkSubmitting] =
    useState(false);
  const [communitySaveMagicLinkError, setCommunitySaveMagicLinkError] = useState<
    string | null
  >(null);
  const communitySaveSendingRef = useRef(false);
  const communitySaveErrorValue = useMemo(
    () => ({
      error: communitySaveMagicLinkError,
      sending: communitySaveMagicLinkSubmitting,
    }),
    [communitySaveMagicLinkError, communitySaveMagicLinkSubmitting],
  );
  const [connection, setConnection] = useState<"offline" | "restored" | null>(
    null,
  );
  const [completedNotices, setCompletedNotices] = useState<
    Partial<Record<CompletedNoticeAbout, CompletedNotice & { shown: number }>>
  >({});
  const noticesShown = useRef(0);
  // Numbered, since one that another toast replaced comes back only as a new one.
  const showCompletedNotice = useCallback<ShowCompletedNotice>(
    (about, notice) => {
      const shown = (noticesShown.current += 1);
      setCompletedNotices((notices) => ({
        ...notices,
        [about]: notice ? { ...notice, shown } : undefined,
      }));
    },
    [],
  );
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const completedNotice = useMemo(
    () => ({
      showNotice: showCompletedNotice,
      openShare: () => setShareModalOpen(true),
    }),
    [showCompletedNotice],
  );
  const [tabConflictBanner, setTabConflictBanner] = useState(0);
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const editFinishedRule = useEditFinishedRule(requestConfirm);
  const storedFinishedRule = useLastPublishedRule();
  const { onSelectExportFormat: onCompletedExportFormat } =
    useCompletedRuleShareExport({
      setActionBanner: showCompletedNotice,
    });

  const handleOpenCompletedShareModal = () => {
    if (!readLastPublishedRule()) {
      showCompletedNotice("share", {
        key: "completedShareNoRule",
        status: "danger",
        title: create.reviewAndComplete.completed.shareNoRuleTitle,
        description: create.reviewAndComplete.completed.shareNoRuleDescription,
      });
      return;
    }
    setShareModalOpen(true);
  };

  /** "Add a description of your community" on a finished Rule (27044:227002). */
  const isDescribingFinishedRule =
    currentStep === "community-context" && reviewReturnTarget === "completed";
  const hasDescription = Boolean(state.communityContext?.trim());
  /** These pages work on the finished Rule, never on another draft. */
  const isFinishedRulePage =
    currentStep === "edit-rule" ||
    reviewReturnTarget === "edit-rule" ||
    isDescribingFinishedRule ||
    (currentStep === "confirm-stakeholders" && manageStakeholdersIntent);

  const loginReturnPath =
    currentStep === "edit-rule" || isDescribingFinishedRule
      ? createFlowStepPathWithSyncDraft("edit-rule")
      : createFlowStepPathWithSyncDraft("final-review");

  /** Finish empties the draft before the next page opens; do not fill it again. */
  const finishedRef = useRef(false);
  const markFinished = useCallback(() => {
    finishedRef.current = true;
  }, []);
  /** The same for leaving Invite your members. */
  const invitesDoneRef = useRef(false);

  /**
   * The message and the names were for this one send. The step goes on with a
   * fresh copy of the Rule, so neither can go out again.
   */
  const showSentInvites = ({ ruleId, emails }: SentInvites) => {
    const alreadySent = state.inviteAttempt?.sent ?? [];
    const sentNow = emails.filter((email) => !alreadySent.includes(email));
    const words = create.reviewAndComplete.confirmStakeholders;
    if (sentNow.length > 0) {
      announce(
        sentNow.length === 1
          ? words.sentOne
          : words.sentMany.replace(
              "{count}",
              capitalizeCountWord(sentNow.length),
            ),
      );
    }
    const rule = readLastPublishedRule();
    clearState();
    // The copy would replace a draft that another tab stored meanwhile.
    const isOtherDraftStored = createFlowStateHasProgress(
      readAnonymousCreateFlowStateUntracked(),
    );
    if (rule?.id !== ruleId || isOtherDraftStored) {
      finishedRef.current = true;
      invitesDoneRef.current = true;
      router.push(createFlowStepPath("completed", { ruleId }));
      return;
    }
    const copy = createFlowStateForEditingPublishedRule(rule);
    seedContinuedDraftLocalStorage(copy);
    replaceState(copy);
    setSentInvites({ ruleId, emails });
    window.history.replaceState(
      null,
      "",
      createFlowStepPath("confirm-stakeholders", {
        [CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY]:
          CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
        [CREATE_FLOW_REVIEW_RETURN_QUERY_KEY]: "completed",
      }),
    );
  };

  const isEditingFinishedRule =
    currentStep === "edit-rule" ||
    (currentStep === "final-review" &&
      (state.editingPublishedRuleId?.trim() ?? "").length > 0);
  const {
    status: reopenedStatus,
    isSaveStopped,
    retry: retryReopening,
    startNewRule: startNewRuleFromEdit,
    newerVersion,
    acceptNewerRule,
    checkBeforeSave,
  } = useReopenedRuleEdit({
    isEditing: isEditingFinishedRule,
    currentStep,
    router,
    isLeavingRef: finishedRef,
    onLeave: markFinished,
  });
  const checkRuleBeforeSave = useCallback<CheckRuleBeforeSave>(
    (input) => {
      // An error that is still open would hide the warning about a newer Rule.
      setDraftSaveBannerMessage(null);
      return checkBeforeSave(input);
    },
    [checkBeforeSave, setDraftSaveBannerMessage],
  );
  const routerAfterSave = useMemo(
    () => ({ push: (href: string) => openInPlaceOfDialog(router, href) }),
    [router],
  );
  const {
    publishBannerTitle,
    publishBannerMessage,
    setPublishBannerMessage,
    isPublishing,
    finalize: handleFinalize,
  } = useCreateFlowFinalize({
    state,
    router: routerAfterSave,
    openLogin,
    updateState,
    loginReturnPath,
    sessionUser,
    settledLogo,
    checkBeforeSave: checkRuleBeforeSave,
    onPublished: () => {
      finishedRef.current = true;
      clearState();
    },
    onInvitesSent: showSentInvites,
  });
  const [skippingInvites, setSkippingInvites] = useState(false);
  /** Sent one render later: the finish works from the list as it then is. */
  const [mustSendInvites, setMustSendInvites] = useState(false);
  useEffect(() => {
    if (!mustSendInvites || !draftRead) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- once per press
    setMustSendInvites(false);
    const canSend = currentStep === "confirm-stakeholders" && sessionUser;
    if (!canSend || isPublishing || hasNobodyToInvite) return;
    setSkippingInvites(false);
    void handleFinalize({
      skipInvites: false,
      invitesOnly: isInvitingToRule,
    });
  }, [
    mustSendInvites,
    draftRead,
    currentStep,
    sessionUser,
    isPublishing,
    hasNobodyToInvite,
    isInvitingToRule,
    handleFinalize,
  ]);

  const sendInvitations = () => {
    if (!sessionResolved) return;
    const stakeholderEmails = takeTypedAddress();
    if (!stakeholderEmails) return;
    if (sessionUser === null) {
      // Another tab can change the draft while the login is open.
      const pressed = { ...state, stakeholderEmails };
      openLogin({
        variant: "invite",
        nextPath: createFlowStepPathWithSyncDraft("confirm-stakeholders"),
        onSent: (_email, sent) => sent && setInvitesPending(pressed, sent),
      });
      return;
    }
    setMustSendInvites(true);
  };

  const hasUnsentWords =
    isAnyoneOnlyHere ||
    hasTypedAddress ||
    (state.inviteMessage ?? "").trim() !== "";
  /** Asks when leaving a finished Rule's copy would delete unsent words. */
  const mayLeaveUnsent = async () => {
    if (!hasUnsentWords) return true;
    const { unsentInvites } = messages.draftQuestion;
    return requestConfirm({
      title: unsentInvites.title,
      description: unsentInvites.description,
      proceedText: unsentInvites.proceed,
      cancelText: unsentInvites.keep,
      keepFirst: true,
    });
  };
  const leaveInviting = async (openNext: () => void) => {
    if (!(await mayLeaveUnsent())) return;
    finishedRef.current = true;
    invitesDoneRef.current = true;
    clearState();
    openNext();
  };
  const publishAlertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (publishBannerMessage) publishAlertRef.current?.focus();
  }, [publishBannerMessage]);

  const isEditUnlikeRule = () =>
    storedFinishedRule?.id !== editingPublishedRuleIdTrimmed ||
    hasUnsentWords ||
    Boolean(state.communityAvatarFileName) ||
    ruleEditHasChanges(state, storedFinishedRule);
  // The storage holds the other tab's draft then, so this page has the only copy.
  const isOnlyCopy =
    isBesideOtherDraft &&
    (editingPublishedRuleIdTrimmed ? isEditUnlikeRule() : hasDraft);
  const { cancelEdit, onLogoClick } = useLeaveEditRule({
    isEditPage: currentStep === "edit-rule",
    isOnlyCopy,
    isSaving: isPublishing,
    isClosed: reopenedStatus === "closed",
    rule: storedFinishedRule,
    router,
    requestConfirm,
    onDrop: () => {
      finishedRef.current = true;
    },
  });

  useLayoutEffect(() => {
    setUnsavedEditCheck(
      () =>
        editingPublishedRuleIdTrimmed !== "" &&
        (currentStep !== null || isReadRulePage) &&
        currentStep !== FIRST_STEP &&
        currentStep !== "completed" &&
        (isPublishing ||
          uploadBusy ||
          isCreateDialogOpen() ||
          hasCardWordsOf(editingPublishedRuleIdTrimmed) ||
          isEditUnlikeRule()),
    );
  });
  useBeforeUnloadGuard(isOnlyCopy);

  const confirmDescription = () => {
    if (finishedRef.current) return;
    // Without an id this would publish a second Rule.
    if (hasDescription && editingPublishedRuleIdTrimmed) void handleFinalize();
    else cancelEdit();
  };

  const returnToReview = (step: CreateFlowStep) =>
    router.push(
      createFlowStepPathAfterStrippingReviewReturn(step, searchParams),
    );
  // The question comes first: staying there is not going back.
  const backToFinishedRule = () =>
    void leaveInviting(
      goBack(() => returnToReview(reviewReturnTarget ?? "completed")),
    );

  const fromCreateWizard =
    searchParams.get(TEMPLATE_REVIEW_FROM_CREATE_FLOW_QUERY) ===
    TEMPLATE_REVIEW_FROM_CREATE_FLOW_VALUE;
  const {
    isTemplateReviewRoute,
    templateReviewSlug,
    isApplyingTemplate,
    templateReviewApplyError,
    setTemplateReviewApplyError,
    handleCustomize: handleCustomizeTemplate,
    handleUseWithoutChanges: handleUseTemplateWithoutChanges,
    customizeDialog,
    closeCustomizeDialog,
    confirmCustomizeDialog,
  } = useTemplateReviewActions({
    pathname,
    state,
    replaceState,
    router,
    fromCreateWizard,
    user: sessionUser,
    draftRead,
    requestConfirm,
    markCreateFlowInteraction,
  });
  const isCreateTemplatesPickerRoute =
    isCreateFlowTemplatesPickerPath(pathname);

  useEffect(() => {
    if (!isTemplateReviewRoute) return;
    absorbTemplateReviewReferrer(document.referrer);
  }, [isTemplateReviewRoute]);

  const mainRef = useRef<HTMLElement>(null);
  const isCompletedStep = currentStep === "completed";
  /** A Rule to read, on its own color and without the action bar. */
  const isRulePage = isCompletedStep || isReadRulePage;

  useEffect(() => {
    if (currentStep !== "confirm-stakeholders") return;
    const root = document.querySelector("[data-create-flow-main]");
    if (root instanceof HTMLElement) root.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [currentStep]);

  useKeepPlaceOnLayoutSwitch({
    enabled:
      createFlowStepUsesSelectSplitScroll(currentStep) ||
      createFlowStepUsesDeckLayout(currentStep) ||
      isRulePage,
    scrollSelector:
      isRulePage
        ? "[data-create-flow-rule-column]"
        : createFlowStepUsesDeckLayout(currentStep) ||
            currentStep === "decision-approaches"
          ? "[data-create-flow-main]"
          : "[data-create-flow-keep-place-scroll]",
    itemSelector:
      isRulePage
        ? "h1, [data-keep-place-id]"
        : "button[aria-pressed], [data-card-id]",
  });

  /** For what runs on after a request: the person may have gone on writing. */
  const latest = {
    state,
    currentStep,
    uploadBusy,
    uploadFailure,
    isBesideOtherDraft,
    isDraftRefused,
  };
  const latestRef = useRef(latest);
  useLayoutEffect(() => {
    latestRef.current = latest;
  });

  /** The failure that was on the screen when Save and exit was pressed. */
  const knownUploadFailureRef = useRef(uploadFailure);
  const knownNewerVersionRef = useRef(newerVersion);
  const hasUploadFailed = useCallback(() => {
    const { uploadFailure: latest } = latestRef.current;
    return latest !== null && latest !== knownUploadFailureRef.current;
  }, []);

  const saveAndLeave = useCreateFlowExit({
    state,
    currentStep: returnToCard ? "review" : currentStep,
    clearState,
    updateState,
    router,
    user: sessionUser ?? null,
    isUploading: uploadBusy,
    isDraftRefused,
    hasUploadFailed,
    requestConfirm,
    checkBeforeSave: checkRuleBeforeSave,
    setDraftSaveBannerMessage,
  });

  const saveLinkErrorCopy = useCallback(
    (failure: {
      error: string;
      retryAfterMs?: number;
      isNetworkFull?: boolean;
      isRefusedAddress?: boolean;
    }) =>
      failure.retryAfterMs != null && failure.retryAfterMs > 0
        ? loginLinkWaitMessage(
            {
              retryAfterMs: failure.retryAfterMs,
              isNetworkFull: failure.isNetworkFull,
            },
            tLogin,
          )
        : failure.isRefusedAddress
          ? tLogin("errors.emailInvalid")
          : DRAFT_TOO_LONG.test(failure.error)
            ? communitySaveMessages.lengthError
            : communitySaveMessages.sendError,
    [
      tLogin,
      communitySaveMessages.lengthError,
      communitySaveMessages.sendError,
    ],
  );

  /** The mail goes out without a logo that failed. A message tells of it. */
  const settledLogoAnswers = useCallback(async () => {
    const logo = await settledLogo();
    return logo.ok ? logo.answers : {};
  }, [settledLogo]);

  const sendSaveLink = async (
    email: string,
    returnPath: string,
    step: CreateFlowStep | null,
  ) => {
    rememberLoginEmail(email);
    const saveId = crypto.randomUUID();
    const logoAnswers = await settledLogoAnswers();
    const takesDraft = draftGoesTo(email);
    const result = await requestMagicLink(
      email,
      safeInternalPath(withDraftSaveId(returnPath, saveId)),
      {
        ...buildCreateFlowDraftPayload(
          { ...latestRef.current.state, ...logoAnswers },
          step,
        ),
        communitySaveEmail: email,
      },
    );
    // The new link replaces the first one, which no longer works. Its return
    // would take the other tab's draft for the one that was sent, or an older one.
    if (
      result.ok &&
      takesDraft &&
      !latestRef.current.isBesideOtherDraft &&
      !latestRef.current.isDraftRefused
    ) {
      setTransferPendingFlag(saveId);
    }
    return result;
  };

  // A template opened on its own shows nothing of a draft this browser holds.
  const hasSomethingToSave =
    !isDirectTemplateReviewEntry(pathname, searchParams) &&
    (!isDescribingFinishedRule || hasDescription) &&
    !isInvitingToRule &&
    (uploadBusy ||
      shouldOfferCreateFlowSaveAndExit(
        currentStep,
        createFlowStateHasAnswers(state),
      ));
  /**
   * The label only. `leave` waits for the draft itself, or it would save a page
   * that is still empty.
   */
  const hasDraftToSave =
    hasSomethingToSave ||
    (!isInvitingToRule &&
      (!isDescribingFinishedRule ||
        Boolean(storedOrShownState.communityContext?.trim())) &&
      !isDirectTemplateReviewEntry(pathname, searchParams) &&
      shouldOfferCreateFlowSaveAndExit(
        currentStep,
        createFlowStateHasAnswers(storedOrShownState),
      ));
  /** Saving empties the page before the next one opens. Keep the label. */
  const [isLeaving, setIsLeaving] = useState(false);

  /** Until the browser takes an answer again. */
  const [isNoRoomClosed, setIsNoRoomClosed] = useState(false);
  if (isNoRoomClosed && !isDraftRefused) setIsNoRoomClosed(false);

  const leaveToHome = () => router.push(CREATE_ROUTES.root);

  /** Set while leaving, so a second press does not open Home over Profile. */
  const leavingRef = useRef(false);
  /** A press that waits for the session and the draft, or for a picture. */
  const isExitWaitingRef = useRef(false);
  /** A press during a send. Who was not reached is only known at its end. */
  const isExitAfterSendRef = useRef(false);
  const isSendingInvites =
    currentStep === "confirm-stakeholders" && isPublishing && !skippingInvites;

  /** The browser's copy has neither a picture on its way up nor a lost one. */
  const isKeptByPicture = () => {
    if (latestRef.current.uploadBusy) {
      isExitWaitingRef.current = true;
      return true;
    }
    return hasUploadFailed();
  };

  /** Takes the draft along, back to the step it was left on. */
  const returnPath =
    templateReviewSlug != null
      ? `/create/review-template/${encodeURIComponent(templateReviewSlug)}?syncDraft=1`
      : returnToCard
        ? createFlowStepPathWithSyncDraft("review")
        : `${pathname || CREATE_ROUTES.createRoot}?${CREATE_FLOW_SYNC_DRAFT_QUERY}=${CREATE_FLOW_SYNC_DRAFT_VALUE}`;

  const keepSaveEmail = (sentTo: string) => {
    if (draftGoesTo(sentTo)) updateState({ communitySaveEmail: sentTo });
  };

  /** @returns False when the person is still on the step. */
  const saveGuestDraftAndLeave = async (): Promise<boolean> => {
    if (isKeptByPicture()) return false;
    const email = state.communitySaveEmail?.trim().toLowerCase() ?? "";

    if (
      !hasTransferPendingFlag() ||
      !isValidCreateFlowSaveEmail(email) ||
      !draftGoesTo(email)
    ) {
      openLogin({
        variant: "saveProgress",
        nextPath: returnPath,
        onDismiss: leaveToHome,
        onSent: keepSaveEmail,
      });
      return false;
    }

    const result = await sendSaveLink(
      email,
      returnPath,
      returnToCard ? "review" : currentStep,
    );
    // Too soon, not failed. The earlier email's link still works, but what was
    // written since is nowhere when the browser has no room for it.
    if (
      result.ok === false &&
      (!result.retryAfterMs || latestRef.current.isDraftRefused)
    ) {
      setDraftSaveBannerMessage(saveLinkErrorCopy(result));
      return false;
    }
    // The browser keeps the newest answers, but not the words in an open dialog.
    if (isKeptByPicture() || isCreateDialogOpen()) return false;
    saveLinkSentMessage.leave(email);
    leaveToHome();
    return true;
  };

  const leave = async () => {
    if (isDirectTemplateReviewEntry(pathname, searchParams)) {
      leaveToHome();
      return;
    }
    if (!sessionResolved || !draftRead) {
      isExitWaitingRef.current = true;
      return;
    }
    if (uploadBusy) {
      isExitWaitingRef.current = true;
      return;
    }
    if (currentStep === "completed") {
      runCompletedStepExit({
        clearState,
        clearAnonymousCreateFlowStorage,
        router,
      });
      return;
    }
    if (isSendingInvites) {
      isExitWaitingRef.current = true;
      isExitAfterSendRef.current = true;
      return;
    }
    if (isInvitingToRule) {
      await leaveInviting(leaveToHome);
      return;
    }
    if (!hasSomethingToSave) {
      if (isDescribingFinishedRule) {
        finishedRef.current = true;
        clearState();
      }
      leaveToHome();
      return;
    }
    if (isEditingFinishedRule && reopenedStatus === "failed") retryReopening();
    if (
      isEditingFinishedRule &&
      (reopenedStatus === "failed" || reopenedStatus === "loading")
    ) {
      isExitWaitingRef.current = true;
      return;
    }

    // Saved already by a send that did not reach everyone: the Rule holds no
    // addresses, and leaving empties the only copy of them.
    const isSavedRule = sessionUser && editingPublishedRuleIdTrimmed !== "";
    if (isSavedRule && !(await mayLeaveUnsent())) return;

    leavingRef.current = true;
    setIsLeaving(true);
    let hasLeft = false;
    try {
      const outcome = await saveAndLeave();
      if (outcome === "uploading") isExitWaitingRef.current = true;
      if (outcome === "unchecked") setPublishBannerMessage(null);
      if (outcome === "loggedOut") {
        // Answers given before the account's draft was read are laid over it
        // when the step loads again. Sent along, they would count as another draft.
        // Changes to a finished Rule are never laid over it, so they go along.
        // What the browser did not store has no other way to come back.
        const isUnread =
          sessionUser &&
          !isDraftRefused &&
          !state.editingPublishedRuleId?.trim() &&
          isAccountDraftUnread(sessionUser.id);
        openLogin({
          variant: "default",
          nextPath: isUnread
            ? (pathname ?? CREATE_ROUTES.createRoot)
            : returnPath,
        });
      }
      hasLeft =
        outcome === "left" ||
        (outcome === "refused" && (await saveGuestDraftAndLeave()));
    } catch {
      setDraftSaveBannerMessage(
        isDraftRefused
          ? messages.create.topNav.draftSaveNoRoomDescription
          : messages.create.topNav.draftSaveBannerDescription,
      );
    } finally {
      if (!hasLeft) {
        leavingRef.current = false;
        setIsLeaving(false);
      }
    }
  };

  const handleExit = () => {
    if (leavingRef.current) return;
    knownUploadFailureRef.current = uploadFailure;
    knownNewerVersionRef.current = newerVersion;
    void leave();
  };

  useEffect(() => {
    if (!isExitWaitingRef.current || !sessionResolved || !draftRead) return;
    if (uploadBusy || isSendingInvites || leavingRef.current) return;
    if (isEditingFinishedRule && reopenedStatus === "loading") return;
    isExitWaitingRef.current = false;
    const isAfterSend = isExitAfterSendRef.current;
    isExitAfterSendRef.current = false;
    // The press came before the message. It needs another one to go on.
    if (reopenedStatus === "failed" || reopenedStatus === "closed") return;
    if (newerVersion && newerVersion !== knownNewerVersionRef.current) return;
    const reachedAll =
      isInvitingToRule && !hasUnsentWords && !publishBannerMessage;
    // The page now says who was not reached, or asks for a login.
    if (isAfterSend && !reachedAll) return;
    if (isKeptByPicture()) return;
    void leave();
  });

  const templatePathRedirect = templatePathSkippedCommunityRedirect(
    currentStep,
    templatePathFromState(state)?.mode,
  );

  useEffect(() => {
    if (!templatePathRedirect) return;
    router.replace(createFlowStepPath(templatePathRedirect));
  }, [router, templatePathRedirect]);

  useEffect(() => {
    if (templatePathRedirect) return;
    if (
      sessionResolved &&
      sessionUser &&
      currentStep === "community-save"
    ) {
      router.replace(CREATE_ROUTES.review);
    }
  }, [sessionResolved, sessionUser, currentStep, router, templatePathRedirect]);

  useEffect(() => {
    clearAttempted();
  }, [currentStep, clearAttempted]);

  useEffect(() => {
    const onConflict = () => setTabConflictBanner((n) => n + 1);
    window.addEventListener(CREATE_FLOW_DRAFT_TAB_CONFLICT_EVENT, onConflict);
    return () => {
      window.removeEventListener(
        CREATE_FLOW_DRAFT_TAB_CONFLICT_EVENT,
        onConflict,
      );
    };
  }, []);

  useEffect(() => {
    const onOffline = () => setConnection("offline");
    const onOnline = () => setConnection("restored");
    if (!navigator.onLine) onOffline();
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  useEffect(() => {
    if (currentStep !== "community-save") {
      setCommunitySaveMagicLinkError(null);
      setCommunitySaveMagicLinkSubmitting(false);
    }
  }, [currentStep]);

  /** True when opening `last` here would lose the draft on this page. */
  const holdsOtherDraft = useCallback(
    (last: StoredLastPublishedRule) =>
      !state.editingPublishedRuleId?.trim() &&
      (isStoredDraftUnreadable() ||
        // The account holds this one unchanged, so nothing is lost.
        (draftSource !== "account" &&
          // These come from a key of their own, before the draft.
          createFlowStateHasAnswers({
            ...state,
            coreValueDetailsByChipId: undefined,
          }) &&
          // A picked logo that is still only in this browser is not compared.
          (Boolean(
            state.communityAvatarFileName && !state.communityAvatarUrl,
          ) ||
            publishedRuleEditWouldReplaceDraft(state, last)))),
    [state, draftSource],
  );

  // Stands before the effect that opens a finished Rule, whose words win.
  useStoredWordsInEarlierDraft(state, updateState, currentStep);

  // By an address, or when another tab starts a draft, these pages can meet a
  // draft that nobody agreed to delete. The finished Rule's page asks first.
  useEffect(() => {
    if (!isFinishedRulePage || !draftRead || finishedRef.current) return;
    const last = readLastPublishedRule();
    if (!last || !holdsOtherDraft(last)) return;
    const stored = readAnonymousCreateFlowStateUntracked();
    // After a yes the edit is stored first and shown a moment later.
    if (stored.editingPublishedRuleId?.trim() === last.id) return;
    // A login link decides itself which draft goes on.
    const isTransferDue =
      searchParams.get(CREATE_FLOW_SYNC_DRAFT_QUERY) ===
        CREATE_FLOW_SYNC_DRAFT_VALUE || hasTransferPendingFlag();
    if (sessionUser && isTransferDue) return;
    finishedRef.current = true;
    router.replace(CREATE_ROUTES.completed);
  }, [
    isFinishedRulePage,
    draftRead,
    holdsOtherDraft,
    searchParams,
    sessionUser,
    router,
  ]);

  // Without the Rule's id, the first change on such a page would count as
  // another draft, and a save would make a second Rule.
  const mustOpenRule =
    isFinishedRulePage &&
    currentStep !== "confirm-stakeholders" &&
    editingPublishedRuleIdTrimmed === "" &&
    draftRead;
  useEffect(() => {
    if (!isEditingFinishedRule && !mustOpenRule) {
      if (!isFinishedRulePage) finishedRef.current = false;
      return;
    }
    if (finishedRef.current) return;
    const last = readLastPublishedRule();
    if (!last || holdsOtherDraft(last)) return;
    const editingId = state.editingPublishedRuleId?.trim() ?? "";
    // This tab's own copy may fill the page before the server has answered.
    if (reopenedStatus !== "ready" && editingId !== last.id) return;
    const titleOk =
      typeof state.title === "string" && state.title.trim().length > 0;
    const sectionsClear = (state.sections?.length ?? 0) === 0;
    const patch = createFlowStateFromPublishedRule(last);
    const pinPatch = methodSectionsPinsFromPublishedHydratePatch(patch);
    const needsPinMerge = METHOD_FACET_API_SECTION_IDS.some(
      (key) =>
        pinPatch[key] === true &&
        state.methodSectionsPinCommitted?.[key] !== true,
    );
    /**
     * Skip repeat merges once template `sections` are cleared **and** published
     * facet selections are present. Without the selection check, TopNav **Edit**
     * (`sections: []` before navigate) matched only `sectionsClear` and skipped
     * the merge — method-card steps saw empty `selected*Ids` until a confirm.
     *
     * Still merge {@link methodSectionsPinsFromPublishedHydratePatch}: selections
     * may already match draft state while compact CardStack pins stayed false
     * (pins are normally set only on facet **Confirm**).
     *
     * Without an id this is a draft with the Rule's own words, which gets the
     * id here. A finished edit has none either, and `finishedRef` stops above.
     *
     * With the id, an empty name is one the person has just cleared.
     */
    if (
      editingId !== "" &&
      (titleOk || editingId === last.id) &&
      sectionsClear &&
      !isPublishedRuleHydratePatchIncomplete(state, patch)
    ) {
      if (needsPinMerge) {
        updateState({
          methodSectionsPinCommitted: {
            ...state.methodSectionsPinCommitted,
            ...pinPatch,
          },
        });
      }
      return;
    }
    updateState({
      ...(editingId ? {} : NOT_FROM_ACCOUNT_DRAFT),
      ...patch,
      methodSectionsPinCommitted: {
        ...state.methodSectionsPinCommitted,
        ...pinPatch,
      },
    });
  }, [
    isEditingFinishedRule,
    isFinishedRulePage,
    mustOpenRule,
    reopenedStatus,
    holdsOtherDraft,
    updateState,
    state.editingPublishedRuleId,
    state.title,
    state.methodSectionsPinCommitted,
    state.sections?.length,
    state.customMethodCardMetaById,
  ]);

  useEffect(() => {
    if (currentStep !== "confirm-stakeholders") {
      invitesDoneRef.current = false;
      setSentInvites(null);
      return;
    }
    if (!manageStakeholdersIntent || invitesDoneRef.current) return;
    if (editingPublishedRuleIdTrimmed.length > 0) return;
    const last = readLastPublishedRule();
    if (!last) {
      router.replace(CREATE_ROUTES.completed);
      return;
    }
    if (holdsOtherDraft(last)) return;
    const patch = createFlowStateFromPublishedRule(last);
    const pinPatch = methodSectionsPinsFromPublishedHydratePatch(patch);
    updateState({
      ...NOT_FROM_ACCOUNT_DRAFT,
      ...patch,
      // Typed for the draft this Rule replaces, so nobody is invited to it.
      stakeholderEmails: undefined,
      inviteMessage: undefined,
      failedInviteEmails: undefined,
      inviteAttempt: undefined,
      methodSectionsPinCommitted: {
        ...state.methodSectionsPinCommitted,
        ...pinPatch,
      },
    });
  }, [
    currentStep,
    holdsOtherDraft,
    manageStakeholdersIntent,
    editingPublishedRuleIdTrimmed.length,
    setSentInvites,
    router,
    updateState,
    state.methodSectionsPinCommitted,
  ]);

  useEffect(() => {
    if (currentStep === "completed") return;
    setCompletedNotices({});
    // The browser's Back leads to another step while Share is open.
    setShareModalOpen(false);
  }, [currentStep]);

  // The step shows its own failure, which must not follow the person as a toast.
  useEffect(() => {
    if (currentStep !== "community-save") return;
    return () => setCommunitySaveMagicLinkError(null);
  }, [currentStep]);

  const { start: startSaveLinkMessage, ...saveLinkMessage } = useSaveLinkMessage({
    onCard: currentStep === "review" || returnToCard !== null,
    send: (email) =>
      sendSaveLink(email, createFlowStepPathWithSyncDraft("review"), "review"),
  });

  /**
   * Set by a press before the session answers. Someone signed in has no use for
   * a link, and one sent now would carry less than their account holds.
   */
  const waitingSaveRef = useRef(false);

  const handleCommunitySaveMagicLinkSubmit = useCallback(async (
    formEl?: HTMLFormElement | null,
  ) => {
    if (communitySaveSendingRef.current) return;
    if (!sessionResolved) {
      waitingSaveRef.current = true;
      return;
    }
    if (sessionUser) return;
    setCommunitySaveMagicLinkError(null);
    const namedEmail = formEl?.elements.namedItem("email");
    const emailField =
      namedEmail instanceof HTMLInputElement
        ? namedEmail
        : typeof document === "undefined"
          ? null
          : document.querySelector<HTMLInputElement>(
              `input[name="email"][form="${CREATE_FLOW_COMMUNITY_SAVE_FORM_ID}"]`,
            );
    const raw =
      emailField != null ? emailField.value : state.communitySaveEmail;
    if (typeof raw !== "string" || !isValidCreateFlowSaveEmail(raw)) return;
    const trimmed = raw.trim().toLowerCase();

    rememberLoginEmail(trimmed);
    communitySaveSendingRef.current = true;
    setCommunitySaveMagicLinkSubmitting(true);
    try {
      const stepAfterSave = getNextStep("community-save");
      const segment = stepAfterSave ?? "review";
      const saveId = crypto.randomUUID();
      const nextPath = safeInternalPath(
        withDraftSaveId(createFlowStepPathWithSyncDraft(segment), saveId),
      );
      const logoAnswers = await settledLogoAnswers();
      if (latestRef.current.currentStep !== currentStep) return;
      const draftPayload = buildCreateFlowDraftPayload(
        { ...latestRef.current.state, ...logoAnswers },
        currentStep,
      );
      // Beside another tab's draft, that one stays the stored one.
      if (!latestRef.current.isBesideOtherDraft) {
        writeAnonymousCreateFlowState({
          ...draftPayload,
          communitySaveEmail: trimmed,
        });
      }
      const takesDraft = draftGoesTo(trimmed);
      const result = await requestMagicLink(trimmed, nextPath, {
        ...draftPayload,
        communitySaveEmail: trimmed,
      });
      if (result.ok === false) {
        setCommunitySaveMagicLinkError(saveLinkErrorCopy(result));
        return;
      }
      if (
        takesDraft &&
        !latestRef.current.isBesideOtherDraft &&
        !latestRef.current.isDraftRefused
      ) {
        setTransferPendingFlag(saveId);
      }
      updateState({ communitySaveEmail: trimmed });
      startSaveLinkMessage(trimmed);
      open("main", goToNextStep);
    } catch {
      setCommunitySaveMagicLinkError(communitySaveMessages.sendError);
    } finally {
      communitySaveSendingRef.current = false;
      setCommunitySaveMagicLinkSubmitting(false);
    }
  }, [
    state.communitySaveEmail,
    currentStep,
    sessionResolved,
    sessionUser,
    settledLogoAnswers,
    communitySaveMessages.sendError,
    updateState,
    open,
    goToNextStep,
    saveLinkErrorCopy,
    startSaveLinkMessage,
  ]);

  useEffect(() => {
    if (!sessionResolved || !waitingSaveRef.current) return;
    waitingSaveRef.current = false;
    if (currentStep === "community-save") {
      void handleCommunitySaveMagicLinkSubmit();
    }
  }, [sessionResolved, currentStep, handleCommunitySaveMagicLinkSubmit]);

  const isFinalReviewLike =
    currentStep === "final-review" || currentStep === "edit-rule";
  const isEditRuleStep = currentStep === "edit-rule";
  /**
   * Two-column question-and-options: below `lg` main scrolls; at `lg+` only the
   * right column scrolls. After See all Decisions is one column, a deck, and
   * main scrolls again.
   */
  const isSelectSplitScrollStep = createFlowStepUsesSelectSplitScroll(
    currentStep,
  );

  /** The shells set where a step starts. Centered from here, a tall step would lose its top. */
  const mainContentClass = isRulePage
    ? "items-stretch tall:overflow-y-auto tall:lg:overflow-hidden"
    : isSelectSplitScrollStep
      ? "items-start justify-start tall:overflow-y-auto tall:lg:min-h-0 tall:lg:items-stretch tall:lg:overflow-hidden tall:lg:has-[[data-create-flow-deck]]:items-start tall:lg:has-[[data-create-flow-deck]]:overflow-y-auto"
      : "items-start justify-center tall:overflow-y-auto";
  /** A row would hold a finished Rule to one screen, and its color would end there. */
  const mainResponsiveLayout = isRulePage
    ? "max-lg:flex-col max-lg:justify-start lg:flex-row lg:justify-center"
    : "max-md:flex-col max-md:items-center max-md:justify-start md:flex-row md:justify-center";
  /** Null while `?ruleId=` is still loading another Rule. */
  const finishedRuleIdParam = searchParams.get("ruleId");
  const finishedRule =
    isCompletedStep &&
    storedFinishedRule &&
    (!finishedRuleIdParam || finishedRuleIdParam === storedFinishedRule.id)
      ? storedFinishedRule
      : null;
  const isCopyReady =
    isCompletedStep &&
    (Boolean(finishedRule?.copiedFromTitle) ||
      searchParams.get(CREATE_FLOW_COPIED_QUERY) === CREATE_FLOW_COPIED_VALUE);
  const canShareFinishedRule = finishedRule !== null && !isCopyReady;
  const completedSurfaceClass = isRulePage
    ? "bg-[var(--section-surface)]"
    : "";
  const completedSurfaceStyle = isRulePage
    ? ({
        "--section-surface": isCopyReady
          ? "var(--color-surface-invert-brand-lavender)"
          : ruleSurfaceColor(
              isReadRulePage
                ? { surfaceColor: state.previewSurfaceColor }
                : finishedRule?.document,
            ),
      } as CSSProperties)
    : undefined;
  const hasProgressBar =
    !isRulePage &&
    !isTemplateReviewRoute &&
    !isCreateTemplatesPickerRoute &&
    currentStep !== "edit-rule" &&
    reviewReturnTarget !== "edit-rule" &&
    !isDescribingFinishedRule;
  const proportionBarProgress = getProportionBarProgressForCreateFlowStep(
    draftStep ?? currentStep,
  );
  const hasCommunityLogo =
    (typeof state.communityAvatarUrl === "string" &&
      state.communityAvatarUrl.trim().length > 0) ||
    (typeof state.communityAvatarFileName === "string" &&
      state.communityAvatarFileName.trim().length > 0);

  /**
   * Custom Rule stage "confirm selection" steps: all five render the same
   * primary footer button, differing only by disable predicate and label.
   * Driving JSX from a config keeps the five sites aligned — adding a new
   * selection screen means one row here, not a new branch below.
   */
  const customRuleConfirmFooter: CustomRuleConfirmFooterStep | undefined =
    currentStep != null
      ? CUSTOM_RULE_CONFIRM_FOOTER_STEP_BY_STEP.get(currentStep)
      : undefined;
  /** Method-card steps tolerate `reviewReturn={edit-rule}` when `edit-rule ∉ FLOW_STEP_ORDER` makes `nextStep` null. Core values stay gated on linear `nextStep`. */
  const showCustomRuleFooterConfirm =
    Boolean(customRuleConfirmFooter) &&
    (nextStep != null ||
      (reviewReturnTarget != null &&
        methodCardFacetSectionForConfirmStep(customRuleConfirmFooter.step) !=
          undefined));

  const footerMessage = createFlowFooterMessage(
    currentStep,
    state,
    messages.create.customRule.recommendations.missingParts,
  );
  const footerMessageId = footerMessage?.message
    ? CREATE_FLOW_FOOTER_MESSAGE_ID
    : undefined;

  const noRoomWayOut = isEditRuleStep
    ? { description: create.topNav.noRoomEditDescription }
    : sessionUser !== null || editingPublishedRuleIdTrimmed !== ""
      ? { description: create.topNav.noRoomExitDescription }
      : {
          description: create.topNav.noRoomLogInDescription,
          actionLabel: create.topNav.noRoomLogIn,
          onAction: () =>
            openLogin({
              variant: "saveProgress",
              nextPath: returnPath,
              onSent: keepSaveEmail,
            }),
        };

  /** Only the newest is on screen (`CreateFlowToast`). */
  const toasts: Array<{
    key: string;
    status: "default" | "danger" | "positive" | "warning";
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
    /** Missing on what stays until it is solved. */
    onClose?: () => void;
  }> = [
    // The whole Rule has none of the buttons it names. It waits on Review.
    isDraftRefused && !isNoRoomClosed && hasSomethingToSave && !isReadRulePage
      ? {
          key: "noRoom",
          status: "danger" as const,
          title: create.topNav.noRoomTitle,
          ...noRoomWayOut,
          onClose: () => setIsNoRoomClosed(true),
        }
      : null,
    reopenedStatus === "failed" || reopenedStatus === "loggedOut"
      ? {
          key: `reopenRule-${isSaveStopped ? "save" : reopenedStatus}`,
          status: "danger" as const,
          title: isSaveStopped
            ? create.topNav.draftSaveBannerTitle
            : create.draftHydration.ruleNotLoadedTitle,
          description: isSaveStopped
            ? isDraftRefused
              ? create.topNav.draftSaveNoRoomDescription
              : create.topNav.draftSaveBannerDescription
            : create.draftHydration.ruleNotLoadedDescription,
          ...(reopenedStatus === "failed"
            ? {
                actionLabel: create.draftHydration.loadFailedRetry,
                onAction: retryReopening,
              }
            : {
                actionLabel: create.draftHydration.ruleNotLoadedLogIn,
                onAction: () =>
                  openLogin({ variant: "default", nextPath: loginReturnPath }),
              }),
        }
      : null,
    reopenedStatus === "closed"
      ? {
          key: "reopenRule-closed",
          status: "danger" as const,
          title: create.draftHydration.ruleClosedTitle,
          description: create.draftHydration.ruleClosedDescription,
          actionLabel: create.draftHydration.ruleClosedUseForNewRule,
          onAction: startNewRuleFromEdit,
        }
      : null,
    newerVersion
      ? {
          key: `ruleNewer-${newerVersion}`,
          status: "warning" as const,
          title: create.draftHydration.ruleNewerTitle,
          description: create.draftHydration.ruleNewerDescription,
          onClose: acceptNewerRule,
        }
      : null,
    // The logo step and Customize say it themselves.
    uploadFailure && currentStep !== "community-upload" && !customizeDialog
      ? {
          key: "logoUpload",
          status: "danger" as const,
          title: messages.create.upload.logoFailedTitle,
          ...(uploadFailure.reason === "failed"
            ? {
                description: messages.create.upload.logoFailedDescription,
                actionLabel: messages.logoUpload.tryAgain,
                onAction: retryLogoUpload,
              }
            : { description: messages.logoUpload[uploadFailure.reason] }),
          onClose: cancelLogoUpload,
        }
      : null,
    draftSaveBannerMessage
      ? {
          key: "draftSave",
          status: "danger" as const,
          title: messages.create.topNav.draftSaveBannerTitle,
          description: draftSaveBannerMessage,
          onClose: () => setDraftSaveBannerMessage(null),
        }
      : null,
    publishBannerMessage
      ? {
          key: "publish",
          status: "danger" as const,
          title:
            publishBannerTitle ??
            messages.create.reviewAndComplete.publish.publishBannerTitle,
          description: publishBannerMessage,
          onClose: () => setPublishBannerMessage(null),
        }
      : null,
    templateReviewApplyError
      ? {
          key: "templateApply",
          status: "danger" as const,
          title: messages.create.templateReview.errors.applyFailed,
          description: templateReviewApplyError,
          onClose: () => setTemplateReviewApplyError(null),
        }
      : null,
    tabConflictBanner
      ? {
          key: `tabConflict-${tabConflictBanner}`,
          status: "warning" as const,
          title: messages.create.draftHydration.tabConflictTitle,
          description: messages.create.draftHydration.tabConflictDescription,
          onClose: () => setTabConflictBanner(0),
        }
      : null,
    connection === "offline"
      ? {
          key: "offline",
          status: "warning" as const,
          title: messages.create.topNav.offlineTitle,
          description: isDraftRefused
            ? undefined
            : messages.create.topNav.offlineDescription,
          onClose: () => setConnection(null),
        }
      : null,
    connection === "restored"
      ? {
          key: "backOnline",
          status: "positive" as const,
          title: messages.create.topNav.backOnlineTitle,
          description: isDraftRefused
            ? undefined
            : messages.create.topNav.backOnlineDescription,
          onClose: () => setConnection(null),
        }
      : null,
    ...(["share", "export", "agreement"] as const).map((about) => {
      const notice = completedNotices[about];
      return notice
        ? {
            key: `completedFlow-${notice.key}-${notice.shown}`,
            status: notice.status,
            title: notice.title,
            description: notice.description,
            onClose: () => showCompletedNotice(about, null),
          }
        : null;
    }),
  ].filter((b): b is NonNullable<typeof b> => b !== null);

  const lastPublishedRuleId = readLastPublishedRule()?.id ?? null;

  // Share loads its details again whenever one of these two changes.
  const handleCloseShare = useCallback(() => setShareModalOpen(false), []);
  const handleShareLogin = useCallback(
    () =>
      openLogin({
        variant: "share",
        // The mail opens a new tab, which does not know the Rule.
        nextPath: lastPublishedRuleId
          ? createCompletedPath({
              ruleId: lastPublishedRuleId,
              [CREATE_FLOW_COMPLETED_SHARE_QUERY]:
                CREATE_FLOW_COMPLETED_SHARE_VALUE,
            })
          : CREATE_ROUTES.completed,
      }),
    [lastPublishedRuleId, openLogin],
  );

  return (
    <div
      className={`${CREATE_FLOW_VIEWPORT_FRAME_CLASS} bg-black`}
      style={completedSurfaceStyle}
    >
      <Suspense fallback={null}>
        <CreateFlowPendingAvatarFlush
          sessionUser={sessionUser}
          sessionResolved={sessionResolved}
        />
      </Suspense>
      {shareModalOpen && sessionUser === null && lastPublishedRuleId ? (
        <ShareGuest
          onClose={handleCloseShare}
          ruleId={lastPublishedRuleId}
          onRequestLogin={() => openLogin({ nextPath: pathname })}
          onLogInToInvite={() =>
            // Profile asks whether to keep the Rule, whichever browser opens the mail.
            openLogin({ variant: "share", nextPath: "/profile" })
          }
          onLogInToKeep={() =>
            openLogin({ variant: "keepRule", nextPath: "/profile" })
          }
        />
      ) : (
        <Share
          isOpen={shareModalOpen}
          onClose={handleCloseShare}
          ruleId={lastPublishedRuleId}
          onRequestLogin={handleShareLogin}
        />
      )}
      {confirmDialog}
      <TemplateCustomizeDialog
        isOpen={customizeDialog !== null}
        templateTitle={customizeDialog?.templateTitle ?? ""}
        valuesCount={customizeDialog?.valuesCount ?? 0}
        cardsCount={customizeDialog?.cardsCount ?? 0}
        initialTitle={customizeDialog?.initial.title ?? ""}
        initialDescription={customizeDialog?.initial.communityContext ?? ""}
        initialPlace={customizeDialog?.initial ?? NO_PLACE}
        hideName={Boolean(customizeDialog?.initial.title.trim())}
        hideLogo={customizeDialog?.initial.hasLogo ?? false}
        hideDescription={Boolean(
          customizeDialog?.initial.communityContext.trim(),
        )}
        hidePlace={Boolean(
          customizeDialog?.initial.communityLocation?.trim(),
        )}
        onClose={closeCustomizeDialog}
        onContinue={confirmCustomizeDialog}
      />
      <CreateFlowTopNav
        hasShare={canShareFinishedRule}
        hasExport={canShareFinishedRule}
        hasEdit={finishedRule !== null}
        hasExit={!isEditRuleStep && !isTemplateReviewRoute}
        onLogoClick={(event) => {
          const losesInvites =
            isInvitingToRule && isBesideOtherDraft && hasUnsentWords;
          if (!losesInvites || !isPlainClick(event)) {
            onLogoClick(event);
            return;
          }
          // As Exit there: it waits for a send and asks about unsent words.
          event.preventDefault();
          handleExit();
        }}
        saveDraftOnExit={hasDraftToSave || isLeaving}
        onShare={
          isCompletedStep ? () => void handleOpenCompletedShareModal() : undefined
        }
        onSelectExportFormat={
          isCompletedStep ? onCompletedExportFormat : undefined
        }
        onEdit={
          isCompletedStep
            ? () => {
                void (async () => {
                  if (!(await editFinishedRule())) return;
                  router.push(createFlowStepPath("edit-rule"));
                })();
              }
            : undefined
        }
        onExit={
          isReadRulePage
            ? goBack(() => returnToReview(reviewReturnTarget ?? "final-review"))
            : handleExit
        }
        exitLabel={
          isReadRulePage
            ? messages.common.buttons.back
            : !isCompletedStep
              ? undefined
              : isCopyReady
                ? messages.create.topNav.saveAndExit
                : create.reviewAndComplete.completed.done
        }
        palette={isRulePage ? "inverse" : undefined}
        className={`relative z-[210] shrink-0 ${completedSurfaceClass}`.trim()}
      />
      {currentStep === "community-save" ? (
        <form
          id={CREATE_FLOW_COMMUNITY_SAVE_FORM_ID}
          className="hidden"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            markAttempted();
            void handleCommunitySaveMagicLinkSubmit(e.currentTarget);
          }}
        />
      ) : null}
      {currentStep === "community-name" ||
      currentStep === "community-context" ||
      currentStep === "community-place" ? (
        <form
          id={CREATE_FLOW_TEXT_STEP_FORM_ID}
          className="hidden"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            markAttempted();
            if (isCommunityNameStepBlocked(currentStep, state.title)) {
              const [nameField] = e.currentTarget.elements;
              // Phones open the keyboard only for a focus during the press.
              if (nameField instanceof HTMLInputElement) {
                nameField.focus({ preventScroll: true });
              }
              return;
            }
            if (
              isCommunityContextStepBlocked(
                currentStep,
                state.communityContext,
              )
            ) {
              return;
            }
            if (isDescribingFinishedRule) {
              confirmDescription();
              return;
            }
            if (currentStep === "community-place") confirmPlace();
            open("main", () => {
              if (returnToCard) returnToCard({ keep: true });
              else goToNextStep();
            });
          }}
        />
      ) : null}
      <main
        id={MAIN_CONTENT_ID}
        ref={mainRef}
        tabIndex={-1}
        data-create-flow-main
        className={`flex min-w-0 flex-1 w-full tall:min-h-0 max-w-full overflow-x-clip outline-none ${CREATE_FLOW_SCROLL_REGION_CLASS} ${mainContentClass} ${mainResponsiveLayout}`}
      >
        <CommunitySaveErrorProvider value={communitySaveErrorValue}>
          <CreateFlowFinishingProvider finishing={isPublishing}>
            <CompletedNoticeContext.Provider value={completedNotice}>
              <CommunityPlaceAnswerProvider value={placeAnswerValue}>
                {templatePathRedirect ? null : children}
              </CommunityPlaceAnswerProvider>
            </CompletedNoticeContext.Provider>
          </CreateFlowFinishingProvider>
        </CommunitySaveErrorProvider>
      </main>
      <CreateFlowStepArrival
        mainRef={mainRef}
        pathname={pathname}
        reviewReturnTarget={reviewReturnTarget}
      />
      <div className={`relative z-[2] shrink-0 ${completedSurfaceClass}`.trim()}>
        <div
          id={CREATE_FLOW_NOTICES_ID}
          className={`flex flex-col ${
            hasProgressBar
              ? "border-black has-[[role=alert]]:border-b-[length:var(--space-200)]"
              : ""
          }`}
        >
          {guestClaims}
          {isSessionLate && (
            <CreateFlowToast
              status="default"
              title={create.draftHydration.loadingSavedProgress}
              hasBodyText={false}
              hasLeadingIcon={false}
              hasTrailingIcon={false}
            />
          )}
          <Suspense fallback={null}>
            <PostLoginDraftTransfer
              sessionUser={sessionUser}
              onSendInvites={() => setMustSendInvites(true)}
            />
          </Suspense>
          <Suspense fallback={null}>
            <SignedInDraftHydration
              sessionUser={sessionUser}
              sessionResolved={sessionResolved}
            />
          </Suspense>
          <p role="status" className="sr-only">
            {!isPublishing
              ? ""
              : currentStep === "confirm-stakeholders" && !skippingInvites
                ? create.reviewAndComplete.confirmStakeholders.sending
                : create.reviewAndComplete.publish.publishButtonPublishing}
          </p>
          {toasts.map((toast) => (
            <div
              key={toast.key}
              ref={toast.key === "publish" ? publishAlertRef : undefined}
              tabIndex={toast.key === "publish" ? -1 : undefined}
              className="outline-none"
            >
              <CreateFlowToast
                status={toast.status}
                title={toast.title}
                description={toast.description}
                actionLabel={toast.actionLabel}
                onAction={toast.onAction}
                onClose={toast.onClose}
                hasTrailingIcon={toast.onClose !== undefined}
              />
            </div>
          ))}
          {saveLinkMessage.message && currentStep === "review" ? (
            <CreateFlowSaveLinkAlert
              message={saveLinkMessage.message}
              onSendAgain={saveLinkMessage.sendAgain}
              onClose={saveLinkMessage.close}
            />
          ) : null}
        </div>
      </div>
      {!isRulePage && !templatePathRedirect && (
        <CreateFlowFooter
          className="shrink-0"
          hasProgressBar={hasProgressBar}
          proportionBarProgress={proportionBarProgress}
          message={footerMessage?.message}
          shortMessage={footerMessage?.shortMessage}
          messageId={CREATE_FLOW_FOOTER_MESSAGE_ID}
          secondButton={
            isTemplateReviewRoute ? (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button
                  buttonType="ghost"
                  palette="default"
                  size="medium"
                  disabled={isApplyingTemplate || !templateShown}
                  onClick={() => void handleUseTemplateWithoutChanges()}
                >
                  {messages.create.templateReview.footer.useWithoutChanges}
                </Button>
                <Button
                  buttonType="filled"
                  palette="default"
                  size="medium"
                  disabled={isApplyingTemplate || !templateShown}
                  onClick={() => void handleCustomizeTemplate()}
                >
                  {messages.create.templateReview.footer.customize}
                </Button>
              </div>
            ) : (currentStep === "community-name" ||
                currentStep === "community-place") &&
              nextStep ? (
              <Button
                type="submit"
                form={CREATE_FLOW_TEXT_STEP_FORM_ID}
                formNoValidate
                buttonType={
                  currentStep === "community-place" && placeButton === "skip"
                    ? "outline"
                    : "filled"
                }
                palette="default"
                size="medium"
                disabled={isPublishing}
                {...openingBy("main")}
              >
                {
                  footer[
                    currentStep === "community-name" ? "confirmName" : placeButton
                  ]
                }
              </Button>
            ) : currentStep === "community-save" && nextStep ? (
              <div className="flex flex-wrap items-center justify-end gap-3">
                <Button
                  buttonType="outline"
                  palette="default"
                  size="medium"
                  disabled={isPublishing}
                  {...openingBy("skip")}
                  onClick={() => open("skip", goToNextStep)}
                >
                  {footer.skip}
                </Button>
                <Button
                  type="submit"
                  form={CREATE_FLOW_COMMUNITY_SAVE_FORM_ID}
                  formNoValidate
                  buttonType="filled"
                  palette="default"
                  size="medium"
                  disabled={isPublishing}
                  loading={
                    communitySaveMagicLinkSubmitting ||
                    openingBy("main").loading
                  }
                  loadingText={footer.submitEmailSending}
                >
                  {footer.submitEmail}
                </Button>
              </div>
            ) : returnToCard &&
              (currentStep === "setup-questions" ||
                currentStep === "community-upload") ? (
              <Button
                buttonType="filled"
                palette="default"
                size="medium"
                disabled={isPublishing}
                {...openingBy("main")}
                onClick={() => {
                  markCreateFlowInteraction();
                  if (
                    currentStep === "setup-questions" &&
                    !hasTickedSetupTrait(state.setupTraits)
                  ) {
                    updateState({ setupTraits: { ...EMPTY_SETUP_TRAITS } });
                  }
                  open("main", () => returnToCard({ keep: true }));
                }}
              >
                {footer.confirm}
              </Button>
            ) : currentStep === "setup-questions" && nextStep ? (
              hasTickedSetupTrait(state.setupTraits) ? (
                <Button
                  buttonType="filled"
                  palette="default"
                  size="medium"
                  disabled={isPublishing}
                  {...openingBy("main")}
                  onClick={() => {
                    markCreateFlowInteraction();
                    open("main", goToNextStep);
                  }}
                >
                  {footer.continue}
                </Button>
              ) : (
                <Button
                  buttonType="outline"
                  palette="default"
                  size="medium"
                  disabled={isPublishing}
                  {...openingBy("skip")}
                  onClick={() => {
                    markCreateFlowInteraction();
                    updateState({ setupTraits: { ...EMPTY_SETUP_TRAITS } });
                    open("skip", goToNextStep);
                  }}
                >
                  {footer.skip}
                </Button>
              )
            ) : currentStep === "community-upload" && nextStep ? (
              <Button
                buttonType="outline"
                palette="default"
                size="medium"
                disabled={isPublishing}
                {...openingBy("main")}
                onClick={() => open("main", goToNextStep)}
              >
                {uploadBusy || hasCommunityLogo ? footer.continue : footer.skip}
              </Button>
            ) : currentStep === "review" && nextStep ? (
              <Button
                buttonType="filled"
                palette="default"
                size="medium"
                disabled={isPublishing}
                {...openingBy("main")}
                onClick={() => open("main", goToNextStep)}
              >
                {footer.createCustom}
              </Button>
            ) : showCustomRuleFooterConfirm &&
              customRuleConfirmFooter ? (
              <div className="flex flex-wrap items-center justify-end gap-3">
                {customRuleConfirmFooter.step === "core-values" &&
                !reviewReturnTarget &&
                !templatePathFromState(state) ? (
                  <Button
                    buttonType="outline"
                    palette="default"
                    size="medium"
                    disabled={isPublishing}
                    {...openingBy("skip")}
                    onClick={() => open("skip", goToNextStep)}
                  >
                    {footer.skip}
                  </Button>
                ) : null}
                <Button
                  buttonType="filled"
                  palette="default"
                  size="medium"
                  className="not-active:not-hover:motion-change!"
                  aria-describedby={footerMessageId}
                  disabled={
                    isPublishing ||
                    customRuleConfirmFooter.selectionIds(state).length === 0
                  }
                  {...openingBy("main")}
                  onClick={() => {
                    const cf = customRuleConfirmFooter;
                    const facet = methodCardFacetSectionForConfirmStep(cf.step);
                    if (facet != null && cf.selectionIds(state).length > 0) {
                      setMethodSectionsPinCommitted(facet, true);
                    }
                    open("main", () => {
                      if (reviewReturnTarget) returnToReview(reviewReturnTarget);
                      else goToNextStep();
                    });
                  }}
                >
                  {footer[customRuleConfirmFooter.footerMessageKey]}
                </Button>
              </div>
            ) : currentStep === "confirm-stakeholders" ? (
              // One row with Back from 360 up. The margin takes back the footer's
              // gap, which "Finish without inviting" needs for its own padding.
              <div className="flex flex-wrap items-center justify-end gap-x-1 gap-y-3 max-md:-ml-[var(--space-300)] min-[390px]:gap-x-3">
                {isInvitingToRule ? (
                  isInvitingDone ? null : (
                    <Button
                      buttonType="ghost"
                      palette="default"
                      size="small"
                      className={CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS}
                      aria-disabled={isPublishing || undefined}
                      onClick={() => {
                        if (!isPublishing) backToFinishedRule();
                      }}
                    >
                      {create.reviewAndComplete.confirmStakeholders.done}
                    </Button>
                  )
                ) : (
                  <Button
                    buttonType="ghost"
                    palette="default"
                    size="small"
                    className={CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS}
                    disabled={!sessionResolved || !draftRead}
                    // Turned off it would be too gray to read during the send.
                    aria-disabled={isPublishing || undefined}
                    loading={isPublishing && skippingInvites}
                    loadingText={
                      create.reviewAndComplete.publish.publishButtonPublishing
                    }
                    onClick={() => {
                      if (isPublishing) return;
                      setSkippingInvites(true);
                      void handleFinalize({ skipInvites: true });
                    }}
                  >
                    {
                      create.reviewAndComplete.confirmStakeholders
                        .finishWithoutInviting
                    }
                  </Button>
                )}
                <Button
                  buttonType="filled"
                  palette="default"
                  size="small"
                  className={CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS}
                  disabled={
                    !sessionResolved ||
                    !draftRead ||
                    (isPublishing && skippingInvites)
                  }
                  loading={isPublishing && !skippingInvites}
                  loadingText={
                    create.reviewAndComplete.confirmStakeholders.sending
                  }
                  onClick={() => {
                    if (!isInvitingDone) {
                      sendInvitations();
                      return;
                    }
                    backToFinishedRule();
                  }}
                >
                  <SendInvitesLabel list={inviteList} isDone={isInvitingDone} />
                </Button>
              </div>
            ) : nextStep || isFinalReviewLike ? (
              <Button
                buttonType="filled"
                palette="default"
                size="medium"
                aria-describedby={footerMessageId}
                disabled={
                  isPublishing ||
                  isDraftUnread ||
                  ((isEditRuleStep || isDescribingFinishedRule) &&
                    !sessionResolved) ||
                  (isEditingFinishedRule && reopenedStatus !== "ready") ||
                  (currentStep === "final-review" &&
                    isFinalReviewContinueBlocked(state)) ||
                  isCommunityContextStepBlocked(
                    currentStep,
                    state.communityContext,
                  )
                }
                {...(isEditRuleStep ? {} : openingBy("main"))}
                onClick={() => {
                  if (isEditRuleStep) {
                    if (finishedRef.current) return;
                    void handleFinalize();
                    return;
                  }
                  if (currentStep === "final-review") {
                    if (isFinalReviewContinueBlocked(state)) return;
                    open("main", goToNextStep);
                    return;
                  }
                  markAttempted();
                  if (
                    isCommunityStructureStepBlocked(
                      currentStep,
                      state.selectedOrganizationTypeIds,
                      state.selectedMaturityIds,
                    ) ||
                    isCommunitySizeStepBlocked(
                      currentStep,
                      state.selectedCommunitySizeIds,
                    ) ||
                    isCommunityContextStepBlocked(
                      currentStep,
                      state.communityContext,
                    )
                  ) {
                    return;
                  }
                  if (isDescribingFinishedRule) {
                    confirmDescription();
                    return;
                  }
                  // Pressed before the stored draft is on the page.
                  const early = readAnonymousCreateFlowStateUntracked();
                  const savedStep =
                    onFirstStep &&
                    !draftRead &&
                    createFlowStateHasAnswers(early)
                      ? draftStepToContinue(early)
                      : draftStep;
                  open("main", () => {
                    if (returnToCard) returnToCard({ keep: true });
                    else if (reviewReturnTarget) {
                      returnToReview(reviewReturnTarget);
                    } else if (savedStep) {
                      router.push(createFlowStepPath(savedStep));
                    } else goToNextStep();
                  });
                }}
              >
                {currentStep === "final-review"
                  ? footer.continue
                  : isFinalReviewLike || (isDescribingFinishedRule && isPublishing)
                    ? isPublishing
                      ? messages.create.reviewAndComplete.publish
                          .publishButtonPublishing
                      : footer.saveEdit
                    : returnToCard && currentStep === "community-structure"
                      ? footer.confirm
                      : getDefaultFooterLabel(currentStep, footer)}
              </Button>
            ) : null
          }
          backLabel={isEditRuleStep ? footer.cancelEdit : undefined}
          backDisabled={isPublishing}
          isBackReadable={currentStep === "confirm-stakeholders"}
          smallBackOnPhones={currentStep === "confirm-stakeholders"}
          onBackClick={
            isEditRuleStep || isDescribingFinishedRule
              ? cancelEdit
              : isCreateTemplatesPickerRoute
              ? goBack(() => router.push(CREATE_ROUTES.review))
              : isTemplateReviewRoute
              ? goBack(() =>
                  router.push(
                    templateReviewFooterBackToCreateReview
                      ? CREATE_ROUTES.review
                      : readStoredTemplateReviewBackTarget(),
                  ),
                )
              : returnToCard
                ? goBack(() => returnToCard({ keep: false }))
              : isInvitingToRule
                ? backToFinishedRule
              : reviewReturnTarget
                ? goBack(() => returnToReview(reviewReturnTarget))
                : canGoBack()
                  ? goBack(goToPreviousStep)
                  : undefined
          }
        />
      )}
    </div>
  );
}
