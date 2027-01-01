"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CommunityLogo from "../../../../components/asset/CommunityLogo";
import Icon from "../../../../components/asset/icon";
import Button from "../../../../components/buttons/Button";
import CreateRuleButton from "../../../../components/buttons/CreateRuleButton";
import CommunityRule from "../../../../components/type/CommunityRule";
import Link from "next/link";
import Alert from "../../../../components/modals/Alert";
import RecordAgreement from "../../../../components/modals/RecordAgreement";
import { RuleFactRow } from "../../../_components/RuleFactRow";
import { RuleAgreementStatus } from "../../../_components/RuleAgreementStatus";
import { useAuthModal } from "../../../../contexts/AuthModalContext";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useHasLeft } from "../../../../hooks";
import { useAsyncConfirm } from "../../../../hooks/useAsyncConfirm";
import {
  fetchPublishedRuleDetail,
  patchRuleAgreement,
} from "../../../../../lib/create/api";
import { copiedNameNotice } from "../../../../../lib/create/copiedNameNotice";
import { communityLogoUrl } from "../../../../../lib/create/communityLogoUrl";
import { formatInviteLastChanged } from "../../../../../lib/create/inviteLastChanged";
import { forgetKeptShare } from "../../../../../lib/create/keptShare";
import { ruleSurfaceColor } from "../../../../../lib/create/previewSurfaceColor";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../../lib/create/publishedDocumentToDisplaySections";
import {
  GUEST_COMPLETED_BANNER,
  readLastPublishedRule,
  storedRuleFromDetail,
  writeLastPublishedRule,
} from "../../../../../lib/create/lastPublishedRule";
import { emptyRuleAgreement } from "../../../../../lib/ruleAgreement";
import { ASK_ORGANIZER_HASH } from "../../../../../lib/sharePaths";
import { useEditFinishedRule } from "../../hooks/useEditFinishedRule";
import { useLastPublishedRule } from "../../hooks/useLastPublishedRule";
import { useRuleInThisBrowser } from "../../hooks/useRuleInThisBrowser";
import { useRuleLinkIsOn } from "../../hooks/useRuleLinkIsOn";
import { useCompletedNotice } from "../../context/CompletedNoticeContext";
import { CreateFlowToast } from "../../context/CreateFlowToastContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CREATE_FLOW_SCROLL_REGION_CLASS } from "../../components/createFlowLayoutTokens";
import { CREATE_ROUTES, createFlowStepPath } from "../../utils/createFlowPaths";
import {
  hasBrowserCreateFlowDraft,
  onceDraftAccountKnown,
} from "../../utils/createRuleEntry";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
  CREATE_FLOW_COMPLETED_CLOSED_QUERY,
  CREATE_FLOW_COMPLETED_CLOSED_VALUE,
  CREATE_FLOW_COMPLETED_SAVED_QUERY,
  CREATE_FLOW_COMPLETED_SAVED_VALUE,
  CREATE_FLOW_COMPLETED_SHARE_QUERY,
  CREATE_FLOW_COMPLETED_SHARE_VALUE,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
  CREATE_FLOW_REVIEW_RETURN_QUERY_KEY,
} from "../../utils/flowSteps";
import {
  CREATE_FLOW_COPIED_QUERY,
  CREATE_FLOW_COPIED_VALUE,
} from "../../../../../lib/create/invitePaths";
import { communityPossessive } from "../../../../../lib/create/ruleInviteCardMeta";
import metadata from "../../../../../messages/en/metadata.json";
import {
  RULE_STACK_GAP_CLASS,
  RuleTitleColumn,
} from "../../../../components/type/CommunityRule/RuleColumns";
import { RuleDocumentScrollRegion } from "../../../../components/type/CommunityRule/RuleDocumentScrollRegion";
import { CompletedRuleSkeleton } from "./CompletedRuleSkeleton";

const COPY_SURFACE = "var(--color-surface-invert-brand-lavender)";

/**
 * Finished Rule page. A fresh copy of someone else's Rule opens here too, as
 * "Copy ready" (26381:237651), phone (26381:237858).
 */
