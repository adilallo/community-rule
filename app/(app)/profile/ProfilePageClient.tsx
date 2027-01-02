"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { useAuthModal } from "../../contexts/AuthModalContext";
import { useEnabledPages } from "../../contexts/EnabledPagesContext";
import { useTranslation } from "../../contexts/MessagesContext";
import {
  deleteAccount,
  deletePublishedRule,
  deleteShownDraft,
  duplicatePublishedRule,
  fetchAuthSession,
  fetchMyPublishedRules,
  fetchPublishedRuleDetail,
  fetchServerDraftForProfile,
  logout,
  requestEmailChange,
  type MyPublishedRule,
  type PendingGuestRuleForClient,
  type PublishedRuleDetailForClient,
  type ServerDraftForProfile,
} from "../../../lib/create/api";
import {
  downloadStoredRuleAsMarkdown,
  downloadStoredRuleAsPdf,
} from "../../../lib/create/ruleExport";
import {
  lastAccountId,
  leaveDraftCopy,
} from "../../../lib/create/draftAccount";
import { sameCreateFlowDraftSnapshot } from "../../../lib/create/draftHydrationUtils";
import { buildPublishPayload } from "../../../lib/create/buildPublishPayload";
import { INVITE_EMAIL_PATTERN } from "../../../lib/create/parseInviteEmails";
import {
  clearLastPublishedRule,
  finishedAtIso,
  readLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../lib/create/lastPublishedRule";
import {
  isEarlierEditDraft,
  readStoredWords,
} from "../../../lib/create/readStoredWords";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
  CREATE_FLOW_REVIEW_RETURN_QUERY_KEY,
  resumeCreateFlowStep,
} from "../create/utils/flowSteps";
import type { CreateFlowState } from "../create/types";
import {
  clearBrowserRuleData,
  clearTabRuleData,
} from "../create/utils/clearBrowserRuleData";
import { readAnonymousCreateFlowStateUntracked } from "../create/utils/anonymousDraftStorage";
import {
  clearBrowserCopyOfDraft,
  clearCreateFlowPersistedDrafts,
} from "../create/utils/clearCreateFlowPersistedDrafts";
import {
  keepAnswersBeforeLogout,
  readAnswersHere,
  readUnchangedCopyOf,
} from "../create/utils/keepAnswersBeforeLogout";
import {
  dropSavedGuestDraft,
  isSavedAs,
  openDraftCopy,
} from "../create/utils/openDraftCopy";
import {
  clearCardWordsOf,
  clearCardWordsSavedFor,
} from "../create/utils/openCardStorage";
import { mayTouchCardWordsSavedFor } from "../create/utils/savedDraftWords";
import { createFlowStepPath } from "../create/utils/createFlowPaths";
import {
  continueSavedDraftFromProfile,
  openRuleForInvitesFromProfile,
} from "../create/utils/continueSavedDraft";
import { useAsyncConfirm } from "../../hooks/useAsyncConfirm";
import { useCreateRuleLink } from "../../hooks/useCreateRuleLink";
import { useResendWait } from "../../hooks/useResendWait";
import type { DeleteAccountListStatus } from "../../components/modals/DeleteAccount";
import { PendingGuestClaimsPrompt } from "../_components/PendingGuestClaimsPrompt";
import { EMAIL_CHANGE_FORM_ID } from "./_components/EmailChangeDialog";
import {
  PROFILE_TITLE_ID,
  ProfilePageSignedOutView,
  ProfilePageFailedView,
  ProfilePageView,
  profileRuleCardId,
  type ProfileMessage,
} from "./_components/ProfilePage.view";
import type { ProfileCardCount } from "../../../lib/server/profileCardCount";
import { leaveAccountDeletedMessage } from "../../../lib/accountDeletedMessage";
import { draftSavedMessage } from "../../../lib/create/exitMessages";
import {
  clearCopiedRuleIds,
  readCopiedRuleIds,
} from "../../../lib/create/copiedRuleIds";
import {
  clearLastProfileVisit,
  hadRuleAtLastVisit,
  profileGreeting,
  readLastProfileVisit,
  writeLastProfileVisit,
  type ProfileGreeting,
} from "./utils/profileGreeting";

/** Stands for the draft in the Delete account list, where Rules go by their id. */
const DRAFT_ROW_ID = "draft";

const subscribeToNothing = () => () => {};

/** A card's own link, or the heading when the card is not on the page. */
function focusOnProfile(id: string): void {
  const link = document.getElementById(id)?.querySelector("a");
  if (link) {
    link.focus();
    return;
  }
  const heading = document.getElementById(PROFILE_TITLE_ID);
  if (!heading) return;
  heading.tabIndex = -1;
  // Not a control: a focus ring would say it can be pressed.
  heading.style.outline = "none";
  heading.focus();
}

