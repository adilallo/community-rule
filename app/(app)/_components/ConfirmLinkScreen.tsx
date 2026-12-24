"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Login from "../../components/modals/Login";
import Button from "../../components/buttons/Button";
import ContentLockup from "../../components/type/ContentLockup";
import messages from "../../../messages/en/index";
import { isWholeLinkToken } from "../../../lib/create/confirmLinkPaths";

const confirmPageBgClass =
  "min-h-[100dvh] bg-[var(--color-surface-invert-brand-primary)]";

export type ConfirmLinkScreenProps = {
  title: string;
  description: string;
  buttonLabel: string;
  action: string;
  token: string;
  backHref: string;
  backLabel: string;
  missingTitle: string;
  missingDescription: string;
  missingHref: string;
  missingButtonLabel: string;
};

/**
 * Figma: Overlay / Modal / Login (22078:587823)
 * One-button confirm so a mail scanner's GET cannot spend a one-time link.
 */
export function ConfirmLinkScreen({
  title,
  description,
  buttonLabel,
  action,
  token,
  backHref,
  backLabel,
  missingTitle,
  missingDescription,
  missingHref,
  missingButtonLabel,
}: ConfirmLinkScreenProps) {
  const router = useRouter();
  const titleId = useId();
  const [submitting, setSubmitting] = useState(false);
  const hasToken = isWholeLinkToken(token);
  const heading = hasToken
    ? { title, description }
    : { title: missingTitle, description: missingDescription };

  useEffect(() => {
    const previous = document.title;
    document.title = messages.metadata.titleTemplate.replace(
      "%s",
      heading.title,
    );
    return () => {
      document.title = previous;
    };
  }, [heading.title]);

  useEffect(() => {
    // Back can bring this page out of the browser's cache with the button still off.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setSubmitting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  return (
    <div className={confirmPageBgClass}>
      <Login
        isOpen
        usePortal={false}
        backdropVariant="solid"
        showCloseButton={false}
        onClose={() => {
          router.push(backHref);
        }}
        ariaLabelledBy={titleId}
        belowCard={
          <Link
            href={backHref}
            className="text-small-paragraph text-[color:var(--color-content-default-tertiary)] md:text-[color:var(--color-content-invert-tertiary)] text-center hover:opacity-90"
          >
            {backLabel}
          </Link>
        }
      >
        <div className="flex min-h-0 flex-1 flex-col gap-6 pt-2">
          <ContentLockup
            titleId={titleId}
            title={heading.title}
            description={heading.description}
            variant="login"
            alignment="left"
          />
          {hasToken ? (
            <form
              method="POST"
              action={action}
              className="mt-auto flex flex-col gap-4"
              onSubmit={() => setSubmitting(true)}
            >
              <input type="hidden" name="token" value={token} />
              <Button
                type="submit"
                size="large"
                buttonType="filled"
                palette="default"
                autoFocus
                disabled={submitting}
                className="w-full"
              >
                {buttonLabel}
              </Button>
            </form>
          ) : (
            <Button
              href={missingHref}
              size="large"
              buttonType="filled"
              palette="default"
              className="mt-auto w-full"
            >
              {missingButtonLabel}
            </Button>
          )}
        </div>
      </Login>
    </div>
  );
}
