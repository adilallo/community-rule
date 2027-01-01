"use client";

/**
 * Figma: "Modal / Customize (template)" (24991:40503).
 * Name, optional logo, description, and optional place before the
 * template decks. The question before typed answers go is
 * "Leave Customize" (26166:425962; phone 26166:426026).
 * Phone: 24991:45702.
 */

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import LogoUpload from "../../../components/controls/LogoUpload";
import TextInput from "../../../components/controls/TextInput";
import TextArea from "../../../components/controls/TextArea";
import Create from "../../../components/modals/Create";
import InputLabel from "../../../components/type/InputLabel";
import { useMessages, useTranslation } from "../../../contexts/MessagesContext";
import { COMMUNITY_TITLE_FIELD_MAX_LENGTH } from "./FinalReviewTitleEditModal";
import { COMMUNITY_CONTEXT_FIELD_MAX_LENGTH } from "./FinalReviewCommunityContextEditModal";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
import { useCommunityLogoUpload } from "../context/CommunityLogoUploadContext";
import { useCreateFlow } from "../context/CreateFlowContext";
import { usePlaceField } from "../hooks/usePlaceField";
import {
  placeAnswerFrom,
  savedPlaceAfter,
  type SavedPlace,
} from "../utils/placeAnswer";
import { PlaceChoices } from "./PlaceChoices";
import { searchPlaces } from "../../../../lib/create/searchPlaces";
import type { TemplateCustomizeFields } from "../hooks/useTemplateReviewActions";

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
  initialPlace,
  hideName = false,
  hideLogo = false,
  hideDescription = false,
  hidePlace = false,
  onClose,
  onContinue,
}: {
  isOpen: boolean;
  templateTitle: string;
  valuesCount: number;
  cardsCount: number;
  initialTitle: string;
  initialDescription: string;
  /** Must stay the same object while the dialog is open. */
  initialPlace: SavedPlace;
  hideName?: boolean;
  hideLogo?: boolean;
  hideDescription?: boolean;
  hidePlace?: boolean;
  onClose: () => void;
  onContinue: (_fields: TemplateCustomizeFields) => void;
}) {
  const { create, logoUpload: logoWords } = useMessages();
  const { templateCustomize: copy, community } = create;
  const placeCopy = community.communityPlace;
  const tName = useTranslation("create.community.communityName");
  const tDialogs = useTranslation("common.dialogs");
  const tContext = useTranslation("create.community.communityContext");
  const { state } = useCreateFlow();
  const logo = useCommunityLogoUpload();
  const hasStartedLogoRef = useRef(false);

  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [place, setPlace] = useState(() => placeAnswerFrom(initialPlace));
  const [attempted, setAttempted] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setAttempted(false);
      hasStartedLogoRef.current = false;
      return;
    }
    setTitle(initialTitle);
    setDescription(initialDescription);
    setPlace(placeAnswerFrom(initialPlace));
  }, [isOpen, initialTitle, initialDescription, initialPlace]);

  const { input: placeInput, choices: placeChoices } = usePlaceField({
    answer: place,
    onChange: setPlace,
    searchPlaces,
    words: { notPicked: copy.placeNotPicked, tooShort: copy.placeTooShort },
    onEnter: (field) => field.form?.requestSubmit(),
  });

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
  const canContinue = hideName
    ? initialTitle.trim().length > 0
    : trimmedTitle.length > 0;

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
    if (!hideLogo) logo.forgetFailure();
    onContinue({
      title: hideName ? initialTitle.trim() : trimmedTitle,
      communityContext: hideDescription
        ? initialDescription.trim()
        : description.trim(),
      ...(hidePlace
        ? initialPlace
        : savedPlaceAfter(place, initialPlace, true)),
    });
  };

  const isDirty =
    title !== initialTitle ||
    description !== initialDescription ||
    place.words !== (initialPlace.communityLocation ?? "");
  // A name already given is enough to continue without typing anything.
  const readyToContinue = isDirty || initialTitle.trim().length > 0;
  const leave = () => {
    if (hasStartedLogoRef.current) logo.cancel();
    onClose();
  };
  const requestClose = () => {
    if (isDirty) setIsAsking(true);
    else leave();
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
      onCancel={requestClose}
      nextButtonForm={formId}
    >
      <form
        id={formId}
        onSubmit={handleContinue}
        noValidate
        className="flex flex-col gap-5 md:gap-6"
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
            label={logoWords.fieldLabel}
            size="s"
            tone="primary"
          />
          <LogoUpload
            layout="field"
            label={logoWords.fieldLabel}
            communityName={title}
            logoUrl={state.communityAvatarUrl}
            status={logo.status}
            hint={logoWords.fieldHint}
            onFile={(file) => {
              hasStartedLogoRef.current = true;
              logo.start(file);
            }}
            onCancel={logo.cancel}
            onRetry={logo.retry}
            onRemove={logo.remove}
          />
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
        {hidePlace ? null : (
        // With no place to show, PlaceChoices holds only its line for screen
        // readers, and the gap above it would push the last line down.
        <div className="flex flex-col gap-[var(--space-300)] has-[>:last-child>:only-child]:gap-0">
          <TextInput
            {...placeInput}
            type="text"
            label={placeCopy.title}
            placeholder={placeCopy.placeholder}
            inputSize="medium"
            hasHelpIcon={false}
            textHint={copy.placeHint}
          />
          <PlaceChoices
            {...placeChoices}
            failedMessage={placeCopy.searchFailedFromCard}
          />
        </div>
        )}
        <p className="text-small-paragraph text-[color:var(--color-content-default-tertiary)]">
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
        leave();
      }}
      nextButtonText={copy.leave.keep}
      onNext={() => setIsAsking(false)}
      ariaLabel={copy.leave.title}
    />
    </>
  );
}