export default function ProfilePageClient({
  cardCount,
}: {
  /** How many cards the server expects here. Left out when it does not know. */
  cardCount?: ProfileCardCount;
}) {
  const t = useTranslation("pages.profile");
  const tLogin = useTranslation("pages.login");
  const { kit: hasKit } = useEnabledPages();
  const router = useRouter();
  const { openLogin } = useAuthModal();
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const { openCreateRule } = useCreateRuleLink();
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [expectedCards, setExpectedCards] = useState(cardCount);
  const [sessionFailed, setSessionFailed] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [invitedEmail, setInvitedEmail] = useState<string>();
  const [rules, setRules] = useState<MyPublishedRule[]>([]);
  const [rulesLoaded, setRulesLoaded] = useState(false);
  const [rulesError, setRulesError] = useState(false);
  const [draft, setDraft] = useState<ServerDraftForProfile | null>(null);
  const [draftError, setDraftError] = useState(false);
  /** Answers in this browser that the account does not have. */
  const [browserDraft, setBrowserDraft] = useState<CreateFlowState | null>(
    null,
  );
  /**
   * Delete your account offers its exports from `rules` and `draft`. Those keep
   * what an earlier load read, so they alone do not say the list is complete.
   */
  const [listStatus, setListStatus] =
    useState<DeleteAccountListStatus>("loading");
  /** Goes up with each load, so a slow older answer cannot replace a newer one. */
  const loadGeneration = useRef(0);
  const [greeting, setGreeting] = useState<ProfileGreeting>("return");
  const [hadRule, setHadRule] = useState(false);
  // The server does not know it, and the first render has to match it.
  const hadRuleHere = useSyncExternalStore(
    subscribeToNothing,
    hadRuleAtLastVisit,
    () => false,
  );
  /** One greeting per visit: reloading the lists does not change the heading. */
  const greetedUserIdRef = useRef<string | null>(null);
  const [pendingGuestRules, setPendingGuestRules] = useState<
    PendingGuestRuleForClient[]
  >([]);
  /** Goes up to ask again about Rules whose question was closed. */
  const [guestClaimsOffer, setGuestClaimsOffer] = useState(0);
  const [ruleDeleteTarget, setRuleDeleteTarget] = useState<{
    id: string;
    title: string;
    hasInvitedPeople: boolean;
  } | null>(null);
  const [ruleDeleteBusy, setRuleDeleteBusy] = useState(false);
  const [ruleDeleteError, setRuleDeleteError] = useState<string | null>(null);
  const [draftDeleteOpen, setDraftDeleteOpen] = useState(false);
  const [draftDeleteBusy, setDraftDeleteBusy] = useState(false);
  const [draftDeleteError, setDraftDeleteError] = useState<string | null>(null);
  const [accountDeleteOpen, setAccountDeleteOpen] = useState(false);
  const [accountDeleteBusy, setAccountDeleteBusy] = useState(false);
  const [accountDeleteError, setAccountDeleteError] = useState<string | null>(
    null,
  );
  /** Each goes up when its dialog closes, so a late answer knows it was dismissed. */
  const ruleDeleteGeneration = useRef(0);
  const draftDeleteGeneration = useRef(0);
  const emailChangeGeneration = useRef(0);
  /** Where a late answer can still be read. */
  const accountDeleteDialog = useRef<"open" | "closed" | "left">("closed");
  /** An earlier press may have deleted the account, so no later refusal says it is there. */
  const accountDeleteUnconfirmed = useRef(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [emailChangeOpen, setEmailChangeOpen] = useState(false);
  const [emailChangeInput, setEmailChangeInput] = useState("");
  const [emailChangeBusy, setEmailChangeBusy] = useState(false);
  const [emailChangeModalError, setEmailChangeModalError] = useState<
    string | null
  >(null);
  const [emailChangeRequestSent, setEmailChangeRequestSent] = useState(false);
  const {
    waiting: emailChangeResendWaiting,
    startWait: startEmailChangeResendWait,
  } = useResendWait();
  const [profileSuccessMessage, setProfileSuccessMessage] = useState<
    (ProfileMessage & { ruleId?: string }) | null
  >(null);
  useEffect(() => {
    if (draftSavedMessage.take() === null) return;
    setProfileSuccessMessage({
      title: t("draftSavedTitle"),
      description: t("draftSavedDescription"),
    });
  }, [t]);

  /** State, so focus moves after the render that puts its target on the page. */
  const [focusRequest, setFocusRequest] = useState<{
    id: string;
    /** Leaves focus alone when the person has already moved it elsewhere. */
    onlyIfLost?: boolean;
  } | null>(null);
  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.onlyIfLost && document.activeElement !== document.body) {
      return;
    }
    focusOnProfile(focusRequest.id);
  }, [focusRequest]);

  // The field Enter was pressed in is gone once the link is sent.
  useEffect(() => {
    if (!emailChangeRequestSent) return;
    if (document.activeElement !== document.body) return;
    document
      .querySelector<HTMLElement>(`button[form="${EMAIL_CHANGE_FORM_ID}"]`)
      ?.focus();
  }, [emailChangeRequestSent]);

  // "Send a new link" is gone when a failure brings the field back.
  useEffect(() => {
    if (!emailChangeModalError) return;
    if (document.activeElement !== document.body) return;
    document
      .querySelector<HTMLElement>(`#${EMAIL_CHANGE_FORM_ID} input`)
      ?.focus();
  }, [emailChangeModalError]);

  useEffect(() => {
    accountDeleteDialog.current = "closed";
    return () => {
      accountDeleteDialog.current = "left";
      emailChangeGeneration.current += 1;
    };
  }, []);

  const emailChangeQueryHandledRef = useRef(false);
  const continueDraftBusyRef = useRef(false);
  const duplicateBusyRef = useRef(false);
  const signOutBusyRef = useRef(false);
  const [continueDraftBusy, setContinueDraftBusy] = useState(false);

  const load = useCallback(async () => {
    const generation = loadGeneration.current + 1;
    loadGeneration.current = generation;
    setListStatus("loading");
    setActionError(null);
    const {
      user: u,
      pendingGuestRules: pending,
      invitedEmail: invited,
      failed,
    } = await fetchAuthSession();
    if (generation !== loadGeneration.current) return failed ? null : u;
    if (failed) {
      setListStatus("failed");
      setSessionFailed(true);
      setSessionLoaded(true);
      return null;
    }
    setSessionFailed(false);
    openDraftCopy(u?.id ?? null, "profile");
    setUser(u);
    setInvitedEmail(invited);
    setSessionLoaded(true);
    setPendingGuestRules(u ? (pending ?? []) : []);
    if (!u) {
      setRules([]);
      setRulesLoaded(false);
      setRulesError(false);
      setDraft(null);
      setBrowserDraft(null);
      setDraftError(false);
      if (invited) openLogin({ nextPath: "/profile", email: invited });
      return null;
    }
    const readHere = readAnswersHere();
    const [r, readDraft] = await Promise.all([
      fetchMyPublishedRules(),
      fetchServerDraftForProfile(u.id),
    ]);
    const d = readDraft === "otherAccount" ? null : readDraft;
    if (generation !== loadGeneration.current) return u;
    if (d?.hasDraft) dropSavedGuestDraft(u.id, d.state);
    setListStatus(r !== null && d !== null ? "ready" : "failed");
    if (r === null) {
      setRulesLoaded(false);
      setRulesError(true);
    } else {
      setRules(r);
      setRulesLoaded(true);
      setRulesError(false);
    }
    setDraft(d);
    // May have to ask the server about a Rule, and the lists do not wait for it.
    void readHere.then((answers) => {
      if (generation !== loadGeneration.current) return;
      const isOnlyHere =
        d !== null &&
        answers !== null &&
        !(d.hasDraft && isSavedAs(answers, d.state));
      setBrowserDraft(isOnlyHere ? answers : null);
    });
    setDraftError(r !== null && d === null);
    if (r !== null && d !== null) {
      const now = Date.now();
      const lastVisit = readLastProfileVisit(u.id);
      const everHadRule =
        lastVisit?.hadRule === true || r.some((rule) => rule.role === "owner");
      setHadRule(everHadRule);
      if (greetedUserIdRef.current !== u.id) {
        greetedUserIdRef.current = u.id;
        setGreeting(
          profileGreeting({
            rules: r,
            copiedRuleIds: readCopiedRuleIds(),
            draft: d,
            lastVisit: lastVisit?.at ?? null,
            now,
          }),
        );
      }
      writeLastProfileVisit(u.id, {
        // The server's clock can be ahead of this one.
        at: Math.max(now, ...r.map((rule) => Date.parse(rule.createdAt) || 0)),
        hadRule: everHadRule,
      });
    }
    return u;
  }, [openLogin]);

  useEffect(() => {
    void load();
    return () => {
      loadGeneration.current += 1;
      leaveDraftCopy();
    };
  }, [load]);

  useEffect(() => {
    if (emailChangeQueryHandledRef.current) return;
    if (typeof window === "undefined") return;
    const search = window.location.search;
    if (!search) return;
    const params = new URLSearchParams(search);
    const ok = params.get("email_change");
    const err = params.get("error");
    if (ok !== "ok" && !err?.startsWith("email_change_")) return;

    emailChangeQueryHandledRef.current = true;

    if (ok === "ok") {
      void load().then((changed) => {
        setProfileSuccessMessage({
          title: t("emailChangeSuccess"),
          description: changed
            ? t("emailChangeSuccessDescription").replace(
                /\{\{email\}\}/g,
                () => changed.email,
              )
            : undefined,
        });
        router.refresh();
      });
    } else if (err === "email_change_expired") {
      setActionError(t("emailChangeVerifyExpired"));
    } else if (err === "email_change_invalid") {
      setActionError(t("emailChangeVerifyInvalid"));
    } else if (err === "email_change_taken") {
      setActionError(t("emailChangeVerifyTaken"));
    } else if (err === "email_change_server") {
      setActionError(t("actionError"));
    }

    router.replace("/profile", { scroll: false });
  }, [load, router, t]);

  const handleOpenEmailChange = useCallback(() => {
    if (!user) return;
    setActionError(null);
    setProfileSuccessMessage(null);
    setEmailChangeModalError(null);
    setEmailChangeRequestSent(false);
    setEmailChangeInput("");
    setEmailChangeOpen(true);
  }, [user]);

  const handleCloseEmailChange = useCallback(() => {
    emailChangeGeneration.current += 1;
    setEmailChangeBusy(false);
    setEmailChangeOpen(false);
    setEmailChangeRequestSent(false);
  }, []);

  const handleRetryLoad = useCallback(() => {
    setSessionLoaded(false);
    // The number was for the page as it was opened.
    setExpectedCards(undefined);
    setFocusRequest({ id: PROFILE_TITLE_ID });
    return load().then((loaded) => {
      setFocusRequest({ id: PROFILE_TITLE_ID });
      return loaded;
    });
  }, [load]);

  /** Nothing shown so far belongs to the login there is now. */
  const showOtherAccount = useCallback(
    async (shownUserId: string, message: string) => {
      setUser(null);
      setRules([]);
      setRulesLoaded(false);
      setDraft(null);
      setBrowserDraft(null);
      const loaded = await handleRetryLoad();
      if (!loaded) return;
      setActionError(loaded.id === shownUserId ? t("actionError") : message);
    },
    [handleRetryLoad, t],
  );

  const handleDismissProfileSuccess = useCallback(() => {
    const ruleId = profileSuccessMessage?.ruleId;
    setProfileSuccessMessage(null);
    setFocusRequest({
      id: ruleId ? profileRuleCardId(ruleId) : PROFILE_TITLE_ID,
    });
  }, [profileSuccessMessage]);

  const handleDismissActionError = useCallback(() => {
    setActionError(null);
    setSessionFailed(false);
    setFocusRequest({ id: PROFILE_TITLE_ID });
  }, []);

  const handleDismissRulesError = useCallback(() => {
    setRulesError(false);
    setFocusRequest({ id: PROFILE_TITLE_ID });
  }, []);

  const handleDismissDraftError = useCallback(() => {
    setDraftError(false);
    setFocusRequest({ id: PROFILE_TITLE_ID });
  }, []);

  const handleEmailChangeValueChange = useCallback((value: string) => {
    setEmailChangeInput(value);
    setEmailChangeModalError(null);
  }, []);

  const handleSubmitEmailChange = useCallback(async () => {
    const trimmed = emailChangeInput.trim();
    if (emailChangeBusy || !user) return;
    if (!INVITE_EMAIL_PATTERN.test(trimmed)) {
      setEmailChangeModalError(
        tLogin(
          trimmed.includes("@")
            ? "errors.emailInvalid"
            : "errors.emailMissingAt",
        ),
      );
      return;
    }
    const generation = emailChangeGeneration.current + 1;
    emailChangeGeneration.current = generation;
    setEmailChangeModalError(null);
    setEmailChangeBusy(true);
    const res = await requestEmailChange(trimmed, user.id).catch(() => ({
      ok: false as const,
      status: undefined,
      isInUse: false,
      isOtherAccount: false,
    }));
    if (generation !== emailChangeGeneration.current) return;
    setEmailChangeBusy(false);
    if (res.ok === false && res.isOtherAccount) {
      handleCloseEmailChange();
      await showOtherAccount(user.id, t("emailChangeOther"));
      return;
    }
    if (res.ok === false) {
      setEmailChangeRequestSent(false);
      setEmailChangeModalError(
        res.status === undefined
          ? tLogin("errors.network")
          : res.status === 429
            ? t("emailChangeRateLimited")
            : res.status === 401
              ? t("emailChangeLoggedOut")
              : res.isInUse
                ? t("emailChangeInUse")
                : res.status === 400
                  ? tLogin("errors.emailInvalid")
                  : tLogin("errors.sendFailed"),
      );
    } else {
      setEmailChangeInput(trimmed);
      setEmailChangeRequestSent(true);
      startEmailChangeResendWait();
    }
  }, [
    emailChangeBusy,
    emailChangeInput,
    handleCloseEmailChange,
    showOtherAccount,
    startEmailChangeResendWait,
    t,
    tLogin,
    user,
  ]);

  const logOut = useCallback(async () => {
    if (!user) return;
    setActionError(null);
    try {
      if (!(await keepAnswersBeforeLogout(user.id, requestConfirm))) {
        const { user: loggedInNow, pendingGuestRules: pending } =
          await fetchAuthSession();
        if (loggedInNow?.id !== user.id || !pending?.length) return;
        setPendingGuestRules(pending);
        setGuestClaimsOffer((offer) => offer + 1);
        return;
      }
    } catch {
      setActionError(t("actionError"));
      return;
    }
    const res = await logout(user.id);
    let isOtherAccount = res.ok === false && res.isOtherAccount === true;
    if (res.ok === false && !isOtherAccount) {
      // The answer can be lost after the session has ended.
      const { user: loggedInNow, failed } = await fetchAuthSession();
      if (failed || loggedInNow?.id === user.id) {
        setActionError(t("actionError"));
        return;
      }
      isOtherAccount = loggedInNow !== null;
    }
    if (isOtherAccount) {
      await showOtherAccount(user.id, t("accountOther"));
      return;
    }
    // Once another account has logged in here, both accounts' drafts wait for
    // their next login.
    const lastAccount = lastAccountId();
    if (lastAccount === null || lastAccount === user.id) {
      clearBrowserRuleData(user.id);
    } else {
      clearTabRuleData();
    }
    setUser(null);
    setRules([]);
    setDraft(null);
    setBrowserDraft(null);
    setProfileSuccessMessage(null);
    setSessionFailed(false);
    setLoggedOut(true);
    setFocusRequest({ id: PROFILE_TITLE_ID });
    router.refresh();
  }, [requestConfirm, router, showOtherAccount, t, user]);

  const handleSignOut = useCallback(async () => {
    if (signOutBusyRef.current) return;
    signOutBusyRef.current = true;
    try {
      await logOut();
    } finally {
      signOutBusyRef.current = false;
    }
  }, [logOut]);

  const handleRequestDeleteRule = useCallback(
    (id: string) => {
      const rule = rules.find((candidate) => candidate.id === id);
      setActionError(null);
      setRuleDeleteError(null);
      setRuleDeleteTarget({
        id,
        title: rule?.title ?? "",
        hasInvitedPeople: rule?.hasInvitedPeople === true,
      });
    },
    [rules],
  );

  const handleCloseDeleteRuleDialog = useCallback(() => {
    ruleDeleteGeneration.current += 1;
    setRuleDeleteBusy(false);
    setRuleDeleteTarget(null);
  }, []);

  const handleConfirmDeleteRule = useCallback(async () => {
    if (!ruleDeleteTarget || ruleDeleteBusy) return;

    const { id, title } = ruleDeleteTarget;
    const generation = ruleDeleteGeneration.current + 1;
    ruleDeleteGeneration.current = generation;
    setActionError(null);
    setRuleDeleteError(null);
    setRuleDeleteBusy(true);
    const unchangedCopy = await readUnchangedCopyOf(id);
    const res = await deletePublishedRule(id);
    const dismissed = generation !== ruleDeleteGeneration.current;
    if (!dismissed) setRuleDeleteBusy(false);
    if (res.ok === true) {
      const stored = readLastPublishedRule();
      if (stored?.id === id) clearLastPublishedRule();
      if (unchangedCopy) clearBrowserCopyOfDraft(unchangedCopy);
      if (!dismissed) setRuleDeleteTarget(null);
      setRules((current) => current.filter((rule) => rule.id !== id));
      setProfileSuccessMessage({
        title: t("ruleDeletedTitle").replace(/\{\{title\}\}/g, () => title),
        description: res.invitedPeople
          ? t("ruleDeletedDescription")
          : undefined,
      });
      setFocusRequest({ id: PROFILE_TITLE_ID, onlyIfLost: true });
      void load();
      return;
    }
    if (dismissed) return;
    if (res.status === 404) {
      setActionError(t("ruleGone"));
      setRuleDeleteTarget(null);
    } else if (res.status === 403) {
      setActionError(t("forbidden"));
      setRuleDeleteTarget(null);
    } else {
      setRuleDeleteError(t("deleteRuleFailed"));
    }
  }, [load, ruleDeleteBusy, ruleDeleteTarget, t]);

  const toStoredRule = useCallback(
    (rule: PublishedRuleDetailForClient): StoredLastPublishedRule | null => {
      if (
        rule.document === null ||
        typeof rule.document !== "object" ||
        Array.isArray(rule.document)
      ) {
        return null;
      }
      const finishedAt = finishedAtIso(rule.createdAt);
      return {
        id: rule.id,
        title: rule.title,
        summary: rule.summary,
        document: rule.document as Record<string, unknown>,
        ...(finishedAt ? { finishedAt } : {}),
      };
    },
    [],
  );

  const handleInviteMembers = useCallback(
    async (id: string) => {
      setActionError(null);
      const detail = await fetchPublishedRuleDetail(id);
      const stored = detail?.viewerIsOwner ? toStoredRule(detail.rule) : null;
      if (!stored) {
        setActionError(t("actionError"));
        return;
      }
      const opened = await openRuleForInvitesFromProfile(
        stored,
        requestConfirm,
        user?.id,
      );
      if (!opened) return;
      router.push(
        createFlowStepPath("confirm-stakeholders", {
          [CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY]:
            CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
          [CREATE_FLOW_REVIEW_RETURN_QUERY_KEY]: "completed",
        }),
      );
    },
    [requestConfirm, router, t, toStoredRule, user?.id],
  );

  const handleDuplicateRule = useCallback(
    async (id: string) => {
      if (duplicateBusyRef.current) return;
      duplicateBusyRef.current = true;
      setActionError(null);
      const res = await duplicatePublishedRule(id);
      duplicateBusyRef.current = false;
      if (res.ok === true) {
        await load();
        setGreeting("return");
        setProfileSuccessMessage({
          title: t("duplicateSuccessTitle"),
          description: t("duplicateSuccessDescription").replace(
            /\{\{title\}\}/g,
            () => res.title,
          ),
          ruleId: res.id,
        });
        setFocusRequest({ id: profileRuleCardId(res.id) });
      } else {
        if (res.status === 404) {
          setActionError(t("ruleGone"));
        } else if (res.status === 403) {
          setActionError(t("forbidden"));
        } else {
          setActionError(t("actionError"));
        }
      }
    },
    [load, t],
  );

  const readSavedDraft =
    useCallback(async (): Promise<CreateFlowState | null> => {
      const fresh = await fetchServerDraftForProfile(user?.id);
      if (user && fresh === "otherAccount") {
        await showOtherAccount(user.id, t("accountOther"));
        return null;
      }
      if (fresh === null || fresh === "otherAccount") {
        setActionError(t("actionError"));
        return null;
      }
      setDraft(fresh);
      return fresh.hasDraft ? fresh.state : null;
    }, [showOtherAccount, t, user]);

  const handleContinueDraft = useCallback(() => {
    if (continueDraftBusyRef.current) return;
    if (draft == null || !draft.hasDraft) return;
    continueDraftBusyRef.current = true;
    setContinueDraftBusy(true);
    void (async () => {
      try {
        const continued = await continueSavedDraftFromProfile(
          readSavedDraft,
          requestConfirm,
          user?.id,
        );
        if (!continued) return;
        router.push(createFlowStepPath(resumeCreateFlowStep(continued)));
      } finally {
        continueDraftBusyRef.current = false;
        setContinueDraftBusy(false);
      }
    })();
  }, [draft, readSavedDraft, requestConfirm, router, user?.id]);

  const handleContinueBrowserDraft = useCallback(() => {
    router.push(createFlowStepPath(resumeCreateFlowStep(browserDraft)));
  }, [browserDraft, router]);

  const handleDeleteBrowserDraft = useCallback(async () => {
    if (!browserDraft) return;
    const agreed = await requestConfirm({
      title: t("deleteDraftModalTitle"),
      description: t("deleteDraftModalBody"),
      proceedText: t("deleteDraftConfirmCta"),
      cancelText: t("deleteDraftCancel"),
      keepFirst: true,
    });
    if (!agreed) return;
    // Another tab may have changed it while the question was open.
    if (
      sameCreateFlowDraftSnapshot(
        readAnonymousCreateFlowStateUntracked(),
        browserDraft,
      )
    ) {
      clearCreateFlowPersistedDrafts();
      clearCardWordsOf(browserDraft.editingPublishedRuleId);
      setBrowserDraft(null);
    }
    setFocusRequest({ id: PROFILE_TITLE_ID, onlyIfLost: true });
    void load();
  }, [browserDraft, load, requestConfirm, t]);

  const handleRequestDeleteDraft = useCallback(() => {
    setActionError(null);
    setDraftDeleteError(null);
    setDraftDeleteOpen(true);
  }, []);

  const handleCloseDeleteDraftDialog = useCallback(() => {
    draftDeleteGeneration.current += 1;
    setDraftDeleteBusy(false);
    setDraftDeleteOpen(false);
  }, []);

  const handleConfirmDeleteDraft = useCallback(async () => {
    if (draftDeleteBusy || !user || !draft?.hasDraft) return;
    const shown = draft.state;
    const generation = draftDeleteGeneration.current + 1;
    draftDeleteGeneration.current = generation;
    setActionError(null);
    setDraftDeleteError(null);
    setDraftDeleteBusy(true);
    const answer = await deleteShownDraft(draft.updatedAt, user.id);
    const accepted = answer === "deleted";
    // The server keeps a draft saved since this one was read, and says so to
    // nobody. It is on the card for the next try.
    const left = accepted ? await fetchServerDraftForProfile(user.id) : null;
    if (answer === "otherAccount" || left === "otherAccount") {
      if (accepted) clearBrowserCopyOfDraft(shown);
      handleCloseDeleteDraftDialog();
      await showOtherAccount(
        user.id,
        t(accepted ? "accountOther" : "deleteDraftOther"),
      );
      return;
    }
    if (left?.hasDraft) setDraft(left);
    if (
      left?.hasDraft === false &&
      (await mayTouchCardWordsSavedFor(user.id))
    ) {
      clearCardWordsSavedFor(user.id);
    }
    const dismissed = generation !== draftDeleteGeneration.current;
    if (!dismissed) setDraftDeleteBusy(false);
    if (!accepted || left?.hasDraft) {
      if (!dismissed) setDraftDeleteError(t("deleteDraftFailed"));
      return;
    }
    clearBrowserCopyOfDraft(shown);
    if (!dismissed) setDraftDeleteOpen(false);
    setDraft({ hasDraft: false });
    setBrowserDraft(await readAnswersHere());
    setFocusRequest({ id: PROFILE_TITLE_ID, onlyIfLost: true });
    void load();
  }, [
    draft,
    draftDeleteBusy,
    handleCloseDeleteDraftDialog,
    load,
    showOtherAccount,
    t,
    user,
  ]);

  const storedRuleForExport = useCallback(
    async (id: string): Promise<StoredLastPublishedRule | null> => {
      if (id !== DRAFT_ROW_ID) {
        const detail = await fetchPublishedRuleDetail(id);
        return detail ? toStoredRule(detail.rule) : null;
      }
      if (!draft?.hasDraft) return null;
      let storedWords: Partial<CreateFlowState> = {};
      if (isEarlierEditDraft(draft.state)) {
        const read = await readStoredWords(() => draft.state);
        if (read.ok === true) storedWords = read.words;
        // With no Rule of theirs left, the draft is all there is to download.
        else if (!read.isNotTheirs) return null;
      }
      const payload = buildPublishPayload({
        ...draft.state,
        ...storedWords,
        title: draft.state.title?.trim() || t("draftHeading"),
      });
      return payload.ok
        ? {
            id,
            title: payload.title,
            summary: payload.summary,
            document: payload.document,
          }
        : null;
    },
    [draft, t, toStoredRule],
  );

  /** Only Delete account exports from here, so a failure shows in that dialog. */
  const handleExportRule = useCallback(
    async (
      id: string,
      download: (
        _rule: StoredLastPublishedRule,
        _origin: string,
      ) => void | Promise<void>,
    ) => {
      setAccountDeleteError(null);
      try {
        const stored = await storedRuleForExport(id);
        if (!stored) {
          setAccountDeleteError(t("actionError"));
          return;
        }
        await download(stored, window.location.origin);
      } catch {
        setAccountDeleteError(t("actionError"));
      }
    },
    [storedRuleForExport, t],
  );

  const handleOpenDeleteAccount = useCallback(() => {
    accountDeleteDialog.current = "open";
    setAccountDeleteError(null);
    setAccountDeleteOpen(true);
  }, []);

  // A deletion on its way stays busy, so opening the dialog again cannot send
  // a second one.
  const handleCloseDeleteAccount = useCallback(() => {
    accountDeleteDialog.current = "closed";
    setAccountDeleteError(null);
    setAccountDeleteOpen(false);
  }, []);

  const handleConfirmDeleteAccount = useCallback(async () => {
    if (listStatus !== "ready" || !user || accountDeleteBusy) return;
    setAccountDeleteError(null);
    setAccountDeleteBusy(true);
    const res = await deleteAccount(user.id);
    setAccountDeleteBusy(false);
    if (res.ok === true) {
      clearBrowserRuleData(user.id);
      clearLastProfileVisit();
      clearCopiedRuleIds();
      leaveAccountDeletedMessage();
      setAccountDeleteOpen(false);
      setAccountDeleteError(null);
      setUser(null);
      setRules([]);
      setDraft(null);
      setBrowserDraft(null);
      router.push("/");
      router.refresh();
      return;
    }
    if (accountDeleteDialog.current === "left") return;
    if (res.reason === "anotherAccount") {
      accountDeleteUnconfirmed.current = false;
      handleCloseDeleteAccount();
      await showOtherAccount(user.id, t("deleteAccountOther"));
      return;
    }
    if (res.reason === "unconfirmed") accountDeleteUnconfirmed.current = true;
    if (accountDeleteDialog.current === "open") {
      setAccountDeleteError(
        accountDeleteUnconfirmed.current
          ? t("deleteAccountUnconfirmed")
          : t("deleteAccountFailed"),
      );
    } else if (accountDeleteUnconfirmed.current) {
      setActionError(t("deleteAccountUnconfirmed"));
    }
  }, [
    accountDeleteBusy,
    handleCloseDeleteAccount,
    listStatus,
    router,
    showOtherAccount,
    t,
    user,
  ]);

  if (sessionFailed && !user) {
    return <ProfilePageFailedView onRetry={handleRetryLoad} />;
  }

  /**
   * First in both returns below, so it is already on the page when its words
   * arrive: a status that mounts with them is not announced.
   */
  const logoutStatus = (
    <p role="status" className="sr-only">
      {loggedOut ? t("loggedOut") : ""}
    </p>
  );

  if (sessionLoaded && !user) {
    return (
      <>
        {logoutStatus}
        <ProfilePageSignedOutView
          onSignIn={() =>
            openLogin({ nextPath: "/profile", email: invitedEmail })
          }
        />
      </>
    );
  }

  // What is in this browser goes on from the account's draft then, so Continue
  // there would bring back older answers.
  const isNewerHere =
    browserDraft !== null &&
    draft?.hasDraft === true &&
    browserDraft.serverDraftRevision === draft.updatedAt;
  const showDraftCard = draft?.hasDraft === true && !isNewerHere;
  // A later load keeps what is already on the page.
  const waitingForLists =
    listStatus === "loading" && !rulesLoaded && !rulesError && draft === null;
  const waitingFor = !sessionLoaded
    ? "session"
    : waitingForLists
      ? "lists"
      : null;

  return (
    <>
      {logoutStatus}
      <ProfilePageView
        waitingFor={waitingFor}
        expectedCards={expectedCards}
        guestClaims={
          <PendingGuestClaimsPrompt
            key={guestClaimsOffer}
            rules={pendingGuestRules}
            account={user}
            onResolved={() => {
              void load();
            }}
            onOtherAccount={() => {
              if (user) void showOtherAccount(user.id, t("accountOther"));
            }}
          />
        }
        greeting={greeting}
        // What the browser remembers is for the gray shapes only. The words
        // come from the account's own answer.
        hadRule={waitingFor ? hadRuleHere : hadRule}
        hasKit={hasKit}
        rules={rules}
        rulesLoaded={rulesLoaded}
        rulesError={rulesError}
        draft={draft}
        draftError={draftError}
        showDraftCard={showDraftCard}
        browserDraft={browserDraft}
        onContinueBrowserDraft={handleContinueBrowserDraft}
        onDeleteBrowserDraft={
          isNewerHere
            ? handleRequestDeleteDraft
            : () => void handleDeleteBrowserDraft()
        }
        draftRowId={DRAFT_ROW_ID}
        ruleDeleteOpen={ruleDeleteTarget !== null}
        ruleDeleteTitle={ruleDeleteTarget?.title ?? ""}
        ruleDeleteHasInvitedPeople={ruleDeleteTarget?.hasInvitedPeople ?? false}
        ruleDeleteBusy={ruleDeleteBusy}
        ruleDeleteError={ruleDeleteError}
        draftDeleteOpen={draftDeleteOpen}
        draftDeleteBusy={draftDeleteBusy}
        draftDeleteError={draftDeleteError}
        accountDeleteOpen={accountDeleteOpen}
        accountDeleteBusy={accountDeleteBusy}
        accountDeleteError={accountDeleteError}
        listStatus={listStatus}
        onRetryLists={() => void load()}
        actionError={
          actionError ?? (sessionFailed ? t("profileLoadFailedTitle") : null)
        }
        profileSuccessMessage={profileSuccessMessage}
        emailChangeOpen={emailChangeOpen}
        emailChangeValue={emailChangeInput}
        onEmailChangeValueChange={handleEmailChangeValueChange}
        emailChangeBusy={emailChangeBusy}
        emailChangeRequestSent={emailChangeRequestSent}
        emailChangeResendWaiting={emailChangeResendWaiting}
        emailChangeModalError={emailChangeModalError}
        onDismissProfileSuccess={handleDismissProfileSuccess}
        onDismissActionError={handleDismissActionError}
        onDismissRulesError={handleDismissRulesError}
        onDismissDraftError={handleDismissDraftError}
        onOpenEmailChange={handleOpenEmailChange}
        onCloseEmailChange={handleCloseEmailChange}
        onSubmitEmailChange={handleSubmitEmailChange}
        onSignOut={handleSignOut}
        onDeleteRule={handleRequestDeleteRule}
        onCloseDeleteRule={handleCloseDeleteRuleDialog}
        onConfirmDeleteRule={handleConfirmDeleteRule}
        onDuplicateRule={handleDuplicateRule}
        onInviteMembers={(id) => {
          void handleInviteMembers(id);
        }}
        onContinueDraft={handleContinueDraft}
        continueDraftBusy={continueDraftBusy}
        onDeleteDraft={handleRequestDeleteDraft}
        onCloseDeleteDraft={handleCloseDeleteDraftDialog}
        onConfirmDeleteDraft={handleConfirmDeleteDraft}
        onOpenDeleteAccount={handleOpenDeleteAccount}
        onCloseDeleteAccount={handleCloseDeleteAccount}
        onConfirmDeleteAccount={handleConfirmDeleteAccount}
        onExportRulePdf={(id) =>
          void handleExportRule(id, downloadStoredRuleAsPdf)
        }
        onExportRuleMarkdown={(id) =>
          void handleExportRule(id, downloadStoredRuleAsMarkdown)
        }
        onStartNewCustomRule={openCreateRule}
      />
      {confirmDialog}
    </>
  );
}
