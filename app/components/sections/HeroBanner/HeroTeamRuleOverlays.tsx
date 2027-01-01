"use client";

import { useCallback, useId, useRef, useState } from "react";
import { copyTeamRule } from "../../../../lib/create/copyRequests";
import { MakeACopyDialog } from "../../../(app)/_components/MakeACopyDialog";
import { useExampleRuleCopy } from "../../../(app)/_components/useExampleRuleCopy";
import CommunityLogo from "../../asset/CommunityLogo";
import Logo from "../../asset/Logo";
import Button from "../../buttons/Button";
import Alert from "../../modals/Alert";
import { RuleColumns } from "../../type/CommunityRule/RuleColumns";
import type { CommunityRuleSection } from "../../type/CommunityRule";
import ModalHeader from "../../modals/ModalHeader";
import CreateModalBody from "../../modals/Create/CreateModalBody.container";
import CreateModalFrame from "../../modals/Create/CreateModalFrame.container";
import { FadeOnClose } from "../../modals/Create/FadeOnClose";
import { useCreateModalA11y } from "../../modals/Create/useCreateModalA11y";
import { useTranslation } from "../../../contexts/MessagesContext";

export type TeamRulePartOverlayModel = {
  part: string;
  title: string;
  body: string;
};

export function TeamRulePartOverlay({
  part,
  onClose,
}: {
  part: TeamRulePartOverlayModel | null;
  onClose: () => void;
}) {
  const t = useTranslation("heroBanner");
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const isOpen = part !== null;
  useCreateModalA11y(isOpen, onClose, dialogRef);
  if (!part) return null;

  return (
    <CreateModalFrame
      isOpen
      onOverlayClick={onClose}
      ariaLabelledBy={titleId}
      overlayRef={overlayRef}
      dialogRef={dialogRef}
    >
      <ModalHeader
        onClose={onClose}
        showMoreOptionsButton={false}
        closeButtonAriaLabel={t("partOverlayClose")}
      />
      <CreateModalBody
        header={
          <div className="flex flex-col gap-2">
            <p className="text-xx-small-label font-medium uppercase tracking-[0.02em] text-[var(--color-content-default-tertiary)]">
              {part.part}
            </p>
            <h2
              id={titleId}
              className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)]"
            >
              {part.title}
            </h2>
          </div>
        }
      >
        <p className="text-medium-paragraph text-[var(--color-content-default-primary)]">
          {part.body}
        </p>
      </CreateModalBody>
    </CreateModalFrame>
  );
}

type TeamRuleFullOverlayProps = {
  title: string;
  description: string;
  sections: CommunityRuleSection[];
  onClose: () => void;
};

/** Off the page while closed, so a late answer for its copy opens nothing. */
export function TeamRuleFullOverlay({
  open,
  ...rule
}: TeamRuleFullOverlayProps & { open: boolean }) {
  return open ? <OpenTeamRule {...rule} /> : null;
}

function OpenTeamRule({
  title,
  description,
  sections,
  onClose,
}: TeamRuleFullOverlayProps) {
  const t = useTranslation("heroBanner");
  const tCopy = useTranslation("pages.useCasesCompletedRule.topNav");
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [copyUnavailable, setCopyUnavailable] = useState(false);
  const onUnavailable = useCallback(() => setCopyUnavailable(true), []);
  const {
    openCopy,
    copyEmail,
    isCopying,
    copyFailure,
    closeCopy,
    confirmCopy,
  } = useExampleRuleCopy({ copyRule: copyTeamRule, onUnavailable });
  useCreateModalA11y(true, onClose, dialogRef);

  return (
    <>
      {/* useCreateModalA11y takes Tab stops from the dialog's parent. Without
          this box that is the page, and focus lands behind the Rule. */}
      <div className="motion-dialog fixed inset-0 z-[9998] overflow-y-auto before:fixed before:inset-0 before:-z-10 before:bg-[var(--color-surface-invert-brand-primary)]">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="section-tint flex min-h-full flex-col [--section-surface:var(--color-surface-invert-brand-primary)] tall:h-full tall:overflow-hidden"
        >
          <div className="relative z-[21] shrink-0 md:section-header-band">
            <div className="page-container flex items-center justify-between gap-[var(--space-300)] py-[var(--space-300)] md:py-[var(--space-400)]">
              <Logo size="createFlow" palette="inverse" onClick={onClose} />
              <div className="flex flex-wrap items-center justify-end gap-[var(--space-300)]">
                <Button
                  buttonType="outline"
                  palette="inverse"
                  size="small"
                  onClick={() => {
                    setCopyUnavailable(false);
                    void openCopy();
                  }}
                  ariaLabel={tCopy("duplicateAriaLabel")}
                >
                  {tCopy("duplicate")}
                </Button>
                <Button
                  buttonType="outline"
                  palette="inverse"
                  size="small"
                  onClick={onClose}
                  ariaLabel={t("backToHome")}
                >
                  <span className="md:hidden">{t("back")}</span>
                  <span className="hidden md:inline">{t("backToHome")}</span>
                </Button>
              </div>
            </div>
          </div>
          <RuleColumns
            title={title}
            titleId={titleId}
            description={description}
            logo={<CommunityLogo src={null} name={title} />}
            sections={sections}
          />
          {copyUnavailable ? (
            <div className="z-20 shrink-0">
              <Alert
                type="toast"
                status="danger"
                title={tCopy("duplicateFailedTitle")}
                description={tCopy("duplicateFailedDescription")}
                hasLeadingIcon
                hasBodyText
                onClose={() => setCopyUnavailable(false)}
              />
            </div>
          ) : null}
        </div>
        <FadeOnClose />
      </div>
      <MakeACopyDialog
        isOpen={copyEmail !== null}
        onClose={closeCopy}
        originalName={title}
        document={{ sections }}
        viewerEmail={copyEmail ?? ""}
        isCopying={isCopying}
        failure={copyFailure}
        onConfirm={(communityName, logoUrl) =>
          void confirmCopy(communityName, logoUrl)
        }
      />
    </>
  );
}
