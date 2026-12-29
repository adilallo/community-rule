"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Login from "../../components/modals/Login";
import { LoginBackLink } from "../../components/modals/Login/LoginBackLink";
import CreateModalBody from "../../components/modals/Create/CreateModalBody.container";
import ModalFooter from "../../components/modals/ModalFooter";
import Button from "../../components/buttons/Button";
import messages from "../../../messages/en/index";
import { isWholeLinkToken } from "../../../lib/create/confirmLinkPaths";

const confirmPageBgClass =
  "min-h-[100dvh] bg-[var(--color-surface-invert-brand-primary)]";

/** A button that opens the link and says something along with it. */
export type ConfirmLinkChoice = {
  label: string;
  fields: Record<string, string>;
};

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
  /** Takes the place of the one button. The first is the filled one. */
  choices?: ConfirmLinkChoice[];
};

/**
 * Figma: Overlay / Modal / Login (22078:587823)
 * Confirm by a button, so a mail scanner's GET cannot spend a one-time link.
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
  choices,
}: ConfirmLinkScreenProps) {
  const router = useRouter();
  const titleId = useId();
  const formId = useId();
  const [pressed, setPressed] = useState<number | null>(null);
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
    // Back can bring this page out of the browser's cache as it was when it left.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPressed(null);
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
            className="rounded-[var(--radius-100)] outline-none hover:opacity-90 focus-visible:shadow-[var(--shadow-focus-default)] md:focus-visible:shadow-[var(--shadow-focus-invert)]"
          >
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
            {/* A form each: a button turned off as it is pressed sends no value. */}
            {(choices ?? [{ label: buttonLabel, fields: {} }]).map(
              ({ fields }, index) => (
                <form
                  key={index}
                  id={`${formId}-${index}`}
                  method="POST"
                  action={action}
                  className="hidden"
                  onSubmit={() => setPressed(index)}
                >
                  <input type="hidden" name="token" value={token} />
                  {Object.entries(fields).map(([name, value]) => (
                    <input key={name} type="hidden" name={name} value={value} />
                  ))}
                </form>
              ),
            )}
            <ModalFooter
              showNextButton={!choices}
              nextButtonText={buttonLabel}
              nextButtonForm={`${formId}-0`}
              nextButtonLoading={pressed !== null}
              nextButtonLoadingText={messages.common.buttons.opening}
              nextButtonAutoFocus
              startContent={<LoginBackLink />}
              footerContent={choices?.map(({ label }, index) => (
                <Button
                  key={label}
                  type="submit"
                  form={`${formId}-${index}`}
                  buttonType={index === 0 ? "filled" : "outline"}
                  size="medium"
                  disabled={pressed !== null && pressed !== index}
                  loading={pressed === index}
                  loadingText={messages.common.buttons.opening}
                >
                  {label}
                </Button>
              ))}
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
