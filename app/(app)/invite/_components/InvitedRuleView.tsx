"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { useRouter } from "next/navigation";
import CommunityLogo from "../../../components/asset/CommunityLogo";
import Logo from "../../../components/asset/Logo";
import Icon from "../../../components/asset/icon";
import Button from "../../../components/buttons/Button";
import Alert from "../../../components/modals/Alert";
import CommunityRule from "../../../components/type/CommunityRule";
import {
  RULE_STACK_GAP_CLASS,
  RuleTitleColumn,
} from "../../../components/type/CommunityRule/RuleColumns";
import { RuleDocumentScrollRegion } from "../../../components/type/CommunityRule/RuleDocumentScrollRegion";
import { useAuthModal } from "../../../contexts/AuthModalContext";
import { useTranslation } from "../../../contexts/MessagesContext";
import { useHasLeft } from "../../../hooks";
import {
  makeCopyPublishedRule,
  type MakeCopyRuleFailure,
} from "../../../../lib/create/api";
import { communityLogoUrl } from "../../../../lib/create/communityLogoUrl";
import { ruleSurfaceColor } from "../../../../lib/create/previewSurfaceColor";
import { communityPossessive } from "../../../../lib/create/ruleInviteCardMeta";
import { formatInviteLastChanged } from "../../../../lib/create/inviteLastChanged";
import {
  downloadStoredRuleAsPdf,
  printStoredRule,
} from "../../../../lib/create/ruleExport";
import { copyReadyPath } from "../../create/utils/copyReadyPath";
import {
  CREATE_FLOW_SCROLL_REGION_CLASS,
  CREATE_FLOW_VIEWPORT_FRAME_CLASS,
} from "../../create/components/createFlowLayoutTokens";
import { parsePublishedDocumentForCommunityRuleDisplay } from "../../../../lib/create/publishedDocumentToDisplaySections";
import { MakeACopyDialog } from "../../_components/MakeACopyDialog";
import type { CommunityRuleSection } from "../../../components/type/CommunityRule/CommunityRule.types";
import { RuleFactRow } from "../../_components/RuleFactRow";
import { RuleReaderAgreement } from "../../_components/RuleReaderAgreement";
import type { RuleAgreement } from "../../../../lib/ruleAgreement";
import {
  RULE_VISIBILITY,
  type RuleVisibility,
} from "../../../../lib/ruleVisibility";

