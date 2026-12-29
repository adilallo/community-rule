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
};

/**
 * Hold-deploy accept/decline for guest Rules that travelled with a login link.
 * Profile and post-login create landings mount this; it is not a new Figma surface.
 */
export function PendingGuestClaimsPrompt({
  rules,
  onResolved,
}: PendingGuestClaimsPromptProps) {
  const t = useTranslation("pages.profile");
  const [saving, setSaving] = useState<"attach" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const run = useCallback(
    async (action: "attach" | "decline") => {
      if (saving) return;
      setSaving(action);
      setError(null);
      const result = await respondToPendingGuestClaims(action).catch(() => ({
        ok: false as const,
      }));
      setSaving(null);
      if (!result.ok) {
        setError(t("guestClaimsError"));
        return;
      }
      setDismissed(true);
      onResolved();
    },
    [onResolved, saving, t],
  );

  if (rules.length === 0 || dismissed) return null;

  return (
    <Dialog
      isOpen
      onClose={() => {
        if (!saving) setDismissed(true);
      }}
      title={t("guestClaimsTitle")}
      description={t("guestClaimsDescription")}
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
