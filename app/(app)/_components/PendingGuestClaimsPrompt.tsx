"use client";

import { useCallback, useState } from "react";
import Dialog from "../../components/modals/Dialog";
import { useTranslation } from "../../contexts/MessagesContext";
import {
  respondToPendingGuestClaims,
  type PendingGuestRuleForClient,
} from "../../../lib/create/api";

export type PendingGuestClaimsPromptProps = {
  rules: PendingGuestRuleForClient[];
  onResolved: () => void;
  /** The account the page shows, whose question this is. */
  account: { id: string; email: string } | null | undefined;
  /** The login is another account's now, and nothing was changed. */
  onOtherAccount?: () => void;
};

/**
 * Hold-deploy accept/decline for guest Rules that wait on a login.
 * Profile and post-login create landings mount this; it is not a new Figma surface.
 */
export function PendingGuestClaimsPrompt({
  rules,
  onResolved,
  account,
  onOtherAccount,
}: PendingGuestClaimsPromptProps) {
  const t = useTranslation("pages.profile");
  const [saving, setSaving] = useState<"attach" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const run = useCallback(
    async (action: "attach" | "decline") => {
      if (saving || !account) return;
      setSaving(action);
      setError(null);
      const result = await respondToPendingGuestClaims(
        action,
        rules.map((rule) => rule.id),
        account.id,
      ).catch(() => ({ ok: false as const, isOtherAccount: false }));
      setSaving(null);
      if (result.ok === false) {
        if (result.isOtherAccount && onOtherAccount) {
          onOtherAccount();
          return;
        }
        setError(t("guestClaimsError"));
        return;
      }
      setDismissed(true);
      onResolved();
    },
    [account, onOtherAccount, onResolved, rules, saving, t],
  );

  if (rules.length === 0 || dismissed || !account) return null;
  const isOne = rules.length === 1;

  return (
    <Dialog
      isOpen
      onClose={() => {
        if (!saving) setDismissed(true);
      }}
      title={t(isOne ? "guestClaimsTitleOne" : "guestClaimsTitle").replace(
        "{email}",
        () => account.email,
      )}
      description={t(
        isOne ? "guestClaimsDescriptionOne" : "guestClaimsDescription",
      )}
      showCancelButton
      showNextButton
      cancelButtonText={t("guestClaimsDecline")}
      nextButtonText={t("guestClaimsAttach")}
      cancelButtonDisabled={saving === "attach"}
      cancelButtonLoading={saving === "decline"}
      cancelButtonLoadingText={t("guestClaimsSaving")}
      nextButtonDisabled={saving === "decline"}
      nextButtonLoading={saving === "attach"}
      nextButtonLoadingText={t("guestClaimsSaving")}
      error={error}
      onCancel={() => void run("decline")}
      onNext={() => void run("attach")}
    >
      <ul className="flex flex-col gap-2">
        {rules.map((rule) => (
          <li
            key={rule.id}
            className="text-medium-paragraph text-[var(--color-content-default-primary)]"
          >
            {rule.title}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