const subscribeToNothing = () => () => {};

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
  const tCompleted = useTranslation("create.reviewAndComplete.completed");
  const router = useRouter();
  const { openLogin } = useAuthModal();
  const [copyOpen, setCopyOpen] = useState(openCopyDialog);
  const hasLeftRef = useHasLeft();
  const copyingRef = useRef(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copyFailure, setCopyFailure] = useState<MakeCopyRuleFailure | null>(
    null,
  );
  const [bannerOpen, setBannerOpen] = useState(true);
  const [outputNotice, setOutputNotice] = useState<{
    status: "positive" | "warning" | "danger";
    title: string;
    description: string;
  } | null>(null);
  const surfaceStyle = {
    "--section-surface": ruleSurfaceColor(document),
  } as CSSProperties;

  const sections: CommunityRuleSection[] = useMemo(
    () => parsePublishedDocumentForCommunityRuleDisplay(document),
    [document],
  );
  const possessive = communityPossessive(title);
  // The server does not know the reader's time zone, and the first render has to match it.
  const lastChanged = useSyncExternalStore(
    subscribeToNothing,
    () => formatInviteLastChanged(updatedAt),
    () => formatInviteLastChanged(updatedAt, "UTC"),
  );
  const makerEmail = isBeingDeleted ? null : (ownerEmail ?? inviterEmail);
  const invitedTitle = inviterEmail
    ? t("bannerTitle").replace("{email}", inviterEmail)
    : t("bannerTitleNoEmail");
  const bannerTitle = isBeingDeleted ? t("deletingTitle") : invitedTitle;
  const invitedDescription = makerEmail
    ? t("bannerDescription").replace("{email}", makerEmail)
    : t("bannerDescriptionNoEmail");
  const bannerDescription = isBeingDeleted
    ? t("deletingDescription")
    : invitedDescription;
  const whoCanEdit = isBeingDeleted
    ? t("whoCanEditDeleting")
    : (makerEmail ?? t("whoCanEditUnknown"));
  const onlyMakerCanEdit = makerEmail
    ? t("onlyMakerCanEdit").replace("{email}", makerEmail)
    : t("onlyMakerCanEditUnknown");
  const linkOn =
    visibility === RULE_VISIBILITY.shared_by_link ||
    visibility === RULE_VISIBILITY.public_and_featured;
  const whoCanSee = linkOn ? t("whoCanSeeAnyoneWithLink") : t("whoCanSeeValue");
  const privacy = linkOn
    ? t("privacyAnyoneWithLink")
    : t("privacy").replace("{name}", title);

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
    agreementChanged: agreement.changed,
  };

  const handlePdf = async () => {
    try {
      await downloadStoredRuleAsPdf(storedRule, window.location.origin);
      setOutputNotice({
        status: "positive",
        title: tCompleted("pdfDownloadedTitle"),
        description: tCompleted("pdfDownloadedDescription"),
      });
    } catch {
      setOutputNotice({
        status: "danger",
        title: t("exportFailedTitle"),
        description: t("exportFailedDescription"),
      });
    }
  };

  const handlePrint = () => {
    const opened = printStoredRule(storedRule, window.location.origin);
    setOutputNotice(
      opened
        ? null
        : {
            status: "warning",
            title: tCompleted("printBlockedTitle"),
            description: tCompleted("printBlockedDescription"),
          },
    );
  };

  const handleCopy = useCallback(
    async (communityName: string, logoUrl: string | null) => {
      if (copyingRef.current) return;
      copyingRef.current = true;
      setIsCopying(true);
      setCopyFailure(null);
      const result = await makeCopyPublishedRule(
        ruleId,
        communityName,
        logoUrl,
      );
      // A copy that was made waits in Profile.
      if (hasLeftRef.current) return;
      if (result.ok === false) {
        copyingRef.current = false;
        setIsCopying(false);
        if (result.status === 401) {
          setCopyOpen(false);
          openLogin({ nextPath: `/invite/${encodeURIComponent(ruleId)}` });
          return;
        }
        setCopyFailure(result);
        return;
      }
      router.push(copyReadyPath(result));
    },
    [hasLeftRef, openLogin, ruleId, router],
  );

  const openCopy = () => {
    setCopyFailure(null);
    setCopyOpen(true);
  };

  const topRoom = bannerOpen
    ? "lg:pt-[var(--space-1000)]"
    : "lg:pt-[var(--space-800)]";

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
          {/* As in CreateFlowTopNav: its words on the line of the buttons'. With
              0.97px on phones, Firefox would be more than 1px off. */}
          <div className="relative -top-[1.35px] flex md:-top-[2.85px]">
            <Logo size="createFlow" wordmark palette="inverse" />
          </div>
          <div className="flex items-center gap-[var(--space-300)]">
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
            <Button
              href="/profile"
              buttonType="outline"
              palette="inverse"
              className="md:button-s"
            >
              {t("profile")}
            </Button>
          </div>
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
        <div
          className={`page-container flex flex-1 flex-col ${RULE_STACK_GAP_CLASS} py-[var(--space-800)] lg:grid lg:grid-cols-12 lg:gap-[var(--space-600)] lg:py-0 tall:lg:min-h-0 tall:lg:overflow-hidden`}
        >
          <RuleTitleColumn
            title={title}
            description={summary ?? undefined}
            logo={
              <CommunityLogo
                name={title}
                src={communityLogoUrl(document.communityAvatarUrl)}
              />
            }
            className={`lg:col-span-5 ${topRoom}`}
          >
            <RuleReaderAgreement
              className="print:hidden"
              title={title}
              agreement={agreement}
              whoCanEdit={
                isBeingDeleted ? t("nobodyCanEdit") : onlyMakerCanEdit
              }
            />
            <PdfAndPrint
              className="max-lg:hidden"
              onPdf={() => void handlePdf()}
              onPrint={handlePrint}
            />
          </RuleTitleColumn>
          <div className="min-w-0 lg:col-span-7 tall:lg:min-h-0">
            <RuleDocumentScrollRegion
              label={`${communityPossessive(title)} Rule`}
              className={`relative flex min-w-0 flex-col lg:-mx-[var(--space-400)] lg:px-[var(--space-400)] tall:lg:h-full tall:lg:overflow-y-auto tall:lg:overflow-x-hidden ${CREATE_FLOW_SCROLL_REGION_CLASS}`}
            >
              <div
                className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] lg:gap-[var(--space-1400)] lg:pb-[var(--space-2400)] ${topRoom}`}
              >
                <CommunityRule
                  sections={sections}
                  hasSectionMenu
                  className="min-w-0"
                />
                <PdfAndPrint
                  className="lg:hidden"
                  onPdf={() => void handlePdf()}
                  onPrint={handlePrint}
                />
                <div className="flex w-full flex-col print:hidden">
                  <h2 className="sr-only">{t("factsHeading")}</h2>
                  <dl className="border-t border-[var(--color-border-default-primary)]">
                    <RuleFactRow label={t("whoCanEdit")} value={whoCanEdit} />
                    <RuleFactRow label={t("whoCanSee")} value={whoCanSee} />
                    <RuleFactRow label={t("lastChanged")} value={lastChanged} />
                  </dl>
                </div>
                <div className="section-clear flex w-full min-w-0 flex-col gap-[var(--space-400)] rounded-[var(--radius-500)] bg-[var(--color-surface-default-primary)] p-[var(--space-600)] print:hidden">
                  <h2 className="font-bricolage-grotesque text-small-heading text-[var(--color-content-default-primary)]">
                    {t("copyCardTitle")}
                  </h2>
                  <p className="measure-medium text-medium-paragraph text-[var(--color-content-default-secondary)]">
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
                  <p className="measure-small text-small-paragraph text-[var(--color-content-default-tertiary)]">
                    {t("copyCardHelper")}
                  </p>
                </div>
                {isBeingDeleted ? null : (
                  <div className="flex w-full min-w-0 flex-col gap-[var(--space-400)] border-t border-[var(--color-border-default-primary)] pt-[var(--space-1000)] print:hidden">
                    <h2 className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-invert-primary)]">
                      {t("startCardTitle")}
                    </h2>
                    <p className="measure-large text-large-paragraph text-[var(--color-content-invert-secondary)]">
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
                    <p className="measure-small text-small-paragraph text-[var(--color-content-invert-tertiary)]">
                      {privacy}
                    </p>
                  </div>
                )}
              </div>
            </RuleDocumentScrollRegion>
          </div>
        </div>
      </div>

      {outputNotice ? (
        <div className="sticky bottom-0 z-[2] shrink-0 print:hidden">
          <Alert
            key={outputNotice.title}
            type="toast"
            status={outputNotice.status}
            title={outputNotice.title}
            description={outputNotice.description}
            onClose={() => setOutputNotice(null)}
          />
        </div>
      ) : null}

      <MakeACopyDialog
        isOpen={copyOpen}
        onClose={() => {
          if (!copyingRef.current) setCopyOpen(false);
        }}
        originalName={title}
        document={document}
        viewerEmail={viewerEmail}
        isCopying={isCopying}
        failure={copyFailure}
        onConfirm={(communityName, logoUrl) => {
          void handleCopy(communityName, logoUrl);
        }}
      />
    </div>
  );
}

/** Beside the Rule on wide windows, after it on narrow ones. */
function PdfAndPrint({
  className,
  onPdf,
  onPrint,
}: {
  className: string;
  onPdf: () => void;
  onPrint: () => void;
}) {
  const t = useTranslation("pages.invite");

  return (
    <div
      className={`flex flex-wrap gap-[var(--space-300)] print:hidden ${className}`}
    >
      <Button
        buttonType="outline"
        palette="inverse"
        size="medium"
        leadingIcon={<Icon name="picture_as_pdf" size={16} />}
        onClick={onPdf}
      >
        {t("downloadPdf")}
      </Button>
      <Button
        buttonType="outline"
        palette="inverse"
        size="medium"
        leadingIcon={<Icon name="print" size={16} />}
        onClick={onPrint}
      >
        {t("print")}
      </Button>
    </div>
  );
}
