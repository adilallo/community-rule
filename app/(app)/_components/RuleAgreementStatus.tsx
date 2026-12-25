"use client";

import Button from "../../components/buttons/Button";
import type { RuleAgreement } from "../../../lib/ruleAgreement";

export type RuleAgreementStatusCopy = {
  notYetAgreed: string;
  agreementHelper: string;
  recordAgreement: string;
  changeAgreement: string;
  agreed: string;
  agreedOn: string;
};

type RuleAgreementStatusProps = {
  agreement: RuleAgreement;
  /** One line naming who can edit the Rule, written for the person reading. */
  whoCanEdit: string;
  canRecord: boolean;
  onRecord?: () => void;
  copy: RuleAgreementStatusCopy;
  className?: string;
};

export function RuleAgreementStatus({
  agreement,
  whoCanEdit,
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
  const helper = agreement.recorded ? agreement.how : copy.agreementHelper;

  return (
    <div
      className={`flex w-full flex-col gap-[var(--space-200)] rounded-[var(--radius-200)] border border-[var(--color-content-invert-primary)] p-[var(--space-400)] ${className}`}
    >
      <p className="text-medium-paragraph font-bold text-[var(--color-content-invert-primary)]">
        {heading}
      </p>
      {helper ? (
        <p className="measure-small break-words text-small-paragraph text-[var(--color-content-invert-primary)]">
          {helper}
        </p>
      ) : null}
      {canRecord && onRecord ? (
        <Button
          type="button"
          buttonType="outline"
          palette="inverse"
          size="small"
          className="self-start"
          onClick={onRecord}
        >
          {agreement.recorded ? copy.changeAgreement : copy.recordAgreement}
        </Button>
      ) : null}
      <p className="measure-small break-words text-small-paragraph text-[var(--color-content-invert-tertiary)]">
        {whoCanEdit}
      </p>
    </div>
  );
}
