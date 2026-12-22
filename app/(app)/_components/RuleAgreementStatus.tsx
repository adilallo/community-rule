"use client";

import Button from "../../components/buttons/Button";
import type { RuleAgreement } from "../../../lib/ruleAgreement";

export type RuleAgreementStatusCopy = {
  notYetAgreed: string;
  agreementHelper: string;
  recordAgreement: string;
  agreed: string;
  agreedOn: string;
  penHolder: string;
};

type RuleAgreementStatusProps = {
  agreement: RuleAgreement;
  ownerEmail: string | null;
  canRecord: boolean;
  onRecord?: () => void;
  copy: RuleAgreementStatusCopy;
  className?: string;
};

export function RuleAgreementStatus({
  agreement,
  ownerEmail,
  canRecord,
  onRecord,
  copy,
  className = "",
}: RuleAgreementStatusProps) {
  const heading = agreement.recorded
    ? agreement.date
      ? copy.agreedOn.replace("{date}", agreement.date)
      : copy.agreed
    : copy.notYetAgreed;
  const helper = agreement.recorded
    ? agreement.how
    : copy.agreementHelper;
  const penLine =
    ownerEmail && ownerEmail.length > 0
      ? copy.penHolder.replace("{email}", ownerEmail)
      : null;

  return (
    <div
      className={`flex w-full flex-col gap-[var(--space-300)] rounded-[var(--radius-400)] border border-[var(--color-content-invert-secondary)] p-[var(--space-400)] ${className}`}
    >
      <p className="font-bricolage text-x-small-heading text-[var(--color-content-invert-primary)]">
        {heading}
      </p>
      {helper ? (
        <p className="text-small-paragraph text-[var(--color-content-invert-secondary)]">
          {helper}
        </p>
      ) : null}
      {canRecord && !agreement.recorded && onRecord ? (
        <Button
          type="button"
          buttonType="outline"
          palette="inverse"
          size="xsmall"
          className="self-start"
          onClick={onRecord}
        >
          {copy.recordAgreement}
        </Button>
      ) : null}
      {penLine ? (
        <p className="text-x-small-paragraph text-[var(--color-content-invert-secondary)]">
          {penLine}
        </p>
      ) : null}
    </div>
  );
}
