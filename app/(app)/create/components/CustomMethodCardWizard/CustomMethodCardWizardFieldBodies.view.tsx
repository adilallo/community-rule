"use client";

import { memo, useId } from "react";
import { ASSETS, getAssetPath } from "../../../../../lib/assetUtils";
import InputWithCounter from "../../../../components/controls/InputWithCounter";
import TextArea from "../../../../components/controls/TextArea";
import TextInput from "../../../../components/controls/TextInput";
import Upload from "../../../../components/controls/Upload";
import IncrementerBlock from "../../../../components/controls/IncrementerBlock";
import InputLabel from "../../../../components/type/InputLabel";
import ApplicableScopeField from "../ApplicableScopeField";
import { CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS } from "../../../../../lib/create/customMethodCardWizardConstants";
import { CUSTOM_ATTACHMENT_ACCEPT } from "../../../../../lib/create/createFlowUploadValidation";
import type { CustomMethodCardWizardFieldBodiesViewProps } from "./CustomMethodCardWizard.types";

const TEXT_PLACEHOLDER_MAX = 8000;

function CustomMethodCardWizardFieldBodiesViewComponent({
  fieldType,
  copy,
  textBlockTitle,
  textPlaceholderBody,
  onTextBlockTitleChange,
  onTextPlaceholderBodyChange,
  badgeBlockTitle,
  badgeOptions,
  onBadgeBlockTitleChange,
  onBadgeAddOption,
  uploadBlockTitle,
  onUploadBlockTitleChange,
  fileInputRef,
  onFileChosen,
  onFilesDropped,
  onClearPendingUpload,
  uploadAssetPreviewUrl = null,
  uploadPersisting = false,
  uploadBusyHint,
  uploadErrorMessage = null,
  proportionBlockTitle,
  proportionDefault,
  onProportionBlockTitleChange,
  onProportionDefaultChange,
}: CustomMethodCardWizardFieldBodiesViewProps) {
  const placeholderFieldId = useId();
  const uploadPreviewTrimmed = uploadAssetPreviewUrl?.trim() ?? "";
  const hasUploadPreview = uploadPreviewTrimmed.length > 0;

  if (fieldType === "text") {
    return (
      <div className="flex flex-col gap-[var(--space-600)]">
        <InputWithCounter
          label={copy.text.blockTitleLabel}
          placeholder={copy.text.blockTitlePlaceholder}
          value={textBlockTitle}
          onChange={onTextBlockTitleChange}
          maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS}
        />
        <div className="flex flex-col gap-2">
          <label
            htmlFor={placeholderFieldId}
            className="text-[14px] leading-[20px] font-medium text-[var(--color-content-default-primary)]"
          >
            {copy.text.placeholderLabel}
          </label>
          <TextArea
            id={placeholderFieldId}
            hasFormHeader={false}
            appearance="embedded"
            value={textPlaceholderBody}
            onChange={(e) => onTextPlaceholderBodyChange(e.target.value)}
            maxLength={TEXT_PLACEHOLDER_MAX}
            placeholder={copy.text.placeholderFieldPlaceholder}
            textHint={`${textPlaceholderBody.length}/${TEXT_PLACEHOLDER_MAX}`}
            className="w-full"
            rows={3}
          />
        </div>
      </div>
    );
  }

  if (fieldType === "badges") {
    return (
      <div className="flex flex-col gap-[var(--space-600)]">
        <div className="flex flex-col gap-2">
          <InputLabel
            label={copy.badges.blockTitleLabel}
            helperText={copy.requiredHint}
            size="s"
            palette="default"
          />
          <TextInput
            hasFormHeader={false}
            label={copy.badges.blockTitleLabel}
            placeholder={copy.badges.blockTitlePlaceholder}
            value={badgeBlockTitle}
            onChange={(e) => onBadgeBlockTitleChange(e.target.value)}
            maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS}
            showHelpIcon={false}
          />
        </div>
        <ApplicableScopeField
          label={copy.badges.optionsLabel}
          addLabel={copy.badges.addOptionLabel}
          scopes={badgeOptions}
          selectedScopes={badgeOptions}
          onToggleScope={() => {
            /* product: all badge options stay selected */
          }}
          onAddScope={onBadgeAddOption}
        />
      </div>
    );
  }

  if (fieldType === "upload") {
    return (
      <div className="flex flex-col gap-[var(--space-600)]">
        <input
          ref={fileInputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          accept={CUSTOM_ATTACHMENT_ACCEPT}
          aria-label={copy.upload.uploadFileInputAriaLabel}
          onChange={onFileChosen}
        />
        <InputWithCounter
          label={copy.upload.blockTitleLabel}
          placeholder={copy.upload.blockTitlePlaceholder}
          value={uploadBlockTitle}
          onChange={onUploadBlockTitleChange}
          maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS}
        />
        {hasUploadPreview ? (
          <div className="relative inline-block max-w-full">
            <button
              type="button"
              onClick={onClearPendingUpload}
              className="absolute right-[8px] top-[8px] z-[1] flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-full bg-[var(--color-surface-default-secondary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-border-invert-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-surface-default-primary)]"
              aria-label={copy.upload.clearPendingUploadAriaLabel}
              title={copy.upload.clearPendingUploadTooltip}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- matches ModalHeader close control */}
              <img
                src={getAssetPath(ASSETS.ICON_CLOSE)}
                alt=""
                className="h-[16px] w-[16px]"
                style={{
                  filter: "brightness(0) invert(1)",
                }}
              />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element -- blob or same-origin upload URL */}
            <img
              src={uploadPreviewTrimmed}
              alt={copy.upload.uploadPreviewImageAlt}
              className="max-h-[160px] max-w-full rounded-[var(--radius-200)] object-contain"
            />
          </div>
        ) : (
          <Upload
            active={!uploadPersisting}
            showHelpIcon={false}
            state={
              uploadErrorMessage
                ? "error"
                : uploadPersisting
                  ? "uploading"
                  : "default"
            }
            hintText={
              uploadErrorMessage
                ? uploadErrorMessage
                : uploadPersisting && uploadBusyHint
                  ? uploadBusyHint
                  : copy.upload.uploadHint
            }
            statusMessage={
              uploadErrorMessage
                ? uploadErrorMessage
                : uploadPersisting
                  ? uploadBusyHint
                  : undefined
            }
            onClick={() => {
              if (!uploadPersisting) fileInputRef.current?.click();
            }}
            onFiles={onFilesDropped}
          />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[var(--space-600)]">
      <InputWithCounter
        label={copy.proportion.blockTitleLabel}
        placeholder={copy.proportion.blockTitlePlaceholder}
        value={proportionBlockTitle}
        onChange={onProportionBlockTitleChange}
        maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS}
      />
      <IncrementerBlock
        label={copy.proportion.defaultLabel}
        helpIcon={false}
        value={proportionDefault}
        min={1}
        max={100}
        step={1}
        onChange={onProportionDefaultChange}
        formatValue={(v) => `${v}%`}
        decrementAriaLabel={copy.proportion.decrementAriaLabel}
        incrementAriaLabel={copy.proportion.incrementAriaLabel}
        blockClassName="w-full"
      />
    </div>
  );
}

export const CustomMethodCardWizardFieldBodiesView = memo(
  CustomMethodCardWizardFieldBodiesViewComponent,
);
CustomMethodCardWizardFieldBodiesView.displayName =
  "CustomMethodCardWizardFieldBodiesView";
