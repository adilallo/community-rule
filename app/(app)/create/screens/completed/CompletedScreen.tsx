"use client";

import { useCallback, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CommunityRule from "../../../../components/type/CommunityRule";
import type { CommunityRuleSection } from "../../../../components/type/CommunityRule/CommunityRule.types";
import Link from "next/link";
import Alert from "../../../../components/modals/Alert";
import RecordAgreement from "../../../../components/modals/RecordAgreement";
import { RuleAgreementStatus } from "../../../_components/RuleAgreementStatus";
import { useMessages } from "../../../../contexts/MessagesContext";
import {
  fetchPublishedRuleDetail,
  patchRuleAgreement,
} from "../../../../../lib/create/api";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../../lib/create/publishedDocumentToDisplaySections";
import {
  finishedAtIso,
  GUEST_COMPLETED_BANNER,
  readLastPublishedRule,
  writeLastPublishedRule,
  type GuestCompletedBanner,
  type StoredLastPublishedRule,
} from "../../../../../lib/create/lastPublishedRule";
import {
  emptyRuleAgreement,
  type RuleAgreement,
} from "../../../../../lib/ruleAgreement";
import { ASK_ORGANIZER_HASH } from "../../../../../lib/sharePaths";
import { useCreateFlowMdUp } from "../../hooks/useCreateFlowMdUp";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import {
  CREATE_FLOW_MD_UP_GRID_CELL_CLASS,
  CREATE_FLOW_PAGE_GUTTER_CLASS,
  CREATE_FLOW_SCROLL_REGION_CLASS,
  CREATE_FLOW_TWO_COLUMN_MAX_WIDTH_CLASS,
} from "../../components/createFlowLayoutTokens";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
} from "../../utils/flowSteps";
import {
  CREATE_FLOW_COPIED_QUERY,
  CREATE_FLOW_COPIED_VALUE,
} from "../../../../../lib/create/invitePaths";
import { communityPossessive } from "../../../../../lib/create/ruleInviteCardMeta";
import messages from "../../../../../messages/en/index";
import { RuleDocumentScrollRegion } from "../../../../components/type/CommunityRule/RuleDocumentScrollRegion";

function emptyCompletedDocumentState(): {
  headerTitle: string;
  headerDescription: string | undefined;
  documentSections: CommunityRuleSection[];
  ownerEmail: string | null;
  agreement: RuleAgreement;
  publishedRuleId: string | null;
} {
  return {
    headerTitle: "",
    headerDescription: undefined,
    documentSections: [],
    ownerEmail: null,
    agreement: emptyRuleAgreement(),
    publishedRuleId: null,
  };
}

function uiFromStored(stored: StoredLastPublishedRule): {
  headerTitle: string;
  headerDescription: string | undefined;
  documentSections: CommunityRuleSection[];
  ownerEmail: string | null;
  agreement: RuleAgreement;
  publishedRuleId: string | null;
} {
  const parsed = parsePublishedDocumentForCommunityRuleDisplay(stored.document);
  const sum =
    typeof stored.summary === "string" ? stored.summary.trim() : "";
  return {
    headerTitle: stored.title,
    headerDescription: sum.length > 0 ? sum : undefined,
    documentSections: parsed,
    ownerEmail: stored.ownerEmail ?? null,
    agreement: stored.agreement ?? emptyRuleAgreement(),
    publishedRuleId: stored.id,
  };
}

function initialCompletedUi(
  ruleIdFromUrl: string | null,
): {
  headerTitle: string;
  headerDescription: string | undefined;
  documentSections: CommunityRuleSection[];
  ownerEmail: string | null;
  agreement: RuleAgreement;
  publishedRuleId: string | null;
} {
  if (typeof sessionStorage === "undefined") {
    return emptyCompletedDocumentState();
  }
  const stored = readLastPublishedRule();
  if (!stored) {
    return emptyCompletedDocumentState();
  }
  if (ruleIdFromUrl && stored.id !== ruleIdFromUrl) {
    return emptyCompletedDocumentState();
  }
  return uiFromStored(stored);
}

