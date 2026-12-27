"use client";

/**
 * Figma: "Modal / Customize (template)" (24991:40503).
 * Name, optional logo, description, and optional location before the
 * template decks. The question before typed answers go is
 * "Leave Customize" (26166:425962; phone 26166:426026).
 */

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Button from "../../../components/buttons/Button";
import Icon from "../../../components/asset/icon";
import TextInput from "../../../components/controls/TextInput";
import TextArea from "../../../components/controls/TextArea";
import Create from "../../../components/modals/Create";
import InputLabel from "../../../components/type/InputLabel";
import { useMessages, useTranslation } from "../../../contexts/MessagesContext";
import { COMMUNITY_TITLE_FIELD_MAX_LENGTH } from "./FinalReviewTitleEditModal";
import { COMMUNITY_CONTEXT_FIELD_MAX_LENGTH } from "./FinalReviewCommunityContextEditModal";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
import { useCommunityAvatarUpload } from "../hooks/useCommunityAvatarUpload";
import type { TemplateCustomizeFields } from "../hooks/useTemplateReviewActions";

const COMMUNITY_LOCATION_MAX_LENGTH = 200;

const COUNT_WORD_KEYS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19",
  "20",
] as const;

function countWord(
  count: number,
  words: Record<string, string>,
): string {
  const key = String(count);
  if ((COUNT_WORD_KEYS as readonly string[]).includes(key)) {
    const word = words[key];
    if (typeof word === "string" && word.length > 0) return word;
  }
  return key;
}

function countPhrase(
  count: number,
  one: string,
  many: string,
  words: Record<string, string>,
): string {
  if (count === 1) return one;
  return many.replace("{word}", countWord(count, words));
}

