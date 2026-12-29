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
  changedSinceAgreed: string;
  changedSinceAgreedOn: string;
  /** Takes the place of how the community agreed once the Rule has changed. */
  changedSinceAgreedHelper?: string;
  recordAgreementAgain: string;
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
  const { recorded, date, how, changed } = agreement;
  const [agreed, agreedOn] = changed
    ? [copy.changedSinceAgreed, copy.changedSinceAgreedOn]
    : [copy.agreed, copy.agreedOn];
  const heading = !recorded
    ? copy.notYetAgreed
    : date
      ? agreedOn.replace("{date}", () => date)
      : agreed;
  const helper = !recorded
    ? copy.agreementHelper
    : changed
      ? (copy.changedSinceAgreedHelper ?? how)
      : how;
  const buttonLabel = !recorded
    ? copy.recordAgreement
    : changed
      ? copy.recordAgreementAgain
      : copy.changeAgreement;

  return (
    <div
      className={`flex w-full flex-col gap-[var(--space-400)] rounded-[var(--radius-200)] border border-[var(--color-content-invert-primary)] p-[var(--space-500)] ${className}`}
    >
      <div className="flex flex-col gap-[var(--space-100)]">
        <p className="break-words text-medium-label text-[var(--color-content-invert-primary)]">
          {heading}
        </p>
        {helper ? (
          <p className="measure-medium break-words text-small-paragraph text-[var(--color-content-invert-primary)]">
            {helper}
          </p>
        ) : null}
      </div>
      {canRecord && onRecord ? (
        <Button
          type="button"
          buttonType="outline"
          palette="inverse"
          size="small"
          className="self-start"
          onClick={onRecord}
        >
          {buttonLabel}
        </Button>
      ) : null}
      <p className="measure-small break-words text-small-paragraph text-[var(--color-content-invert-tertiary)]">
        {whoCanEdit}
      </p>
    </div>
  );
}
