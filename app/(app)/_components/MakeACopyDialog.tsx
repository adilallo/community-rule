"use client";

/**
 * Figma: "Invite - Make a copy" (24393:23552), phone (24397:24312)
 * The logo field: "Modal / Customize (template)" (24991:40503)
 */
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import LogoUpload from "../../components/controls/LogoUpload";
import TextInput from "../../components/controls/TextInput";
import Dialog from "../../components/modals/Dialog";
import InputLabel from "../../components/type/InputLabel";
import { useTranslation } from "../../contexts/MessagesContext";
import { useLogoUpload } from "../../hooks";
import type { MakeCopyRuleFailure } from "../../../lib/create/copyRequests";
import {
  communityPossessive,
  inviteRuleCountsInDigits,
  inviteRuleCountsSpoken,
} from "../../../lib/create/ruleInviteCardMeta";

const COMMUNITY_NAME_MAX = 48;

export function MakeACopyDialog({
  isOpen,
  onClose,
  originalName,
  document,
  viewerEmail,
  isCopying,
  failure,
  onConfirm,
}: {
  isOpen: boolean;
  onClose: () => void;
  originalName: string;
  document: Record<string, unknown>;
  viewerEmail: string;
  isCopying: boolean;
  failure: MakeCopyRuleFailure | null;
  /** Called once a logo still on its way has arrived. */
  onConfirm: (_title: string, _logoUrl: string | null) => void;
}) {
  const t = useTranslation("modals.makeACopy");
  const tProfile = useTranslation("pages.profile");
  const tLogo = useTranslation("logoUpload");
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const logo = useLogoUpload({ onUploaded: ({ url }) => setLogoUrl(url) });
  /** The press that waits for its logo. Closing the dialog drops it. */
  const waitingRef = useRef<symbol | null>(null);
  const [isWaiting, setIsWaiting] = useState(false);

  const { cancel: cancelLogo } = logo;
  // Whoever goes Back while it waits did not get a copy, and must not later.
  useEffect(
    () => () => {
      waitingRef.current = null;
      cancelLogo();
    },
    [cancelLogo],
  );

  const stopWaiting = () => {
    waitingRef.current = null;
    setIsWaiting(false);
  };

  const close = () => {
    if (isCopying) return;
    stopWaiting();
    cancelLogo();
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (waitingRef.current) return;
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      setNameError(t("nameRequired"));
      nameRef.current?.focus();
      return;
    }
    if (!logo.busy) {
      onConfirm(trimmed, logoUrl);
      return;
    }
    const press = Symbol();
    waitingRef.current = press;
    setIsWaiting(true);
    const outcome = await logo.settled();
    if (waitingRef.current !== press) return;
    stopWaiting();
    // The field says what went wrong. The next press goes on without this file.
    if (outcome.kind === "failed") return;
    onConfirm(trimmed, outcome.kind === "added" ? outcome.url : logoUrl);
  };

  const failureWords = ({ status, retryAfterMs }: MakeCopyRuleFailure) => {
    if (retryAfterMs) return t("copiedMomentAgo");
    return status === 404 ? tProfile("ruleGone") : t("copyFailed");
  };

  const facts = [
    {
      label: t("comesWithTitle"),
      value: t("comesWithBody").replace(
        "{counts}",
        inviteRuleCountsInDigits(document),
      ),
    },
    {
      label: t("staysWithTitle").replace("{name}", originalName),
      value: t("staysWithBody"),
    },
  ];

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      title={t("title")}
      description={t("description")
        .replace("{possessive}", communityPossessive(originalName))
        .replace("{counts}", inviteRuleCountsSpoken(document))}
      showCancelButton
      showNextButton
      cancelButtonText={t("cancel")}
      nextButtonText={t("confirm")}
      nextButtonForm={formId}
      nextButtonLoading={isCopying || isWaiting}
      nextButtonLoadingText={t("copying")}
      cancelButtonDisabled={isCopying}
      error={failure ? failureWords(failure) : null}
      onCancel={close}
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-6"
      >
        <TextInput
          ref={nameRef}
          id="make-copy-community-name"
          hasHelpIcon={false}
          label={t("communityNameLabel")}
          placeholder={t("communityNamePlaceholder")}
          autoComplete="off"
          value={title}
          maxLength={COMMUNITY_NAME_MAX}
          error={Boolean(nameError)}
          textHint={nameError ?? t("communityNameHint")}
          onChange={(event) => {
            setTitle(event.target.value);
            setNameError(null);
          }}
        />
        <div className="flex flex-col gap-[8px]">
          <InputLabel label={tLogo("fieldLabel")} size="s" tone="primary" />
          <LogoUpload
            layout="field"
            label={tLogo("fieldLabel")}
            communityName={title}
            logoUrl={logoUrl}
            status={logo.status}
            hint={tLogo("fieldHint")}
            onFile={logo.start}
            onCancel={cancelLogo}
            onRetry={logo.retry}
            onRemove={() => {
              cancelLogo();
              setLogoUrl(null);
            }}
          />
        </div>
      </form>
      <dl className="flex w-full flex-col gap-3 rounded-[var(--radius-400)] bg-[var(--color-surface-default-secondary)] px-3 py-4">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-0.5">
            <dt className="text-small-label text-[var(--color-content-default-tertiary)]">
              {label}
            </dt>
            <dd className="text-medium-paragraph text-[var(--color-content-default-primary)]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="measure-small text-small-paragraph text-[var(--color-content-default-tertiary)]">
        {t("copyNote").replace("{email}", viewerEmail)}
      </p>
    </Dialog>
  );
}