export function TemplateCustomizeDialog({
  isOpen,
  templateTitle,
  valuesCount,
  cardsCount,
  initialTitle,
  initialDescription,
  initialLocation,
  hideName = false,
  hideLogo = false,
  hideDescription = false,
  hideLocation = false,
  onClose,
  onContinue,
}: {
  isOpen: boolean;
  templateTitle: string;
  valuesCount: number;
  cardsCount: number;
  initialTitle: string;
  initialDescription: string;
  initialLocation: string;
  hideName?: boolean;
  hideLogo?: boolean;
  hideDescription?: boolean;
  hideLocation?: boolean;
  onClose: () => void;
  onContinue: (_fields: TemplateCustomizeFields) => void;
}) {
  const copy = useMessages().create.templateCustomize;
  const tName = useTranslation("create.community.communityName");
  const tDialogs = useTranslation("common.dialogs");
  const tContext = useTranslation("create.community.communityContext");
  const { fileInputRef, ...avatar } = useCommunityAvatarUpload();

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [location, setLocation] = useState(initialLocation);
  const [attempted, setAttempted] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setAttempted(false);
      return;
    }
    setTitle(initialTitle);
    setDescription(initialDescription);
    setLocation(initialLocation);
  }, [isOpen, initialTitle, initialDescription, initialLocation]);

  const words = copy.countWords;
  const valuesPhrase = countPhrase(
    valuesCount,
    copy.valuesOne,
    copy.valuesMany,
    words,
  );
  const cardsPhrase = countPhrase(
    cardsCount,
    copy.cardsOne,
    copy.cardsMany,
    words,
  );
  const heading = copy.title.replace("{template}", templateTitle);
  const lockupDescription = copy.description
    .replaceAll("{template}", templateTitle)
    .replace("{valuesPhrase}", valuesPhrase)
    .replace("{cardsPhrase}", cardsPhrase);

  const trimmedTitle = title.trim();
  const nameError = !hideName && attempted && trimmedTitle.length === 0;
  const canContinue =
    (hideName ? initialTitle.trim().length > 0 : trimmedTitle.length > 0) &&
    !avatar.busy;

  const nameCount = tName("characterCountTemplate")
    .replace("{current}", String(title.length))
    .replace("{max}", String(COMMUNITY_TITLE_FIELD_MAX_LENGTH));
  const nameHint = nameError
    ? copy.nameRequired
    : `${copy.nameHint} ${nameCount}`;

  const handleContinue = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!canContinue) {
      if (trimmedTitle.length === 0) nameRef.current?.focus();
      return;
    }
    onContinue({
      title: hideName ? initialTitle.trim() : trimmedTitle,
      communityContext: hideDescription
        ? initialDescription.trim()
        : description.trim(),
      communityLocation: hideLocation
        ? initialLocation.trim()
        : location.trim(),
    });
  };

  const isDirty =
    title !== initialTitle ||
    description !== initialDescription ||
    location !== initialLocation;
  // A name already given is enough to continue without typing anything.
  const readyToContinue = isDirty || initialTitle.trim().length > 0;
  const requestClose = () => {
    if (isDirty) setIsAsking(true);
    else onClose();
  };
  useBeforeUnloadGuard(isOpen && isDirty);

  return (
    <>
    <Create
      isOpen={isOpen}
      onClose={requestClose}
      ariaLabel={heading}
      title={heading}
      description={lockupDescription}
      showBackButton={false}
      changed={readyToContinue}
      changedMessage={tDialogs("canContinue")}
      cancelButtonText={copy.cancel}
      nextButtonText={copy.continue}
      nextButtonDisabled={avatar.busy}
      onCancel={requestClose}
      nextButtonForm={formId}
    >
      <form
        id={formId}
        onSubmit={handleContinue}
        noValidate
        className="flex flex-col gap-6"
      >
        {hideName ? null : (
        <TextInput
          ref={nameRef}
          type="text"
          label={tName("title")}
          placeholder={tName("placeholder")}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          inputSize="medium"
          hasHelpIcon={false}
          textHint={nameHint}
          error={nameError}
          maxLength={COMMUNITY_TITLE_FIELD_MAX_LENGTH}
          required
          autoFocus
        />
        )}
        {hideLogo ? null : (
        <div className="flex flex-col gap-[8px]">
          <InputLabel
            label={copy.logoLabel}
            size="s"
            palette="default"
          />
          <div className="flex items-center gap-[12px]">
            <input
              ref={fileInputRef}
              type="file"
              className="sr-only"
              tabIndex={-1}
              accept={avatar.accept}
              aria-label={copy.upload}
              onChange={(event) => void avatar.handleFileChange(event)}
            />
            <Button
              type="button"
              buttonType="outline"
              palette="default"
              size="small"
              leadingIcon={<Icon name="image" size={12} />}
              disabled={avatar.busy}
              onClick={avatar.handlePickFile}
            >
              {copy.upload}
            </Button>
            <p className="min-w-0 flex-1 text-x-small-label text-[color:var(--color-content-default-secondary)]">
              {avatar.errorMessage ??
                (avatar.fileName && avatar.displaySrc
                  ? avatar.fileName
                  : copy.logoHint)}
            </p>
          </div>
        </div>
        )}
        {hideDescription ? null : (
        <TextArea
          label={tContext("title")}
          placeholder={copy.descriptionPlaceholder}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          hasHelpIcon={false}
          textHint={
            description.length > 0 &&
            tContext("characterCountTemplate")
              .replace("{current}", String(description.length))
              .replace("{max}", String(COMMUNITY_CONTEXT_FIELD_MAX_LENGTH))
          }
          maxLength={COMMUNITY_CONTEXT_FIELD_MAX_LENGTH}
        />
        )}
        {hideLocation ? null : (
        <TextInput
          type="text"
          label={tContext("locationLabel")}
          placeholder={tContext("locationPlaceholder")}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          inputSize="medium"
          hasHelpIcon={false}
          textHint={tContext("locationHint")}
          maxLength={COMMUNITY_LOCATION_MAX_LENGTH}
        />
        )}
        <p className="text-medium-paragraph text-[color:var(--color-content-default-tertiary)]">
          {copy.privacyNote}
        </p>
      </form>
    </Create>
    <Create
      isOpen={isOpen && isAsking}
      onClose={() => setIsAsking(false)}
      title={copy.leave.title}
      description={copy.leave.description}
      presentation="bottomSheet"
      showBackButton={false}
      showCancelButton
      cancelButtonText={copy.leave.leave}
      onCancel={() => {
        setIsAsking(false);
        onClose();
      }}
      nextButtonText={copy.leave.keep}
      onNext={() => setIsAsking(false)}
      ariaLabel={copy.leave.title}
    />
    </>
  );
}