export function CompletedScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ruleIdParam = searchParams.get("ruleId");
  const celebrateInUrl =
    searchParams.get(CREATE_FLOW_COMPLETED_CELEBRATE_QUERY) ===
    CREATE_FLOW_COMPLETED_CELEBRATE_VALUE;
  const copiedInUrl =
    searchParams.get(CREATE_FLOW_COPIED_QUERY) === CREATE_FLOW_COPIED_VALUE;
  const storedForCopy = ruleIdParam ? null : readLastPublishedRule();
  const copiedFromTitle = storedForCopy?.copiedFromTitle;
  const copiedNameHit = storedForCopy?.copiedNameHit ?? null;
  const initialGuestBanner = storedForCopy?.guestBanner ?? null;
  const mdUp = useCreateFlowMdUp();
  const m = useMessages();
  const completed = m.create.reviewAndComplete.completed;

  const initial = initialCompletedUi(ruleIdParam);
  const [toastDismissed, setToastDismissed] = useState(false);
  /** Latch: toast copy should survive `router.replace` after we strip `?celebrate=1`. */
  const [showCelebrateToast] = useState(celebrateInUrl);
  const [showCopiedReady] = useState(copiedInUrl);
  const [headerTitle, setHeaderTitle] = useState(initial.headerTitle);
  const [headerDescription, setHeaderDescription] = useState<
    string | undefined
  >(initial.headerDescription);
  const [documentSections, setDocumentSections] =
    useState<CommunityRuleSection[]>(initial.documentSections);
  const [guestBanner, setGuestBanner] = useState<GuestCompletedBanner | null>(
    initialGuestBanner,
  );
  const [ownerEmail, setOwnerEmail] = useState<string | null>(
    initial.ownerEmail,
  );
  const [agreement, setAgreement] = useState<RuleAgreement>(initial.agreement);
  const [publishedRuleId, setPublishedRuleId] = useState<string | null>(
    initial.publishedRuleId,
  );
  useEffect(() => {
    if (!headerTitle) return;
    const previous = document.title;
    const pageTitle = `${communityPossessive(headerTitle)} Rule`;
    document.title = messages.metadata.titleTemplate.replace("%s", pageTitle);
    return () => {
      document.title = previous;
    };
  }, [headerTitle]);

  const [recordOpen, setRecordOpen] = useState(false);
  const [recordDate, setRecordDate] = useState("");
  const [recordHow, setRecordHow] = useState("");
  const [recordBusy, setRecordBusy] = useState(false);
  const [recordFailed, setRecordFailed] = useState(false);

  const applyStored = useCallback((stored: StoredLastPublishedRule) => {
    const next = uiFromStored(stored);
    setHeaderTitle(next.headerTitle);
    setHeaderDescription(next.headerDescription);
    setDocumentSections(next.documentSections);
    setOwnerEmail(next.ownerEmail);
    setAgreement(next.agreement);
    setPublishedRuleId(next.publishedRuleId);
  }, []);

  useEffect(() => {
    const stored = readLastPublishedRule();
    if (!stored) return;
    if (ruleIdParam && stored.id !== ruleIdParam) return;
    applyStored(stored);
  }, [applyStored, ruleIdParam]);

  useEffect(() => {
    if (!ruleIdParam) return;
    let cancelled = false;
    void (async () => {
      const detail = await fetchPublishedRuleDetail(ruleIdParam);
      if (cancelled) return;
      if (
        !detail ||
        !detail.viewerIsOwner ||
        detail.rule.document === null ||
        typeof detail.rule.document !== "object" ||
        Array.isArray(detail.rule.document)
      ) {
        router.replace(`/rules/${encodeURIComponent(ruleIdParam)}`);
        return;
      }
      const doc = detail.rule.document as Record<string, unknown>;
      const finishedAt = finishedAtIso(detail.rule.createdAt);
      const nextAgreement = detail.rule.agreement ?? emptyRuleAgreement();
      const nextOwner =
        typeof detail.rule.ownerEmail === "string"
          ? detail.rule.ownerEmail
          : detail.rule.ownerEmail === null
            ? null
            : undefined;
      const stored: StoredLastPublishedRule = {
        id: detail.rule.id,
        title: detail.rule.title,
        summary: detail.rule.summary,
        document: doc,
        ...(finishedAt ? { finishedAt } : {}),
        ...(nextOwner !== undefined ? { ownerEmail: nextOwner } : {}),
        agreement: nextAgreement,
      };
      writeLastPublishedRule(stored);
      const parsed = parsePublishedDocumentForCommunityRuleDisplay(doc);
      if (parsed.length === 0) {
        router.replace(`/rules/${encodeURIComponent(ruleIdParam)}`);
        return;
      }
      queueMicrotask(() => {
        applyStored(stored);
      });
      router.replace("/create/completed");
    })();
    return () => {
      cancelled = true;
    };
  }, [applyStored, ruleIdParam, router]);

  useEffect(() => {
    if (!celebrateInUrl && !copiedInUrl) return;
    router.replace("/create/completed");
  }, [celebrateInUrl, copiedInUrl, router]);

  const handleSaveAgreement = useCallback(async () => {
    if (!publishedRuleId || recordBusy) return;
    setRecordBusy(true);
    setRecordFailed(false);
    const result = await patchRuleAgreement(publishedRuleId, {
      date: recordDate,
      how: recordHow,
    });
    setRecordBusy(false);
    if (result.ok === false) {
      setRecordFailed(true);
      return;
    }
    setAgreement(result.agreement);
    const stored = readLastPublishedRule();
    if (stored && stored.id === publishedRuleId) {
      writeLastPublishedRule({
        ...stored,
        agreement: result.agreement,
      });
    }
    setRecordOpen(false);
  }, [publishedRuleId, recordBusy, recordDate, recordHow]);

  const surfaceCopied = showCopiedReady || Boolean(copiedFromTitle);
  const surfaceClass = surfaceCopied
    ? "section-tint [--section-surface:var(--color-surface-invert-brand-lavender)]"
    : "section-tint [--section-surface:var(--color-surface-invert-brand-teal)]";

  const toast =
    !toastDismissed && (showCopiedReady || showCelebrateToast) ? (
    <div
      className="fixed bottom-0 left-0 right-0 z-10 w-full"
      role="status"
      aria-live="polite"
    >
      <Alert
        type="toast"
        status={showCopiedReady ? "default" : "positive"}
        title={
          showCopiedReady
            ? completed.copyReadyToastTitle
            : completed.toastTitle
        }
        description={
          showCopiedReady
            ? completed.copyReadyToastDescription.replace(
                "{possessive}",
                communityPossessive(copiedFromTitle ?? ""),
              )
            : completed.toastDescription
        }
        hasLeadingIcon
        hasBodyText
        onClose={() => setToastDismissed(true)}
        className="w-full"
      />
    </div>
  ) : null;

  return (
    <>
      <div className={`flex min-h-0 w-full flex-1 flex-col overflow-hidden ${surfaceClass} md:h-full`}>
        <div
          className={`mx-auto grid min-h-0 w-full grid-cols-1 gap-4 ${CREATE_FLOW_PAGE_GUTTER_CLASS} max-md:h-full max-md:grid-rows-[auto_minmax(0,1fr)] max-md:overflow-hidden max-md:pt-[var(--space-800)] max-md:pb-8 md:h-full md:grid-cols-2 md:grid-rows-1 md:items-stretch md:justify-items-center md:gap-[var(--space-1200)] md:overflow-hidden md:py-0 ${CREATE_FLOW_TWO_COLUMN_MAX_WIDTH_CLASS}`}
        >
          <div
            className={`flex shrink-0 flex-col justify-start min-h-0 overflow-hidden md:justify-center md:pb-8 ${CREATE_FLOW_MD_UP_GRID_CELL_CLASS}`}
          >
            <CreateFlowHeaderLockup
              title={headerTitle}
              description={headerDescription}
              justification="left"
              size="L"
              palette="inverse"
            />
            {headerTitle && !surfaceCopied ? (
              <p className="mt-[var(--space-400)] max-w-[640px] text-small-paragraph text-[var(--color-content-invert-secondary)]">
                {completed.askOrganizerLead ? (
                  <>
                    {completed.askOrganizerLead}{" "}
                  </>
                ) : null}
                <Link
                  href={`/#${ASK_ORGANIZER_HASH}`}
                  className="text-small-paragraph text-[var(--color-content-invert-primary)] underline"
                >
                  {completed.askOrganizerLink}
                </Link>
              </p>
            ) : null}
          </div>
          <RuleDocumentScrollRegion
            label={
              headerTitle
                ? `${communityPossessive(headerTitle)} Rule`
                : "Rule"
            }
            data-create-flow-rule-column
            className={`relative flex min-h-0 flex-col overflow-x-hidden overflow-y-auto md:max-h-full md:self-stretch ${CREATE_FLOW_SCROLL_REGION_CLASS} ${CREATE_FLOW_MD_UP_GRID_CELL_CLASS}`}
          >
            <div
              className={`pointer-events-none sticky top-0 z-10 hidden h-5 shrink-0 bg-gradient-to-b from-0% via-50% to-transparent md:block ${
                surfaceCopied
                  ? "from-[var(--color-lavender-lavender150,#d1bdf3)]/55 via-[var(--color-lavender-lavender150,#d1bdf3)]/20"
                  : "from-[var(--color-teal-teal50,#c9fef9)]/55 via-[var(--color-teal-teal50,#c9fef9)]/20"
              }`}
              aria-hidden
            />
            <div className="w-full min-w-0 py-0 md:pb-8">
              {guestBanner ? (
                <div className="mb-[var(--space-400)]">
                  <Alert
                    type="banner"
                    status="warning"
                    title={
                      guestBanner === GUEST_COMPLETED_BANNER.invitesSkipped
                        ? completed.guestInvitesSkippedTitle
                        : completed.guestClaimHintTitle
                    }
                    description={
                      guestBanner === GUEST_COMPLETED_BANNER.invitesSkipped
                        ? completed.guestInvitesSkippedDescription
                        : completed.guestClaimHintDescription
                    }
                    hasLeadingIcon
                    hasBodyText
                    onClose={() => {
                      const stored = readLastPublishedRule();
                      if (stored?.guestBanner) {
                        const { guestBanner: _dropped, ...rest } = stored;
                        writeLastPublishedRule(rest);
                      }
                      setGuestBanner(null);
                    }}
                    className="w-full"
                  />
                </div>
              ) : null}
              {copiedNameHit && copiedFromTitle ? (
                <div className="mb-[var(--space-400)]">
                  <Alert
                    type="banner"
                    status="warning"
                    title={completed.copyNameHitTitle.replace(
                      "{name}",
                      copiedFromTitle,
                    )}
                    description={completed.copyNameHitDescription
                      .replace("{entry}", copiedNameHit.entryTitle)
                      .replace("{category}", copiedNameHit.categoryName)}
                    hasLeadingIcon
                    hasBodyText
                    hasTrailingIcon={false}
                    className="w-full"
                  />
                </div>
              ) : null}
              {publishedRuleId || headerTitle ? (
                <div className="mb-[var(--space-400)]">
                  <RuleAgreementStatus
                    agreement={agreement}
                    ownerEmail={ownerEmail}
                    canRecord={Boolean(publishedRuleId)}
                    onRecord={() => {
                      setRecordDate(agreement.date ?? "");
                      setRecordHow(agreement.how ?? "");
                      setRecordFailed(false);
                      setRecordOpen(true);
                    }}
                    copy={{
                      notYetAgreed: completed.notYetAgreed,
                      agreementHelper: completed.agreementHelper,
                      recordAgreement: completed.recordAgreement,
                      agreed: completed.agreed,
                      agreedOn: completed.agreedOn,
                      penHolder: completed.penHolder,
                    }}
                  />
                </div>
              ) : null}
              <CommunityRule
                sections={documentSections}
                useCardStyle={!mdUp}
                className={mdUp ? "min-w-0" : "w-full min-w-0 p-4"}
              />
            </div>
          </RuleDocumentScrollRegion>
        </div>
      </div>
      {toast}
      <RecordAgreement
        isOpen={recordOpen}
        onClose={() => {
          if (!recordBusy) setRecordOpen(false);
        }}
        dateValue={recordDate}
        howValue={recordHow}
        onDateChange={setRecordDate}
        onHowChange={setRecordHow}
        onSave={() => void handleSaveAgreement()}
        saveBusy={recordBusy}
        saveFailed={recordFailed}
      />
    </>
  );
}
