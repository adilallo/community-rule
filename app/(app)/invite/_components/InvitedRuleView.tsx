"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import CommunityLogo from "../../../components/asset/CommunityLogo";
import Logo from "../../../components/asset/Logo";
import Icon from "../../../components/asset/icon";
import Button from "../../../components/buttons/Button";
import CommunityRule from "../../../components/type/CommunityRule";
import { RuleDocumentScrollRegion } from "../../../components/type/CommunityRule/RuleDocumentScrollRegion";
import { useTranslation } from "../../../contexts/MessagesContext";
import { makeCopyPublishedRule } from "../../../../lib/create/api";
import { communityLogoUrl } from "../../../../lib/create/communityLogoUrl";
import { ruleSurfaceColor } from "../../../../lib/create/previewSurfaceColor";
import { communityPossessive } from "../../../../lib/create/ruleInviteCardMeta";
import {
  CREATE_FLOW_COPIED_QUERY,
  CREATE_FLOW_COPIED_VALUE,
} from "../../../../lib/create/invitePaths";
import { formatInviteLastChanged } from "../../../../lib/create/inviteLastChanged";
import { writeLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import {
  downloadStoredRuleAsPdf,
  printStoredRule,
} from "../../../../lib/create/ruleExport";
import { createCompletedPath } from "../../create/utils/createFlowPaths";
import { CreateFlowHeaderLockup } from "../../create/components/CreateFlowHeaderLockup";
import {
  CREATE_FLOW_SCROLL_REGION_CLASS,
  CREATE_FLOW_VIEWPORT_FRAME_CLASS,
} from "../../create/components/createFlowLayoutTokens";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { MakeACopyDialog } from "./MakeACopyDialog";
import type { CommunityRuleSection } from "../../../components/type/CommunityRule/CommunityRule.types";
import { RuleAgreementStatus } from "../../_components/RuleAgreementStatus";
import type { RuleAgreement } from "../../../../lib/ruleAgreement";
import {
  RULE_VISIBILITY,
  type RuleVisibility,
} from "../../../../lib/ruleVisibility";

const SECTION_ID_PREFIX = "rule-section";

export type InvitedRuleViewProps = {
  ruleId: string;
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
  updatedAt: string;
  inviterEmail: string | null;
  ownerEmail: string | null;
  visibility: RuleVisibility;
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
  agreement,
  viewerEmail,
  countsSpoken,
  openCopyDialog = false,
}: InvitedRuleViewProps) {
  const t = useTranslation("pages.invite");
  const tCompleted = useTranslation("create.reviewAndComplete.completed");
  const router = useRouter();
  const [copyOpen, setCopyOpen] = useState(openCopyDialog);
  const [copyBusy, setCopyBusy] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [bannerOpen, setBannerOpen] = useState(true);
  const [outputError, setOutputError] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const surfaceStyle = {
    "--section-surface": ruleSurfaceColor(document),
  } as CSSProperties;

  const sections: CommunityRuleSection[] =
    parsePublishedDocumentForCommunityRuleDisplay(document);
  const possessive = communityPossessive(title);
  const lastChanged = formatInviteLastChanged(updatedAt);
  const penEmail = ownerEmail ?? inviterEmail;
  const bannerTitle = inviterEmail
    ? t("bannerTitle").replace("{email}", inviterEmail)
    : t("bannerTitleNoEmail");
  const bannerDescription = penEmail
    ? t("bannerWhoCanEdit").replace("{email}", penEmail)
    : t("bannerDescription");
  const whoCanEdit = penEmail ?? t("whoCanEditUnknown");
  const linkOn =
    visibility === RULE_VISIBILITY.shared_by_link ||
    visibility === RULE_VISIBILITY.public_and_featured;
  const whoCanSee = linkOn ? t("whoCanSeeAnyoneWithLink") : t("whoCanSeeValue");
  const privacy = linkOn
    ? t("privacyAnyoneWithLink")
    : t("privacy").replace("{name}", title);
  const agreementHelper = agreement.recorded
    ? (agreement.how ?? "")
    : t("readerNotRecorded").replace("{name}", title);

  useEffect(() => {
    if (!openCopyDialog) return;
    router.replace(`/invite/${encodeURIComponent(ruleId)}`);
  }, [openCopyDialog, ruleId, router]);

  const storedRule = {
    id: ruleId,
    title,
    summary,
    document,
    agreementRecorded: agreement.recorded,
    agreementDate: agreement.date,
    agreementHow: agreement.how,
  };

  const handlePdf = async () => {
    try {
      await downloadStoredRuleAsPdf(storedRule, window.location.origin);
      setOutputError(null);
    } catch {
      setOutputError({
        title: t("exportFailedTitle"),
        description: t("exportFailedDescription"),
      });
    }
  };

  const handlePrint = () => {
    const opened = printStoredRule(storedRule, window.location.origin);
    setOutputError(
      opened
        ? null
        : {
            title: tCompleted("printBlockedTitle"),
            description: tCompleted("printBlockedDescription"),
          },
    );
  };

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

  const openCopy = () => {
    setCopyError(null);
    setCopyOpen(true);
  };

  return (
    <div
      className={`${CREATE_FLOW_VIEWPORT_FRAME_CLASS} section-tint`}
      style={surfaceStyle}
    >
      <header className="w-full print:hidden" role="banner">
        <nav
          className="page-container flex items-center justify-between py-[var(--space-300)] md:py-[var(--space-400)]"
          aria-label={t("navAria")}
        >
          <Logo size="createFlow" wordmark palette="inverse" />
          <Button
            buttonType="outline"
            palette="inverse"
            size="small"
            ariaLabel={t("makeACopyAria")}
            leadingIcon={<Icon name="content_copy" size={14} />}
            className="max-md:hidden"
            onClick={openCopy}
          >
            {t("makeACopy")}
          </Button>
        </nav>
      </header>

      <div
        className={`flex w-full flex-1 flex-col tall:min-h-0 tall:overflow-y-auto tall:lg:overflow-hidden ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
      >
        {bannerOpen ? (
          <div className="page-container shrink-0 pt-[var(--space-200)] print:hidden">
            <div className="section-clear flex w-full items-center gap-[var(--space-300)] rounded-[var(--radius-200)] bg-[var(--color-surface-default-tertiary)] px-[var(--space-400)] py-[var(--space-400)] text-[var(--color-content-default-primary)] md:px-[var(--space-600)]">
              <Icon name="mail" className="shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-100)] break-words">
                <p className="text-small-label md:text-medium-label">
                  {bannerTitle}
                </p>
                <p className="text-small-paragraph md:text-medium-paragraph">
                  {bannerDescription}
                </p>
              </div>
              <Button
                buttonType="ghost"
                size="large"
                ariaLabel={t("closeBanner")}
                hasText={false}
                leadingIcon={<Icon name="close" size={20} />}
                onClick={() => setBannerOpen(false)}
              />
            </div>
          </div>
        ) : null}
        <div className="page-container flex flex-1 flex-col gap-[var(--space-800)] py-[var(--space-800)] lg:grid lg:grid-cols-12 lg:gap-[var(--space-600)] lg:py-0 tall:lg:min-h-0 tall:lg:overflow-hidden">
          <div
            className={`flex min-w-0 shrink-0 flex-col gap-[var(--space-600)] lg:col-span-5 lg:pb-[var(--space-800)] lg:pt-[var(--space-1000)] tall:lg:-mx-[var(--space-100)] tall:lg:min-h-0 tall:lg:overflow-y-auto tall:lg:px-[var(--space-100)] ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
          >
            <CommunityLogo
              src={communityLogoUrl(document.communityAvatarUrl)}
            />
            <CreateFlowHeaderLockup
              title={title}
              description={summary ?? undefined}
              justification="left"
              palette="inverse"
            />
            {sections.length > 0 ? (
              <nav aria-label={t("sectionsAria")} className="print:hidden">
                <ul className="flex flex-wrap gap-x-[var(--space-400)] gap-y-[var(--space-300)] lg:gap-y-0">
                  {sections.map((section, index) => (
                    <li key={section.categoryName}>
                      <a
                        href={`#${SECTION_ID_PREFIX}-${index}`}
                        className="flex h-[32px] items-center text-small-paragraph text-[var(--color-content-invert-primary)] underline"
                      >
                        {section.categoryName}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
            <RuleAgreementStatus
              className="print:hidden"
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
            <div className="flex flex-wrap gap-[var(--space-300)] print:hidden">
              <Button
                buttonType="outline"
                palette="inverse"
                size="medium"
                leadingIcon={<Icon name="picture_as_pdf" size={16} />}
                onClick={() => void handlePdf()}
              >
                {t("downloadPdf")}
              </Button>
              <Button
                buttonType="outline"
                palette="inverse"
                size="medium"
                leadingIcon={<Icon name="print" size={16} />}
                onClick={handlePrint}
              >
                {t("print")}
              </Button>
            </div>
            {outputError ? (
              <div
                role="alert"
                className="text-small-paragraph text-[var(--color-content-invert-primary)] print:hidden"
              >
                <p className="font-medium">{outputError.title}</p>
                <p>{outputError.description}</p>
              </div>
            ) : null}
          </div>
          <RuleDocumentScrollRegion
            label={`${communityPossessive(title)} Rule`}
            className={`relative flex min-w-0 flex-col overflow-x-hidden tall:lg:max-h-full tall:lg:min-h-0 tall:lg:self-stretch tall:lg:overflow-y-auto ${CREATE_FLOW_SCROLL_REGION_CLASS} lg:col-span-7`}
          >
            <div className="flex w-full min-w-0 flex-col gap-[var(--space-1400)] lg:pb-[var(--space-2400)] lg:pt-[var(--space-1000)]">
              <CommunityRule
                sections={sections}
                sectionIdPrefix={SECTION_ID_PREFIX}
                className="min-w-0"
              />
              <div className="flex w-full flex-col print:hidden">
                <h2 className="sr-only">{t("factsHeading")}</h2>
                <dl className="border-t border-[var(--color-border-default-primary)]">
                  <FactRow label={t("whoCanEdit")} value={whoCanEdit} />
                  <FactRow label={t("whoCanSee")} value={whoCanSee} />
                  <FactRow label={t("lastChanged")} value={lastChanged} />
                </dl>
              </div>
              <div className="section-clear flex w-full min-w-0 flex-col gap-[var(--space-400)] rounded-[var(--radius-500)] bg-[var(--color-surface-default-primary)] p-[var(--space-600)] print:hidden">
                <h2 className="font-bricolage-grotesque text-small-heading text-[var(--color-content-default-primary)]">
                  {t("copyCardTitle")}
                </h2>
                <p className="text-medium-paragraph text-[var(--color-content-default-secondary)]">
                  {t("copyCardBody").replace("{counts}", countsSpoken)}
                </p>
                <Button
                  size="large"
                  leadingIcon={<Icon name="content_copy" size={20} />}
                  className="self-start"
                  onClick={openCopy}
                >
                  {t("makeACopy")}
                </Button>
                <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                  {t("copyCardHelper")}
                </p>
              </div>
              <div className="flex w-full min-w-0 flex-col gap-[var(--space-400)] border-t border-[var(--color-border-default-primary)] pt-[var(--space-1000)] print:hidden">
                <h2 className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-invert-primary)]">
                  {t("startCardTitle")}
                </h2>
                <p className="text-large-paragraph text-[var(--color-content-invert-secondary)]">
                  {t("startCardBody").replace("{possessive}", possessive)}
                </p>
                <Button
                  palette="inverse"
                  size="large"
                  leadingIcon={<Icon name="content_copy" size={20} />}
                  className="self-start"
                  onClick={openCopy}
                >
                  {t("makeACopy")}
                </Button>
                <p className="text-small-paragraph text-[var(--color-content-invert-tertiary)]">
                  {privacy}
                </p>
              </div>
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
    <div className="flex items-center gap-[var(--space-400)] border-b border-[var(--color-border-default-primary)] py-[var(--space-300)]">
      <dt className="w-[132px] shrink-0 text-small-label text-[var(--color-content-invert-tertiary)]">
        {label}
      </dt>
      <dd className="min-w-0 flex-1 text-medium-paragraph text-[var(--color-content-invert-primary)] break-words">
        {value}
      </dd>
    </div>
  );
}
