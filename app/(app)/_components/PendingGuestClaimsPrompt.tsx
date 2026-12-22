"use client";

import { useCallback, useState } from "react";
import Button from "../../components/buttons/Button";
import Alert from "../../components/modals/Alert";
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const run = useCallback(
    async (action: "attach" | "decline") => {
      if (busy) return;
      setBusy(true);
      setError(null);
      const result = await respondToPendingGuestClaims(action);
      setBusy(false);
      if (!result.ok) {
        setError(t("guestClaimsError"));
        return;
      }
      setDismissed(true);
      onResolved();
    },
    [busy, onResolved, t],
  );

  if (rules.length === 0 || dismissed) return null;

  return (
    <>
      <Dialog
        isOpen
        onClose={() => {
          if (!busy) void run("decline");
        }}
        backdropVariant="blurredYellow"
        title={t("guestClaimsTitle")}
        description={t("guestClaimsDescription")}
        footer={
          <>
            <Button
              type="button"
              size="medium"
              buttonType="outline"
              palette="default"
              onClick={() => void run("decline")}
              disabled={busy}
            >
              {t("guestClaimsDecline")}
            </Button>
            <Button
              type="button"
              size="medium"
              buttonType="filled"
              palette="default"
              onClick={() => void run("attach")}
              disabled={busy}
            >
              {t("guestClaimsAttach")}
            </Button>
          </>
        }
      >
        <ul className="flex flex-col gap-2">
          {rules.map((rule) => (
            <li
              key={rule.id}
              className="text-small-paragraph text-[var(--color-content-default-primary)]"
            >
              {rule.title}
            </li>
          ))}
        </ul>
      </Dialog>
      {error ? (
        <div className="pointer-events-none fixed left-0 right-0 top-[41px] z-[60] flex justify-center px-4 pt-3 md:px-8 lg:top-[85px] lg:px-16 xl:top-[89px]">
          <div className="pointer-events-auto w-full max-w-[640px]">
            <Alert
              type="banner"
              status="danger"
              size="s"
              title={error}
              hasBodyText={false}
              hasLeadingIcon
              onClose={() => setError(null)}
              className="w-full"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
