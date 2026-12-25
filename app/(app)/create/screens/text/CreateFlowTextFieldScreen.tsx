"use client";

import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  type HTMLInputTypeAttribute,
  type KeyboardEvent,
} from "react";
import TextInput from "../../../../components/controls/TextInput";
import TextArea from "../../../../components/controls/TextArea";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowContinueAttempt } from "../../context/CreateFlowContinueAttemptContext";
import { useCommunitySaveError } from "../../context/CommunitySaveErrorContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import {
  CREATE_FLOW_COMMUNITY_SAVE_FORM_ID,
  CREATE_FLOW_TEXT_STEP_FORM_ID,
} from "../../utils/createFlowPaths";
import { isValidCreateFlowSaveEmail } from "../../../../../lib/create/isValidCreateFlowSaveEmail";
import { readAnonymousCreateFlowStateUntracked } from "../../utils/anonymousDraftStorage";
import type { CreateFlowTextStateField } from "../../types";
import {
  CREATE_FLOW_CITY_MAX_CHARS,
  clampCreateFlowField,
} from "../../../../../lib/create/createFlowFieldLimits";

type Props = {
  messageNamespace: string;
  stateField: CreateFlowTextStateField;
  maxLength: number;
  /** Figma Flow — Text (`20094:41243`): main column `items-center` + horizontal padding token. */
  mainAlign?: "start" | "center";
  inputType?: HTMLInputTypeAttribute;
  /** Multi-line control (community description). */
  multiline?: boolean;
  /** Native `required` (community name and save-progress email). */
  required?: boolean;
  showCharacterCount?: boolean;
  autoFocus?: boolean;
  /** Optional city/region field under the description. */
  locationField?: boolean;
};

function submitOnEnter(e: KeyboardEvent<HTMLInputElement>) {
  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
  e.preventDefault();
  e.currentTarget.form?.requestSubmit();
}

/**
 * Shared narrow-column + labelled field pattern for Create Community text frames.
 */