export function CompletedScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ruleIdParam = searchParams.get("ruleId");
  const celebrateInUrl =
    searchParams.get(CREATE_FLOW_COMPLETED_CELEBRATE_QUERY) ===
    CREATE_FLOW_COMPLETED_CELEBRATE_VALUE;
  const savedInUrl =
    searchParams.get(CREATE_FLOW_COMPLETED_SAVED_QUERY) ===
    CREATE_FLOW_COMPLETED_SAVED_VALUE;
  const shareInUrl =
    searchParams.get(CREATE_FLOW_COMPLETED_SHARE_QUERY) ===
    CREATE_FLOW_COMPLETED_SHARE_VALUE;
  const copiedInUrl =
    searchParams.get(CREATE_FLOW_COPIED_QUERY) === CREATE_FLOW_COPIED_VALUE;
  const m = useMessages();
  const completed = m.create.reviewAndComplete.completed;
  const { openLogin } = useAuthModal();
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const editFinishedRule = useEditFinishedRule(requestConfirm);

  const stored = useLastPublishedRule();
  /** The stored Rule is another one until `?ruleId=` has loaded. */
  const rule =
    stored && (!ruleIdParam || stored.id === ruleIdParam) ? stored : null;
  const isEmpty = stored === null && !ruleIdParam;
  const editedRuleIsGone =
    searchParams.get(CREATE_FLOW_COMPLETED_CLOSED_QUERY) ===
    CREATE_FLOW_COMPLETED_CLOSED_VALUE;
  const inThisBrowser = useRuleInThisBrowser(isEmpty && !editedRuleIsGone);
  const showNoRule =
    isEmpty && (editedRuleIsGone || inThisBrowser.status === "none");
  const showNotLoaded =
    isEmpty && !editedRuleIsGone && inThisBrowser.status === "failed";

  const [toastDismissed, setToastDismissed] = useState(false);
  /** Latch: toast copy should survive `router.replace` after we strip `?celebrate=1`. */
  const [showCelebrateToast] = useState(celebrateInUrl);
  const [showCopiedReady] = useState(copiedInUrl);
  const [showSavedToast] = useState(savedInUrl);
  const { showNotice, openShare } = useCompletedNotice();

  const headerTitle = rule?.title ?? "";
  const headerDescription = rule?.summary?.trim() || undefined;
  const documentSections = useMemo(
    () => parsePublishedDocumentForCommunityRuleDisplay(rule?.document ?? null),
    [rule?.document],
  );
  const agreement = rule?.agreement ?? emptyRuleAgreement();
  const asksForDate = !agreement.recorded || agreement.changed;
  const copiedFromTitle = ruleIdParam ? undefined : rule?.copiedFromTitle;
  const copiedNameHit = rule?.copiedNameHit;
  const guestBanner = ruleIdParam ? undefined : rule?.guestBanner;
  const isCopy = showCopiedReady || Boolean(copiedFromTitle);
  const isLinkOn = useRuleLinkIsOn(isCopy ? null : (rule?.id ?? null));
  const surface = isCopy ? COPY_SURFACE : ruleSurfaceColor(rule?.document);

  const tabTitle = showNoRule
    ? completed.noRuleTitle
    : showNotLoaded
      ? m.create.draftHydration.ruleNotLoadedTitle
      : headerTitle
        ? `${communityPossessive(headerTitle)} Rule`
        : metadata.create.title;

  const hasLeftRef = useHasLeft();
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordDate, setRecordDate] = useState("");
  const [recordHow, setRecordHow] = useState("");
  const [recordBusy, setRecordBusy] = useState(false);
  const [recordFailed, setRecordFailed] = useState(false);
  const [recordNothing, setRecordNothing] = useState(false);

  useEffect(() => {
    if (!showNoRule) return;
    return onceDraftAccountKnown(() => {
      if (!hasBrowserCreateFlowDraft()) return;
      router.replace(CREATE_ROUTES.createFirstStep);
    });
  }, [router, showNoRule]);

  useEffect(() => {
    if (!ruleIdParam) return;
    let cancelled = false;
    void (async () => {
      const detail = await fetchPublishedRuleDetail(ruleIdParam);
      if (cancelled) return;
      const loaded = detail?.viewerIsOwner
        ? storedRuleFromDetail(detail.rule)
        : null;
      if (
        !loaded ||
        parsePublishedDocumentForCommunityRuleDisplay(loaded.document)
          .length === 0
      ) {
        if (shareInUrl) forgetKeptShare();
        router.replace(`/rules/${encodeURIComponent(ruleIdParam)}`);
        return;
      }
      writeLastPublishedRule(loaded);
      if (shareInUrl) openShare();
      window.history.replaceState(null, "", "/create/completed");
    })();
    return () => {
      cancelled = true;
    };
  }, [openShare, ruleIdParam, router, shareInUrl]);

  useEffect(() => {
    if (!celebrateInUrl && !copiedInUrl) return;
    window.history.replaceState(null, "", "/create/completed");
  }, [celebrateInUrl, copiedInUrl]);

  const handleSaveAgreement = useCallback(async () => {
    if (!rule || recordBusy) return;
    if (asksForDate && !recordDate.trim() && !recordHow.trim()) {
      setRecordNothing(true);
      return;
    }
    setRecordBusy(true);
    setRecordFailed(false);
    const result = await patchRuleAgreement(rule.id, {
      date: recordDate,
      how: recordHow,
    });
    if (result.ok) {
      // After the browser's Back another Rule may be stored here by now.
      const now = readLastPublishedRule();
      if (now?.id === rule.id) {
        writeLastPublishedRule({ ...now, agreement: result.agreement });
      }
    }
    if (hasLeftRef.current) return;
    setRecordBusy(false);
    if (result.ok === false) {
      setRecordFailed(true);
      return;
    }
    setRecordOpen(false);
    showNotice(
      "agreement",
      result.agreement.recorded
        ? {
            key: "agreementSaved",
            status: "positive",
            title: completed.agreementSavedTitle,
            description: completed.agreementSavedDescription,
          }
        : null,
    );
  }, [
    rule,
    asksForDate,
    hasLeftRef,
    recordBusy,
    recordDate,
    recordHow,
    showNotice,
    completed,
  ]);

  const handleAddDescription = async () => {
    if (!(await editFinishedRule())) return;
    router.push(
      createFlowStepPath("community-context", {
        [CREATE_FLOW_REVIEW_RETURN_QUERY_KEY]: "completed",
      }),
    );
  };

  const handleInviteMembers = async () => {
    if (!(await editFinishedRule("invite"))) return;
    router.push(
      createFlowStepPath("confirm-stakeholders", {
        [CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY]:
          CREATE_FLOW_MANAGE_STAKEHOLDERS_VALUE,
        [CREATE_FLOW_REVIEW_RETURN_QUERY_KEY]: "completed",
      }),
    );
  };

  const closeGuestBanner = () => {
    if (!rule) return;
    const { guestBanner: _dropped, ...rest } = rule;
    writeLastPublishedRule(rest);
  };

  const toastCopy = showCopiedReady
    ? {
        title: completed.copyReadyToastTitle,
        description: completed.copyReadyToastDescription.replace(
          "{possessive}",
          communityPossessive(copiedFromTitle ?? ""),
        ),
      }
    : showCelebrateToast
      ? { title: completed.toastTitle, description: completed.toastDescription }
      : showSavedToast
        ? {
            title: completed.savedToastTitle,
            description: completed.savedToastDescription,
          }
        : null;

  const toast =
    rule && !toastDismissed && toastCopy ? (
      <div
        className="z-10 shrink-0 tall:sticky tall:bottom-0"
        role="status"
        aria-live="polite"
      >
        <CreateFlowToast
          status="positive"
          title={toastCopy.title}
          description={toastCopy.description}
          hasLeadingIcon
          hasBodyText
          onClose={() => setToastDismissed(true)}
        />
      </div>
    ) : null;

  /** Its notice says who can edit, so the status box leaves that line out. */
  const offersLogin = guestBanner === GUEST_COMPLETED_BANNER.claimHint;
  const guestNotice =
    guestBanner === GUEST_COMPLETED_BANNER.invitesSkipped ? (
      <Alert
        status="neutral"
        title={completed.guestInvitesSkippedTitle}
        description={completed.guestInvitesSkippedDescription}
        onClose={closeGuestBanner}
        className="w-full"
      />
    ) : offersLogin ? (
      <Alert
        status="neutral"
        size="m"
        title={completed.guestClaimHintTitle}
        description={
          <span className="block pt-[var(--space-100)]">
            {completed.onlyThisBrowserCanEdit}
          </span>
        }
        actionLabel={completed.guestClaimHintAction}
        onAction={() =>
          openLogin({ variant: "keepRule", nextPath: "/profile" })
        }
        onClose={closeGuestBanner}
        className="w-full"
      />
    ) : null;

  return (
    <>
      {/* The route sends no title, so there must always be one here. */}
      <title>{metadata.titleTemplate.replace("%s", tabTitle)}</title>
      <div
        className="section-tint flex w-full flex-1 flex-col tall:lg:h-full tall:lg:min-h-0 tall:lg:overflow-hidden"
        style={{ "--section-surface": surface } as CSSProperties}
      >
        {showNoRule ? (
          <div className="page-container flex flex-1 flex-col items-start justify-center gap-[var(--space-600)] py-[var(--space-800)]">
            <CreateFlowHeaderLockup
              title={completed.noRuleTitle}
              description={completed.noRuleDescription}
              justification="left"
              palette="inverse"
            />
            <CreateRuleButton palette="inverse" size="large">
              {completed.noRuleAction}
            </CreateRuleButton>
          </div>
        ) : null}
        {showNotLoaded ? (
          <div className="page-container flex flex-1 flex-col items-start justify-center gap-[var(--space-600)] py-[var(--space-800)]">
            <CreateFlowHeaderLockup
              title={m.create.draftHydration.ruleNotLoadedTitle}
              justification="left"
              palette="inverse"
            />
            <Button
              palette="inverse"
              size="large"
              loading={inThisBrowser.isRetrying}
              loadingText={completed.loading}
              onClick={inThisBrowser.retry}
            >
              {m.create.draftHydration.loadFailedRetry}
            </Button>
          </div>
        ) : null}
        {!rule && !showNoRule && !showNotLoaded ? (
          <CompletedRuleSkeleton />
        ) : null}
        {rule ? (
          <div
            className={`page-container flex flex-1 flex-col ${RULE_STACK_GAP_CLASS} py-[var(--space-800)] lg:grid lg:gap-[var(--space-600)] lg:py-0 ${isCopy ? "lg:grid-cols-12" : "lg:grid-cols-2"} tall:lg:min-h-0 tall:lg:overflow-hidden`}
          >
            <RuleTitleColumn
              title={headerTitle}
              description={headerDescription}
              logo={
                <CommunityLogo
                  name={rule.title}
                  src={communityLogoUrl(rule.document.communityAvatarUrl)}
                />
              }
              className={`lg:pt-[var(--space-800)] ${isCopy ? "lg:col-span-5" : ""}`.trimEnd()}
            >
              {isCopy && !headerDescription ? (
                <Button
                  buttonType="outline"
                  palette="inverse"
                  size="large"
                  leadingIcon={<Icon name="add" size={20} />}
                  className="max-w-full self-start"
                  onClick={() => void handleAddDescription()}
                >
                  <span className="whitespace-normal text-left">
                    {completed.addDescription}
                  </span>
                </Button>
              ) : null}
              {guestNotice || !isCopy ? (
                <div className="flex flex-col gap-[var(--space-400)]">
                  {guestNotice}
                  {isCopy ? null : (
                    <RuleAgreementStatus
                      agreement={agreement}
                      whoCanEdit={
                        rule.ownerEmail
                          ? completed.onlyYouCanEdit.replace(
                              "{email}",
                              rule.ownerEmail,
                            )
                          : offersLogin
                            ? undefined
                            : completed.onlyThisBrowserCanEdit
                      }
                      whoCanRead={{
                        words:
                          isLinkOn === null
                            ? null
                            : isLinkOn
                              ? completed.anyoneWithTheLinkCanRead
                              : completed.invitedPeopleCanRead,
                        onOpen: openShare,
                      }}
                      canRecord
                      onRecord={() => {
                        const { date, how } = asksForDate
                          ? emptyRuleAgreement()
                          : agreement;
                        setRecordDate(date ?? "");
                        setRecordHow(how ?? "");
                        setRecordFailed(false);
                        setRecordNothing(false);
                        setRecordOpen(true);
                      }}
                      copy={{
                        notYetAgreed: completed.notYetAgreed,
                        agreementHelper: completed.agreementHelper,
                        recordAgreement: completed.recordAgreement,
                        changeAgreement: completed.changeAgreement,
                        agreed: completed.agreed,
                        agreedOn: completed.agreedOn,
                        changedSinceAgreed: completed.changedSinceAgreed,
                        changedSinceAgreedOn: completed.changedSinceAgreedOn,
                        changedSinceAgreedHelper:
                          completed.changedSinceAgreedHelper,
                        recordAgreementAgain: completed.recordAgreementAgain,
                      }}
                    />
                  )}
                </div>
              ) : null}
              {isCopy ? (
                <>
                  <CopyInviteCard onInvite={() => void handleInviteMembers()} />
                  <CopyFacts
                    className="max-lg:hidden"
                    lastChanged={rule.finishedAt}
                  />
                </>
              ) : null}
            </RuleTitleColumn>
            <div
              className={`min-w-0 tall:lg:min-h-0 ${isCopy ? "lg:col-span-7" : ""}`}
            >
              <RuleDocumentScrollRegion
                label={`${communityPossessive(headerTitle)} Rule`}
                data-create-flow-rule-column
                className={`relative flex min-w-0 flex-col lg:-mx-[var(--space-400)] lg:px-[var(--space-400)] tall:lg:h-full tall:lg:overflow-y-auto tall:lg:overflow-x-hidden ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
              >
                <div
                  className="pointer-events-none sticky top-0 z-10 hidden h-5 shrink-0 bg-[var(--section-surface)] [mask-image:linear-gradient(rgb(0_0_0/55%),rgb(0_0_0/20%)_50%,transparent)] tall:lg:block"
                  aria-hidden
                />
                <div
                  className={`flex w-full min-w-0 flex-col lg:pt-[var(--space-800)] lg:pb-[var(--space-2400)] tall:lg:pt-[var(--space-300)] ${isCopy ? "gap-[var(--space-600)] lg:gap-[var(--space-1000)]" : "gap-[var(--space-800)]"}`}
                >
                  {copiedNameHit && copiedFromTitle ? (
                    <Alert
                      status="neutral"
                      {...copiedNameNotice(
                        copiedNameHit,
                        copiedFromTitle,
                        completed,
                      )}
                      hasTrailingIcon={false}
                      className="w-full"
                    />
                  ) : null}
                  <CommunityRule sections={documentSections} hasSectionMenu />
                  {isCopy ? (
                    <>
                      <CopyFacts
                        className="lg:hidden"
                        lastChanged={rule.finishedAt}
                      />
                      <CopyNextStep
                        onInvite={() => void handleInviteMembers()}
                      />
                    </>
                  ) : (
                    <p className="measure-medium text-medium-paragraph text-[var(--color-content-invert-secondary)]">
                      {completed.askOrganizerLead}{" "}
                      <Link
                        href={`/#${ASK_ORGANIZER_HASH}`}
                        className="text-[var(--color-content-invert-primary)] underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {completed.askOrganizerLink}
                      </Link>
                    </p>
                  )}
                </div>
              </RuleDocumentScrollRegion>
            </div>
          </div>
        ) : null}
        {toast}
      </div>
      <RecordAgreement
        isOpen={recordOpen}
        onClose={() => {
          if (!recordBusy) setRecordOpen(false);
        }}
        dateValue={recordDate}
        howValue={recordHow}
        onDateChange={(value) => {
          setRecordDate(value);
          setRecordNothing(false);
        }}
        onHowChange={(value) => {
          setRecordHow(value);
          setRecordNothing(false);
        }}
        onSave={() => void handleSaveAgreement()}
        saveBusy={recordBusy}
        saveFailed={recordFailed}
        nothingToSave={recordNothing}
      />
      {confirmDialog}
    </>
  );
}

