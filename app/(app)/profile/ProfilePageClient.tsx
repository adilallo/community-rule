"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthModal } from "../../contexts/AuthModalContext";
import { useTranslation } from "../../contexts/MessagesContext";
import {
  deleteAccount,
  deletePublishedRule,
  deleteServerDraft,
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
} from "../../../lib/create/api";
import {
  downloadStoredRuleAsMarkdown,
  downloadStoredRuleAsPdf,
} from "../../../lib/create/ruleExport";
import {
  clearLastPublishedRule,
  finishedAtIso,
  readLastPublishedRule,
  writeLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../lib/create/lastPublishedRule";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
  CREATE_FLOW_REVIEW_RETURN_QUERY_KEY,
  resumeCreateFlowStep,
} from "../create/utils/flowSteps";
import { clearAnonymousCreateFlowStorage } from "../create/utils/anonymousDraftStorage";
import { clearBrowserRuleData } from "../create/utils/clearBrowserRuleData";
import { createRuleEntryPath } from "../create/utils/createRuleEntry";
import { createFlowStepPath } from "../create/utils/createFlowPaths";
import { continueSavedDraftFromProfile } from "../create/utils/continueSavedDraft";
import { useAsyncConfirm } from "../../hooks/useAsyncConfirm";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { PendingGuestClaimsPrompt } from "../_components/PendingGuestClaimsPrompt";
import {
  ProfilePageSignedOutView,
  ProfilePageView,
} from "./_components/ProfilePage.view";