export function CreateFlowTextFieldScreen({
  messageNamespace,
  stateField,
  maxLength,
  mainAlign = "start",
  inputType = "text",
  multiline = false,
  required = false,
  showCharacterCount = true,
  autoFocus = false,
  locationField = false,
}: Props) {
  const { markCreateFlowInteraction, updateState, state } = useCreateFlow();
  const { attempted } = useCreateFlowContinueAttempt();
  const { error: saveError, sending: saveSending } = useCommunitySaveError();
  const t = useTranslation(messageNamespace);

  const persistedValue =
    typeof state[stateField] === "string" ? state[stateField] : "";
  const persistedLocation =
    typeof state.communityLocation === "string" ? state.communityLocation : "";

  const [value, setValue] = useState(persistedValue);
  const [locationValue, setLocationValue] = useState(persistedLocation);
  /**
   * True from the first keystroke until blur. Focus alone must not count:
   * `autoFocus` lands before the stored draft is read, and the field would stay
   * empty. While typing, a value coming back would move the cursor.
   */
  const fieldTypingRef = useRef(false);
  const locationTypingRef = useRef(false);
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);
  /** The box held text before the page was ready. Later edits of it count too. */
  const fieldEarlyRef = useRef(false);
  const locationEarlyRef = useRef(false);

  useEffect(() => {
    if (fieldTypingRef.current) return;
    setValue(persistedValue);
  }, [persistedValue]);

  useEffect(() => {
    if (!locationField || locationTypingRef.current) return;
    setLocationValue(persistedLocation);
  }, [locationField, persistedLocation]);

  const isEmail = inputType === "email";
  const persistValue = (next: string) => {
    const clamped = clampCreateFlowField(next, maxLength);
    setValue(clamped);
    if (!fieldEarlyRef.current) markCreateFlowInteraction();
    updateState({ [stateField]: clamped } as Record<string, string>, {
      typed: true,
      early: fieldEarlyRef.current,
    });
  };
  const persistLocation = (next: string) => {
    const clamped = clampCreateFlowField(next, CREATE_FLOW_CITY_MAX_CHARS);
    setLocationValue(clamped);
    if (!locationEarlyRef.current) markCreateFlowInteraction();
    updateState(
      { communityLocation: clamped },
      { typed: true, early: locationEarlyRef.current },
    );
  };
  const tidyValue = (text: string) =>
    isEmail ? text.trim().toLowerCase() : text.trim();

  // Text typed before the page's scripts arrive fires no `onChange`, and the
  // next render empties the box. A plain effect can run after that render.
  useLayoutEffect(() => {
    const field = fieldRef.current;
    const location = locationRef.current;
    if (!field?.value && !location?.value) return;
    // A browser may put the text back itself on a reload. That is no edit.
    const stored = readAnonymousCreateFlowStateUntracked();
    if (
      field?.value &&
      field.value !== value &&
      field.value !== stored[stateField]
    ) {
      const typing = document.activeElement === field;
      fieldTypingRef.current = typing;
      fieldEarlyRef.current = true;
      persistValue(typing ? field.value : tidyValue(field.value));
    }
    if (
      location?.value &&
      location.value !== locationValue &&
      location.value !== stored.communityLocation
    ) {
      const typing = document.activeElement === location;
      locationTypingRef.current = typing;
      locationEarlyRef.current = true;
      persistLocation(typing ? location.value : location.value.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as the step becomes ready
  }, []);

  const nameError =
    required &&
    !isEmail &&
    !multiline &&
    attempted &&
    value.trim().length === 0;
  const emailError =
    isEmail &&
    attempted &&
    !isValidCreateFlowSaveEmail(value);
  const sendError = isEmail ? saveError : null;
  const showFieldError = nameError || emailError || sendError !== null;
  const errorCopy = nameError
    ? t("errorMessage")
    : emailError
      ? value.trim().length === 0
        ? t("emptyErrorMessage")
        : t("errorMessage")
      : (sendError ?? "");

  const characterCount = value.length;
  const hint = showFieldError
    ? errorCopy
    : isEmail
      ? t("skipHint")
      : showCharacterCount === false
        ? false
        : t("characterCountTemplate")
            .replace("{current}", String(characterCount))
            .replace("{max}", String(maxLength));

  const mainItems =
    mainAlign === "center" ? "items-center" : "items-start";

  const fieldLabel = t("inputLabel");

  return (
    <CreateFlowStepShell className="my-auto py-[var(--space-600)]">
      <div
        className={`page-measure flex flex-col ${
          isEmail ? "gap-[var(--space-600)]" : "gap-[var(--space-200)]"
        } md:gap-[18px] ${mainItems}`}
      >
        <div className="w-full">
          <CreateFlowHeaderLockup
            title={t("title")}
            description={t("description")}
            justification="left"
            className="!py-0"
          />
        </div>
        {/* Live only around a send: always live, it reads the long hint while someone types. */}
        <div
          aria-live={
            isEmail && (saveSending || saveError) ? "polite" : undefined
          }
          className="flex w-full flex-col gap-[var(--space-600)]"
        >
          {multiline ? (
            <TextArea
              ref={fieldRef}
              label={fieldLabel}
              placeholder={t("placeholder")}
              value={value}
              onChange={(e) => {
                fieldTypingRef.current = true;
                persistValue(e.target.value);
              }}
              onBlur={() => {
                fieldTypingRef.current = false;
                const trimmed = tidyValue(value);
                if (trimmed !== value) persistValue(trimmed);
              }}
              hasFormHeader={false}
              hasHelpIcon={false}
              textHint={hint}
              maxLength={maxLength}
              required={required}
              autoFocus={autoFocus}
            />
          ) : (
            <TextInput
              ref={fieldRef}
              type={inputType}
              name={isEmail ? "email" : undefined}
              label={fieldLabel}
              placeholder={t("placeholder")}
              value={value}
              onChange={(e) => {
                fieldTypingRef.current = true;
                persistValue(e.target.value);
              }}
              onBlur={() => {
                fieldTypingRef.current = false;
                const trimmed = tidyValue(value);
                if (trimmed !== value) persistValue(trimmed);
              }}
              onKeyDown={submitOnEnter}
              hasFormHeader={false}
              hasHelpIcon={false}
              textHint={hint}
              error={showFieldError}
              maxLength={maxLength}
              required={required || isEmail}
              autoComplete={isEmail ? "email" : undefined}
              inputMode={isEmail ? "email" : undefined}
              form={
                isEmail
                  ? CREATE_FLOW_COMMUNITY_SAVE_FORM_ID
                  : CREATE_FLOW_TEXT_STEP_FORM_ID
              }
              autoFocus={autoFocus}
            />
          )}
          {locationField ? (
            <TextInput
              ref={locationRef}
              type="text"
              label={t("locationLabel")}
              placeholder={t("locationPlaceholder")}
              value={locationValue}
              onChange={(e) => {
                locationTypingRef.current = true;
                persistLocation(e.target.value);
              }}
              onBlur={() => {
                locationTypingRef.current = false;
                const trimmed = locationValue.trim();
                if (trimmed !== locationValue) persistLocation(trimmed);
              }}
              onKeyDown={submitOnEnter}
              form={CREATE_FLOW_TEXT_STEP_FORM_ID}
              hasHelpIcon={false}
              textHint={t("locationHint")}
              maxLength={CREATE_FLOW_CITY_MAX_CHARS}
            />
          ) : null}
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
