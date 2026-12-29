"use client";

import { useTranslation } from "../../contexts/MessagesContext";
import type { RuleAgreement } from "../../../lib/ruleAgreement";
import { RuleAgreementStatus } from "./RuleAgreementStatus";

/**
 * When and how a community agreed to its Rule, for someone who can only read
 * it. Everyone with the link sees it, so `whoCanEdit`, which names a person, is
 * for invited people only.
 *
 * Figma: "Read only / Agreed" (28878:473320, phone 28878:473670).
 */
export function RuleReaderAgreement({
  title,
  agreement,
  whoCanEdit,
  className,
}: {
  title: string;
  agreement: RuleAgreement;
  whoCanEdit?: string;
  className?: string;
}) {
  const t = useTranslation("pages.ruleDetail");
  return (
    <RuleAgreementStatus
      className={className}
      agreement={agreement}
      whoCanEdit={whoCanEdit}
      canRecord={false}
      copy={{
        notYetAgreed: t("notYetAgreed"),
        agreementHelper: t("readerNotRecorded").replace("{name}", () => title),
        recordAgreement: "",
        changeAgreement: "",
        agreed: t("agreed"),
        agreedOn: t("agreedOn"),
        changedSinceAgreed: t("changedSinceAgreed"),
        changedSinceAgreedOn: t("changedSinceAgreedOn"),
        recordAgreementAgain: "",
      }}
    />
  );
}
