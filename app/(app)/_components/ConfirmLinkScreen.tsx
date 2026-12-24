"use client";

import { useEffect, useId } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Login from "../../components/modals/Login";
import { LoginBackLink } from "../../components/modals/Login/LoginBackLink";
import CreateModalBody from "../../components/modals/Create/CreateModalBody.container";
import ModalFooter from "../../components/modals/ModalFooter";
import Button from "../../components/buttons/Button";
import messages from "../../../messages/en/index";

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
  const formId = useId();
  const hasToken = token.length >= 10;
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
          <Link href={backHref} className="hover:opacity-90">
            {backLabel}
          </Link>
        }
      >
        <CreateModalBody
          titleId={titleId}
          title={heading.title}
          description={heading.description}
        />
        {hasToken ? (
          <>
            <form id={formId} method="POST" action={action} className="hidden">
              <input type="hidden" name="token" value={token} />
            </form>
            <ModalFooter
              showNextButton
              nextButtonText={buttonLabel}
              nextButtonForm={formId}
              nextButtonAutoFocus
              startContent={<LoginBackLink />}
            />
          </>
        ) : (
          <ModalFooter
            startContent={<LoginBackLink />}
            footerContent={
              <Button href={missingHref} size="medium">
                {missingButtonLabel}
              </Button>
            }
          />
        )}
      </Login>
    </div>
  );
}
