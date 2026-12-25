"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "../../../components/asset/Logo";
import Button from "../../../components/buttons/Button";
import Alert from "../../../components/modals/Alert";
import CommunityRule from "../../../components/type/CommunityRule";
import { RuleDocumentScrollRegion } from "../../../components/type/CommunityRule/RuleDocumentScrollRegion";
import { useTranslation } from "../../../contexts/MessagesContext";
import { makeCopyPublishedRule } from "../../../../lib/create/api";
import { howToSuggestChangesSentence } from "../../../../lib/create/howToSuggestChanges";
import { communityPossessive } from "../../../../lib/create/ruleInviteCardMeta";
import { CREATE_FLOW_COPIED_QUERY, CREATE_FLOW_COPIED_VALUE } from "../../../../lib/create/invitePaths";
import { formatInviteLastChanged } from "../../../../lib/create/inviteLastChanged";
import { writeLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import {
  downloadStoredRuleAsPdf,
  printStoredRule,
} from "../../../../lib/create/ruleExport";
import { createCompletedPath } from "../../create/utils/createFlowPaths";
import { CreateFlowHeaderLockup } from "../../create/components/CreateFlowHeaderLockup";
import { useCreateFlowMdUp } from "../../create/hooks/useCreateFlowMdUp";
import {
  CREATE_FLOW_SCROLL_REGION_CLASS,
  CREATE_FLOW_VIEWPORT_FRAME_CLASS,
} from "../../create/components/createFlowLayoutTokens";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { MakeACopyDialog } from "./MakeACopyDialog";
import type { CommunityRuleSection } from "../../../components/type/CommunityRule/CommunityRule.types";
import { RuleAgreementStatus } from "../../_components/RuleAgreementStatus";
import type { RuleAgreement } from "../../../../lib/ruleAgreement";
import { RULE_VISIBILITY, type RuleVisibility } from "../../../../lib/ruleVisibility";

const SURFACE =
  "section-tint [--section-surface:var(--color-surface-invert-brand-teal)]";

export type InvitedRuleViewProps = {
  ruleId: string;
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
  updatedAt: string;
  inviterEmail: string | null;
  ownerEmail: string | null;
  visibility: RuleVisibility;
  isBeingDeleted?: boolean;
  agreement: RuleAgreement;
  viewerEmail: string;
  countsSpoken: string;
  openCopyDialog?: boolean;
};

export function InvitedRuleView({
  ruleId,
  title,
  summary,
  document,
  updatedAt,
  inviterEmail,
  ownerEmail,
  visibility,
  isBeingDeleted = false,
  agreement,
  viewerEmail,
  countsSpoken,
  openCopyDialog = false,
}: InvitedRuleViewProps) {
  const t = useTranslation("pages.invite");
  const router = useRouter();
  const mdUp = useCreateFlowMdUp();
  const [copyOpen, setCopyOpen] = useState(openCopyDialog);
  const [copyBusy, setCopyBusy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [exportError, setExportError] = useState(false);

  const sections: CommunityRuleSection[] =
    parsePublishedDocumentForCommunityRuleDisplay(document);
  const possessive = communityPossessive(title);
  const lastChanged = formatInviteLastChanged(updatedAt);
  const penEmail = isBeingDeleted ? null : (ownerEmail ?? inviterEmail);
  const invitedTitle = inviterEmail
    ? t("bannerTitle").replace("{email}", inviterEmail)
    : t("bannerTitleNoEmail");
  const bannerTitle = isBeingDeleted ? t("deletingTitle") : invitedTitle;
  const suggestWords = howToSuggestChangesSentence(document);
  const invitedDescription = [
    penEmail
      ? t("bannerWhoCanEdit").replace("{email}", penEmail)
      : t("bannerDescription"),
    suggestWords
      ? t("bannerSuggestChange").replace("{words}", () => suggestWords)
      : t("bannerNextMeeting"),
  ].join(" ");
  const bannerDescription = isBeingDeleted
    ? t("deletingDescription")
    : invitedDescription;
  const whoCanEdit = isBeingDeleted
    ? t("whoCanEditDeleting")
    : (penEmail ?? t("whoCanEditUnknown"));
  const linkOn =
    visibility === RULE_VISIBILITY.shared_by_link ||
    visibility === RULE_VISIBILITY.public_and_featured;
  const whoCanSee = linkOn ? t("whoCanSeeAnyoneWithLink") : t("whoCanSeeValue");
  const privacy = linkOn
    ? t("privacyAnyoneWithLink")
    : t("privacy").replace("{name}", title);
  const agreementHelper = agreement.recorded
    ? agreement.how ?? ""
    : t("readerNotRecorded").replace("{name}", title);

  useEffect(() => {
    if (!openCopyDialog) return;
    router.replace(`/invite/${encodeURIComponent(ruleId)}`);
  }, [openCopyDialog, ruleId, router]);

  const handlePdf = useCallback(() => {
    try {
      downloadStoredRuleAsPdf(
        {
          id: ruleId,
          title,
          summary,
          document,
          agreementRecorded: agreement.recorded,
          agreementDate: agreement.date,
          agreementHow: agreement.how,
        },
        window.location.origin,
      );
      setExportError(false);
    } catch {
      setExportError(true);
    }
  }, [agreement, document, ruleId, summary, title]);

  const handlePrint = useCallback(() => {
    const opened = printStoredRule(
        {
          id: ruleId,
          title,
          summary,
          document,
          agreementRecorded: agreement.recorded,
          agreementDate: agreement.date,
          agreementHow: agreement.how,
        },
        window.location.origin,
      );
    setExportError(!opened);
  }, [agreement, document, ruleId, summary, title]);

  const handleCopy = useCallback(
    async (communityName: string) => {
      setCopyBusy(true);
      setCopyError(null);
      const result = await makeCopyPublishedRule(ruleId, communityName);
      setCopyBusy(false);
      if (result.ok === false) {
        setCopyError(t("copyFailed"));
        return;
      }
      writeLastPublishedRule({
        id: result.id,
        title: result.title,
        summary: result.summary,
        document: result.document,
        copiedFromTitle: result.copiedFromTitle,
        copiedNameHit: result.copiedNameHit,
      });
      router.push(
        createCompletedPath({
          [CREATE_FLOW_COPIED_QUERY]: CREATE_FLOW_COPIED_VALUE,
        }),
      );
    },
    [ruleId, router, t],
  );

  return (
    <div className={`${CREATE_FLOW_VIEWPORT_FRAME_CLASS} ${SURFACE}`}>
      <header
        className={`${SURFACE} w-full print:hidden`}
        role="banner"
      >
        <nav
          className="page-container flex items-center justify-between py-[var(--space-300)] md:py-[var(--space-400)]"
          aria-label={t("navAria")}
        >
          <Logo size="createFlow" wordmark palette="inverse" />
          <Button
            buttonType="outline"
            palette="inverse"
            size="xsmall"
            type="button"
            ariaLabel={t("makeACopyAria")}
            className="md:button-s"
            onClick={() => {
              setCopyError(null);
              setCopyOpen(true);
            }}
          >
            {t("makeACopy")}
          </Button>
        </nav>
      </header>

      <div className="flex w-full flex-1 flex-col tall:min-h-0 tall:overflow-y-auto tall:lg:overflow-hidden">
        <div
          className="page-container flex flex-1 flex-col gap-[var(--space-800)] py-[var(--space-800)] lg:grid lg:grid-cols-12 lg:gap-[var(--space-600)] lg:py-0 tall:lg:min-h-0 tall:lg:overflow-hidden"
        >
          <div
            className="flex min-w-0 shrink-0 flex-col lg:justify-center lg:pb-8 lg:col-span-5"
          >
            <CreateFlowHeaderLockup
              title={title}
              description={summary ?? undefined}
              justification="left"
              size="L"
              palette="inverse"
            />
            <div className="mt-[var(--space-400)] print:hidden">
              <RuleAgreementStatus
                agreement={agreement}
                ownerEmail={penEmail}
                canRecord={false}
                copy={{
                  notYetAgreed: t("notYetAgreed"),
                  agreementHelper,
                  recordAgreement: "",
                  agreed: t("agreed"),
                  agreedOn: t("agreedOn"),
                  penHolder: t("penHolder"),
                }}
              />
            </div>
          </div>
          <RuleDocumentScrollRegion
            label={`${communityPossessive(title)} Rule`}
            className={`relative flex min-w-0 flex-col overflow-x-hidden tall:lg:max-h-full tall:lg:min-h-0 tall:lg:self-stretch tall:lg:overflow-y-auto ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:col-span-7`}
          >
            <div className="flex w-full min-w-0 flex-col gap-[var(--space-600)] lg:pb-[var(--space-2400)]">
              <div className="print:hidden">
                <Alert
                  type="banner"
                  status="default"
                  title={bannerTitle}
                  description={bannerDescription}
                  hasLeadingIcon
                  hasBodyText
                  hasTrailingIcon={false}
                  className="w-full"
                />
              </div>
              <div className="flex flex-wrap gap-[var(--space-300)] print:hidden">
                <Button
                  buttonType="outline"
                  palette="inverse"
                  size="xsmall"
                  type="button"
                  className="md:button-s"
                  onClick={handlePdf}
                >
                  {t("downloadPdf")}
                </Button>
                <Button
                  buttonType="outline"
                  palette="inverse"
                  size="xsmall"
                  type="button"
                  className="md:button-s"
                  onClick={handlePrint}
                >
                  {t("print")}
                </Button>
              </div>
              {exportError ? (
                <p role="alert" className="text-small-paragraph print:hidden">
                  {t("exportFailedDescription")}
                </p>
              ) : null}
              <CommunityRule
                sections={sections}
                useCardStyle={!mdUp}
                className={mdUp ? "min-w-0" : "w-full min-w-0 p-4"}
              />
              <div className="flex w-full flex-col border-t border-[var(--color-content-invert-secondary)] print:hidden">
                <h2 className="sr-only">{t("factsHeading")}</h2>
                <FactRow label={t("whoCanEdit")} value={whoCanEdit} />
                <FactRow label={t("whoCanSee")} value={whoCanSee} />
                <FactRow label={t("lastChanged")} value={lastChanged} />
              </div>
              <div className="flex w-full min-w-0 flex-col gap-[var(--space-400)] rounded-[var(--radius-400)] bg-[var(--color-surface-invert-brand-primary)] p-[var(--space-600)] text-[var(--color-content-invert-primary)] print:hidden">
                <p className="font-bricolage text-x-small-heading">
                  {t("copyCardTitle")}
                </p>
                <p className="text-small-paragraph">
                  {t(
                    isBeingDeleted ? "copyCardBodyDeleting" : "copyCardBody",
                  ).replace("{counts}", countsSpoken)}
                </p>
                <Button
                  buttonType="outline"
                  palette="inverse"
                  size="small"
                  type="button"
                  className="self-start"
                  onClick={() => {
                    setCopyError(null);
                    setCopyOpen(true);
                  }}
                >
                  {t("makeACopy")}
                </Button>
                <p className="text-x-small-paragraph text-[var(--color-content-invert-secondary)]">
                  {t("copyCardHelper")}
                </p>
              </div>
              {isBeingDeleted ? null : (
                <div className="flex w-full min-w-0 flex-col gap-[var(--space-400)] text-[var(--color-content-invert-primary)] print:hidden">
                  <p className="font-bricolage text-x-small-heading">
                    {t("startCardTitle")}
                  </p>
                  <p className="text-small-paragraph">
                    {t("startCardBody").replace("{possessive}", possessive)}
                  </p>
                  <Button
                    buttonType="outline"
                    palette="inverse"
                    size="small"
                    type="button"
                    className="self-start"
                    onClick={() => {
                      setCopyError(null);
                      setCopyOpen(true);
                    }}
                  >
                    {t("makeACopy")}
                  </Button>
                  <p className="text-small-paragraph text-[var(--color-content-invert-secondary)]">
                    {privacy}
                  </p>
                </div>
              )}
            </div>
          </RuleDocumentScrollRegion>
        </div>
      </div>

      <MakeACopyDialog
        isOpen={copyOpen}
        onClose={() => {
          if (!copyBusy) setCopyOpen(false);
        }}
        possessive={possessive}
        countsSpoken={countsSpoken}
        viewerEmail={viewerEmail}
        busy={copyBusy}
        error={copyError}
        onConfirm={(communityName) => {
          void handleCopy(communityName);
        }}
      />
    </div>
  );
}

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-[var(--space-400)] border-b border-[var(--color-content-invert-secondary)] py-[var(--space-300)]">
      <p className="text-small-label text-[var(--color-content-invert-secondary)]">
        {label}
      </p>
      <p className="text-right text-small-paragraph text-[var(--color-content-invert-primary)]">
        {value}
      </p>
    </div>
  );
}
