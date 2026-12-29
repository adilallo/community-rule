"use client";

/**
 * Figma: "Invite - Make a copy" (24393:23552), phone (24397:24312)
 */
import { useId, useRef, useState, type FormEvent } from "react";
import TextInput from "../../components/controls/TextInput";
import Dialog from "../../components/modals/Dialog";
import { useTranslation } from "../../contexts/MessagesContext";
import type { MakeCopyRuleFailure } from "../../../lib/create/api";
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
  onConfirm: (_title: string) => void;
}) {
  const t = useTranslation("modals.makeACopy");
  const tProfile = useTranslation("pages.profile");
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      setNameError(t("nameRequired"));
      nameRef.current?.focus();
      return;
    }
    onConfirm(trimmed);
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
      onClose={onClose}
      title={t("title")}
      description={t("description")
        .replace("{possessive}", communityPossessive(originalName))
        .replace("{counts}", inviteRuleCountsSpoken(document))}
      showCancelButton
      showNextButton
      cancelButtonText={t("cancel")}
      nextButtonText={t("confirm")}
      nextButtonForm={formId}
      nextButtonLoading={isCopying}
      nextButtonLoadingText={t("copying")}
      cancelButtonDisabled={isCopying}
      error={failure ? failureWords(failure) : null}
      onCancel={onClose}
    >
      <form id={formId} noValidate onSubmit={handleSubmit}>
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