function CopyInviteCard({ onInvite }: { onInvite: () => void }) {
  const { completed } = useMessages().create.reviewAndComplete;

  return (
    <div className="section-clear flex w-full min-w-0 flex-col gap-[var(--space-400)] rounded-[var(--radius-500)] bg-[var(--color-surface-default-primary)] p-[var(--space-600)] max-lg:hidden">
      <h2 className="font-bricolage-grotesque text-small-heading text-[var(--color-content-default-primary)]">
        {completed.inviteCardTitle}
      </h2>
      <p className="measure-medium text-medium-paragraph text-[var(--color-content-default-secondary)]">
        {completed.inviteCardBody}
      </p>
      <Button size="large" className="self-start" onClick={onInvite}>
        {completed.inviteYourMembers}
      </Button>
    </div>
  );
}

/** Beside the Rule on wide windows, after it on narrow ones. */
function CopyFacts({
  className,
  lastChanged,
}: {
  className: string;
  lastChanged: string | undefined;
}) {
  const { completed } = useMessages().create.reviewAndComplete;

  return (
    <div className={`flex w-full flex-col ${className}`}>
      <h2 className="sr-only">{completed.factsHeading}</h2>
      <dl className="border-t border-[var(--color-border-default-primary)]">
        <RuleFactRow
          label={completed.whoCanEdit}
          value={completed.whoCanEditValue}
        />
        <RuleFactRow
          label={completed.whoCanSee}
          value={completed.whoCanSeeValue}
        />
        {lastChanged ? (
          <RuleFactRow
            label={completed.lastChanged}
            value={formatInviteLastChanged(lastChanged)}
          />
        ) : null}
      </dl>
    </div>
  );
}

function CopyNextStep({ onInvite }: { onInvite: () => void }) {
  const { completed } = useMessages().create.reviewAndComplete;

  return (
    <div className="flex w-full min-w-0 flex-col gap-[var(--space-400)] border-t border-[var(--color-border-default-primary)] pt-[var(--space-1000)]">
      <h2 className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-invert-primary)]">
        {completed.readyTitle}
      </h2>
      <p className="measure-large text-medium-paragraph text-[var(--color-content-invert-secondary)]">
        {completed.readyBody}
      </p>
      <Button
        palette="inverse"
        size="large"
        className="self-start"
        onClick={onInvite}
      >
        {completed.inviteYourMembers}
      </Button>
    </div>
  );
}