export default function ProfilePageClient() {
  const t = useTranslation("pages.profile");
  const router = useRouter();
  const { openLogin } = useAuthModal();
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [rules, setRules] = useState<MyPublishedRule[]>([]);
  const [rulesLoaded, setRulesLoaded] = useState(false);
  const [rulesError, setRulesError] = useState(false);
  const [draft, setDraft] =
    useState<Awaited<ReturnType<typeof fetchServerDraftForProfile>>>(null);
  const [pendingGuestRules, setPendingGuestRules] = useState<
    PendingGuestRuleForClient[]
  >([]);
  const [ruleDeleteTargetId, setRuleDeleteTargetId] = useState<string | null>(
    null,
  );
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
  const accountDeleteGeneration = useRef(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const [emailChangeOpen, setEmailChangeOpen] = useState(false);
  const [emailChangeInput, setEmailChangeInput] = useState("");
  const [emailChangeBusy, setEmailChangeBusy] = useState(false);
  const [emailChangeModalError, setEmailChangeModalError] = useState<
    string | null
  >(null);
  const [emailChangeRequestSent, setEmailChangeRequestSent] = useState(false);
  const [profileSuccessMessage, setProfileSuccessMessage] = useState<
    string | null
  >(null);
  useEffect(() => {
    return () => {
      accountDeleteGeneration.current += 1;
    };
  }, []);

  const emailChangeQueryHandledRef = useRef(false);
  const continueDraftBusyRef = useRef(false);
  const duplicateBusyRef = useRef(false);
  const [continueDraftBusy, setContinueDraftBusy] = useState(false);

  const load = useCallback(async () => {
    setActionError(null);
    const { user: u, pendingGuestRules: pending } = await fetchAuthSession();
    setUser(u);
    setSessionLoaded(true);
    setPendingGuestRules(u ? (pending ?? []) : []);
    if (!u) {
      setRules([]);
      setRulesLoaded(false);
      setRulesError(false);
      setDraft(null);
      return;
    }
    const [r, d] = await Promise.all([
      fetchMyPublishedRules(),
      fetchServerDraftForProfile(),
    ]);
    if (r === null) {
      setRulesLoaded(false);
      setRulesError(true);
    } else {
      setRules(r);
      setRulesLoaded(true);
      setRulesError(false);
    }
    setDraft(d);
  }, []);

  useEffect(() => {
    void load();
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
      setProfileSuccessMessage(t("emailChangeSuccess"));
      void load().then(() => {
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
    setEmailChangeInput(user.email);
    setEmailChangeOpen(true);
  }, [user]);

  const handleCloseEmailChange = useCallback(() => {
    if (emailChangeBusy) return;
    setEmailChangeOpen(false);
    setEmailChangeRequestSent(false);
  }, [emailChangeBusy]);

  const handleDismissProfileSuccess = useCallback(() => {
    setProfileSuccessMessage(null);
  }, []);

  const handleDismissActionError = useCallback(() => {
    setActionError(null);
  }, []);

  const handleDismissRulesError = useCallback(() => {
    setRulesError(false);
  }, []);

  const handleEmailChangeValueChange = useCallback((value: string) => {
    setEmailChangeInput(value);
    setEmailChangeModalError(null);
  }, []);

  const handleSubmitEmailChange = useCallback(async () => {
    const trimmed = emailChangeInput.trim();
    if (!trimmed || emailChangeBusy) return;
    setEmailChangeModalError(null);
    setEmailChangeBusy(true);
    const res = await requestEmailChange(trimmed).catch(() => ({
      ok: false as const,
      error: t("actionError"),
      retryAfterMs: undefined,
    }));
    setEmailChangeBusy(false);
    if (res.ok === false) {
      if (res.retryAfterMs != null && res.retryAfterMs > 0) {
        const sec = Math.max(1, Math.ceil(res.retryAfterMs / 1000));
        setEmailChangeModalError(
          t("emailChangeRateLimited").replace(/\{\{seconds\}\}/g, String(sec)),
        );
      } else {
        setEmailChangeModalError(res.error);
      }
    } else {
      setEmailChangeRequestSent(true);
    }
  }, [emailChangeBusy, emailChangeInput, t]);

  const handleSignOut = useCallback(async () => {
    setActionError(null);
    await logout();
    clearBrowserRuleData();
    setUser(null);
    setRules([]);
    setDraft(null);
    router.refresh();
  }, [router]);

  const handleRequestDeleteRule = useCallback((id: string) => {
    setActionError(null);
    setRuleDeleteError(null);
    setRuleDeleteTargetId(id);
  }, []);

  const handleCloseDeleteRuleDialog = useCallback(() => {
    if (ruleDeleteBusy) return;
    setRuleDeleteTargetId(null);
  }, [ruleDeleteBusy]);

  const handleConfirmDeleteRule = useCallback(async () => {
    const id = ruleDeleteTargetId;
    if (!id || ruleDeleteBusy) return;

    setActionError(null);
    setRuleDeleteError(null);
    setRuleDeleteBusy(true);
    const res = await deletePublishedRule(id);
    setRuleDeleteBusy(false);
    if (res.ok === true) {
      const stored = readLastPublishedRule();
      if (stored?.id === id) clearLastPublishedRule();
      setRuleDeleteTargetId(null);
      void load();
      return;
    }
    if (res.status === 404) {
      setActionError(t("notFound"));
      setRuleDeleteTargetId(null);
    } else if (res.status === 403) {
      setActionError(t("forbidden"));
      setRuleDeleteTargetId(null);
    } else {
      setRuleDeleteError(t("deleteRuleFailed"));
    }
  }, [load, ruleDeleteBusy, ruleDeleteTargetId, t]);

  const handleInviteMembers = useCallback(
    async (id: string) => {
      setActionError(null);
      const detail = await fetchPublishedRuleDetail(id);
      if (
        !detail ||
        !detail.viewerIsOwner ||
        detail.rule.document === null ||
        typeof detail.rule.document !== "object" ||
        Array.isArray(detail.rule.document)
      ) {
        setActionError(t("actionError"));
        return;
      }
      const finishedAt = finishedAtIso(detail.rule.createdAt);
      writeLastPublishedRule({
        id: detail.rule.id,
        title: detail.rule.title,
        summary: detail.rule.summary,
        document: detail.rule.document as Record<string, unknown>,
        ...(finishedAt ? { finishedAt } : {}),
      });
      router.push(
        createFlowStepPath("confirm-stakeholders", {
          [CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY]:
            CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
          [CREATE_FLOW_REVIEW_RETURN_QUERY_KEY]: "completed",
        }),
      );
    },
    [router, t],
  );

  const handleDuplicateRule = useCallback(
    async (id: string) => {
      if (duplicateBusyRef.current) return;
      duplicateBusyRef.current = true;
      setActionError(null);
      const res = await duplicatePublishedRule(id);
      duplicateBusyRef.current = false;
      if (res.ok === true) {
        void load();
      } else {
        if (res.status === 404) {
          setActionError(t("notFound"));
        } else if (res.status === 403) {
          setActionError(t("forbidden"));
        } else {
          setActionError(t("actionError"));
        }
      }
    },
    [load, t],
  );

  const handleContinueDraft = useCallback(() => {
    if (continueDraftBusyRef.current) return;
    if (draft == null || !draft.hasDraft) return;
    continueDraftBusyRef.current = true;
    setContinueDraftBusy(true);
    void (async () => {
      try {
        const fresh = await fetchServerDraftForProfile();
        if (fresh == null) {
          setActionError(t("actionError"));
          return;
        }
        setDraft(fresh);
        if (!fresh.hasDraft) return;
        const applied = await continueSavedDraftFromProfile(
          fresh.state,
          requestConfirm,
        );
        if (!applied) return;
        router.push(createFlowStepPath(resumeCreateFlowStep(fresh.state)));
      } finally {
        continueDraftBusyRef.current = false;
        setContinueDraftBusy(false);
      }
    })();
  }, [draft, requestConfirm, router, t]);

  const handleStartNewCustomRule = useCallback(() => {
    router.push(createRuleEntryPath());
  }, [router]);

  const handleRequestDeleteDraft = useCallback(() => {
    setActionError(null);
    setDraftDeleteError(null);
    setDraftDeleteOpen(true);
  }, []);

  const handleCloseDeleteDraftDialog = useCallback(() => {
    if (draftDeleteBusy) return;
    setDraftDeleteOpen(false);
  }, [draftDeleteBusy]);

  const handleConfirmDeleteDraft = useCallback(async () => {
    if (draftDeleteBusy) return;
    setActionError(null);
    setDraftDeleteError(null);
    setDraftDeleteBusy(true);
    const deleted = await deleteServerDraft();
    setDraftDeleteBusy(false);
    if (!deleted) {
      setDraftDeleteError(t("deleteDraftFailed"));
      return;
    }
    clearAnonymousCreateFlowStorage();
    setDraftDeleteOpen(false);
    void load();
  }, [draftDeleteBusy, load, t]);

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

  const handleExportRulePdf = useCallback(
    async (id: string) => {
      setActionError(null);
      const detail = await fetchPublishedRuleDetail(id);
      const stored = detail ? toStoredRule(detail.rule) : null;
      if (!stored) {
        setActionError(t("actionError"));
        return;
      }
      try {
        await downloadStoredRuleAsPdf(stored, window.location.origin);
      } catch {
        setActionError(t("actionError"));
      }
    },
    [t, toStoredRule],
  );

  const handleExportRuleMarkdown = useCallback(
    async (id: string) => {
      setActionError(null);
      const detail = await fetchPublishedRuleDetail(id);
      const stored = detail ? toStoredRule(detail.rule) : null;
      if (!stored) {
        setActionError(t("actionError"));
        return;
      }
      try {
        downloadStoredRuleAsMarkdown(stored, window.location.origin);
      } catch {
        setActionError(t("actionError"));
      }
    },
    [t, toStoredRule],
  );

  const handleConfirmDeleteAccount = useCallback(async () => {
    const generation = accountDeleteGeneration.current + 1;
    accountDeleteGeneration.current = generation;
    setAccountDeleteError(null);
    setAccountDeleteBusy(true);
    const res = await deleteAccount();
    const dismissed = generation !== accountDeleteGeneration.current;
    setAccountDeleteBusy(false);
    if (res.ok) {
      clearBrowserRuleData();
      setAccountDeleteOpen(false);
      setAccountDeleteError(null);
      setUser(null);
      setRules([]);
      setDraft(null);
      router.push("/");
      router.refresh();
      return;
    }
    if (dismissed) return;
    setAccountDeleteError(t("deleteAccountFailed"));
  }, [router, t]);

  const handleCloseDeleteAccount = useCallback(() => {
    accountDeleteGeneration.current += 1;
    setAccountDeleteBusy(false);
    setAccountDeleteError(null);
    setAccountDeleteOpen(false);
  }, []);

  /** `lg`+ layout; matches `--breakpoint-lg` in `app/tailwind.css`. */
  const isProfileLgUp = useMediaQuery("(min-width: 1024px)");
  /** `List` L + Bricolage section titles — Figma `22143:900247`; matches `--breakpoint-xl` (1440px). */
  const isProfileXlUp = useMediaQuery("(min-width: 1440px)");

  if (!sessionLoaded) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p className="text-small-paragraph text-[var(--color-content-default-secondary)]">
          {t("loading")}
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <ProfilePageSignedOutView
        profileLgUp={isProfileLgUp}
        onSignIn={() => openLogin({ nextPath: "/profile" })}
      />
    );
  }

  const showDraftCard = Boolean(draft && draft.hasDraft);

  return (
    <>
      <ProfilePageView
        guestClaims={
          <PendingGuestClaimsPrompt
            rules={pendingGuestRules}
            onResolved={() => {
              void load();
            }}
          />
        }
        userEmail={user.email}
        profileLgUp={isProfileLgUp}
        profileListSize={isProfileXlUp ? "l" : "m"}
        rules={rules}
        rulesLoaded={rulesLoaded}
        rulesError={rulesError}
        draft={draft}
        showDraftCard={showDraftCard}
        ruleDeleteOpen={ruleDeleteTargetId !== null}
        ruleDeleteBusy={ruleDeleteBusy}
        ruleDeleteError={ruleDeleteError}
        draftDeleteOpen={draftDeleteOpen}
        draftDeleteBusy={draftDeleteBusy}
        draftDeleteError={draftDeleteError}
        accountDeleteOpen={accountDeleteOpen}
        accountDeleteBusy={accountDeleteBusy}
        accountDeleteError={accountDeleteError}
        actionError={actionError}
        profileSuccessMessage={profileSuccessMessage}
        emailChangeOpen={emailChangeOpen}
        emailChangeValue={emailChangeInput}
        onEmailChangeValueChange={handleEmailChangeValueChange}
        emailChangeBusy={emailChangeBusy}
        emailChangeRequestSent={emailChangeRequestSent}
        emailChangeModalError={emailChangeModalError}
        onDismissProfileSuccess={handleDismissProfileSuccess}
        onDismissActionError={handleDismissActionError}
        onDismissRulesError={handleDismissRulesError}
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
        onOpenDeleteAccount={() => {
          setAccountDeleteError(null);
          setAccountDeleteOpen(true);
        }}
        onCloseDeleteAccount={handleCloseDeleteAccount}
        onConfirmDeleteAccount={handleConfirmDeleteAccount}
        onExportRulePdf={(id) => void handleExportRulePdf(id)}
        onExportRuleMarkdown={(id) => void handleExportRuleMarkdown(id)}
        onStartNewCustomRule={handleStartNewCustomRule}
      />
      {confirmDialog}
    </>
  );
}
