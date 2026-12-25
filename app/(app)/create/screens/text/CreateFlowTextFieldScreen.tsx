"use client";

import { useState, useEffect, useRef, type HTMLInputTypeAttribute } from "react";
import TextInput from "../../../../components/controls/TextInput";
import TextArea from "../../../../components/controls/TextArea";
import type { HeaderLockupJustificationValue } from "../../../../../lib/propNormalization";
import { useTranslation } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowContinueAttempt } from "../../context/CreateFlowContinueAttemptContext";
import { useCommunitySaveError } from "../../context/CommunitySaveErrorContext";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { CREATE_FLOW_COMMUNITY_SAVE_FORM_ID } from "../../utils/createFlowPaths";
import { isValidCreateFlowSaveEmail } from "../../../../../lib/create/isValidCreateFlowSaveEmail";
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
  headerJustification?: HeaderLockupJustificationValue;
  autoFocus?: boolean;
  /** Optional city/region field under the description. */
  locationField?: boolean;
};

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
  headerJustification = "left",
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
  const fieldFocusedRef = useRef(false);
  const locationFocusedRef = useRef(false);

  useEffect(() => {
    if (fieldFocusedRef.current) return;
    setValue(persistedValue);
  }, [persistedValue]);

  useEffect(() => {
    if (!locationField || locationFocusedRef.current) return;
    setLocationValue(persistedLocation);
  }, [locationField, persistedLocation]);

  const isEmail = inputType === "email";
  const persistValue = (next: string) => {
    const clamped = clampCreateFlowField(next, maxLength);
    setValue(clamped);
    markCreateFlowInteraction();
    updateState({ [stateField]: clamped } as Record<string, string>);
  };
  const persistLocation = (next: string) => {
    const clamped = clampCreateFlowField(next, CREATE_FLOW_CITY_MAX_CHARS);
    setLocationValue(clamped);
    markCreateFlowInteraction();
    updateState({ communityLocation: clamped });
  };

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
        className={`page-measure flex flex-col gap-[var(--space-200)] md:gap-[18px] ${mainItems}`}
      >
        <div className="w-full">
          <CreateFlowHeaderLockup
            title={t("title")}
            description={t("description")}
            justification={headerJustification}
          />
        </div>
        {/* Live only around a send: always live, it reads the long hint while someone types. */}
        <div
          aria-live={
            isEmail && (saveSending || saveError) ? "polite" : undefined
          }
          className="flex w-full flex-col gap-[var(--space-800)]"
        >
          {multiline ? (
            <TextArea
              label={fieldLabel}
              placeholder={t("placeholder")}
              value={value}
              onChange={(e) => persistValue(e.target.value)}
              onFocus={() => {
                fieldFocusedRef.current = true;
              }}
              onBlur={() => {
                fieldFocusedRef.current = false;
                const trimmed = value.trim();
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
              type={inputType}
              name={isEmail ? "email" : undefined}
              label={fieldLabel}
              placeholder={t("placeholder")}
              value={value}
              onChange={(e) => persistValue(e.target.value)}
              onFocus={() => {
                fieldFocusedRef.current = true;
              }}
              onBlur={() => {
                fieldFocusedRef.current = false;
                const trimmed = isEmail
                  ? value.trim().toLowerCase()
                  : value.trim();
                if (trimmed !== value) persistValue(trimmed);
              }}
              onKeyDown={
                isEmail
                  ? (e) => {
                      if (e.key !== "Enter") return;
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  : undefined
              }
              hasFormHeader={false}
              hasHelpIcon={false}
              textHint={hint}
              error={showFieldError}
              maxLength={maxLength}
              required={required || isEmail}
              autoComplete={isEmail ? "email" : undefined}
              inputMode={isEmail ? "email" : undefined}
              form={isEmail ? CREATE_FLOW_COMMUNITY_SAVE_FORM_ID : undefined}
              autoFocus={autoFocus}
            />
          )}
          {locationField ? (
            <TextInput
              type="text"
              label={t("locationLabel")}
              placeholder={t("locationPlaceholder")}
              value={locationValue}
              onChange={(e) => persistLocation(e.target.value)}
              onFocus={() => {
                locationFocusedRef.current = true;
              }}
              onBlur={() => {
                locationFocusedRef.current = false;
                const trimmed = locationValue.trim();
                if (trimmed !== locationValue) persistLocation(trimmed);
              }}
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
