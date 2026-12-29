"use client";

import { memo } from "react";
import AddCustomField from "../../../../components/controls/AddCustomField";
import InputWithCounter from "../../../../components/controls/InputWithCounter";
import TextArea from "../../../../components/controls/TextArea";
import Create from "../../../../components/modals/Create";
import type { CreateProps } from "../../../../components/modals/Create/Create.types";
import {
  CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS,
  CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS,
} from "../../../../../lib/create/customMethodCardWizardConstants";
import {
  addedPartTitle,
  openPartTitle,
} from "../../../../../lib/create/methodCardPartRows";
import { CardPartRow } from "../CardPartRow";
import { MethodCardAddedPart } from "../MethodCardEditor/MethodCardAddedPart";
import {
  ADD_PART_ROW_ID,
  partRowId,
} from "../MethodCardEditor/methodCardEditorIds";
import type { CustomMethodCardWizardViewProps } from "./CustomMethodCardWizard.types";

function StepFields({
  copy,
  words,
  wizardStep,
  title,
  description,
  rows,
  canAddPart,
  stepTitle,
  onTitleChange,
  onDescriptionChange,
  onOpenPart,
  onOpenPickKind,
  onNext,
  nextDisabled,
}: Omit<CustomMethodCardWizardViewProps, "bodyRef"> & {
  stepTitle: string;
}) {
  switch (wizardStep) {
    case 1:
      return (
        <InputWithCounter
          label={stepTitle}
          hasFormHeader={false}
          value={title}
          onChange={onTitleChange}
          maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS}
          onEnter={nextDisabled ? undefined : onNext}
        />
      );
    case 2:
      return (
        <TextArea
          hasFormHeader={false}
          hasHelpIcon={false}
          label={stepTitle}
          placeholder={copy.steps[2].placeholder}
          value={description}
          maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS}
          onChange={(event) => onDescriptionChange(event.target.value)}
          textHint={`${description.length}/${CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS}`}
          className="w-full"
        />
      );
    case 3:
      return (
        <div className="flex w-full shrink-0 flex-col gap-[var(--space-200)]">
          {rows.map(({ partId, ...row }) => (
            <CardPartRow
              key={partId}
              id={partRowId(partId)}
              {...row}
              onClick={() => onOpenPart(partId)}
            />
          ))}
          {canAddPart ? (
            <CardPartRow
              kind="add"
              id={ADD_PART_ROW_ID}
              title={words.addSection.title}
              line={words.addSection.hint}
              onClick={onOpenPickKind}
            />
          ) : null}
        </div>
      );
  }
}

function CustomMethodCardWizardViewComponent({
  bodyRef,
  ...props
}: CustomMethodCardWizardViewProps) {
  const { copy, words, place, wizardStep, part } = props;
  const step = copy.steps[wizardStep];
  const stepTitle =
    props.isExisting && "existingTitle" in step
      ? step.existingTitle
      : step.title;
  const valueName = props.title.trim();

  const dialog: Partial<CreateProps> =
    place.view === "steps"
      ? {
          title: stepTitle,
          description: step.description,
          showBackButton: wizardStep > 1,
          onBack: props.onStepBack,
          changed: props.canGoOn,
          changedMessage: props.canGoOnMessage,
          onCancel: props.onDismiss,
          onNext: props.onNext,
          nextButtonText: props.nextLabel,
          nextButtonDisabled: props.nextDisabled,
          currentStep: wizardStep,
          totalSteps: 3,
          stepper: true,
        }
      : {
          title: part
            ? openPartTitle(part, words.addSection)
            : words.addSection.pickTitle,
          description: valueName,
          onHeaderBack: props.onHeaderBack,
          backAriaLabel: words.backTo.replace("{card}", valueName),
          showBackButton: false,
          showNextButton: part !== null,
          nextButtonText: words.done,
          onNext: props.onHeaderBack,
          showCancelButton: false,
          showRemoveButton: Boolean(props.onRemovePart),
          removeButtonText: words.addSection.remove,
          onRemove: props.onRemovePart,
        };

  return (
    <Create isOpen onClose={props.onDismiss} {...dialog}>
      <div ref={bodyRef} className="contents">
        <span role="status" className="sr-only">
          {props.spoken}
        </span>
        {place.view === "steps" ? (
          <StepFields {...props} stepTitle={stepTitle} />
        ) : part ? (
          <MethodCardAddedPart
            key={part.id}
            part={part}
            title={addedPartTitle(part, words.addSection)}
            canMove={props.canMove}
            isUploading={props.isUploading}
            uploadFile={props.onUploadFile}
            textLabel={copy.fieldModals.text.contentLabel}
            fileHint={copy.fieldModals.upload.uploadHint}
            onPart={props.onPartChange}
            onMove={props.onMovePart}
          />
        ) : (
          <AddCustomField onSelectFieldType={props.onPickKind} />
        )}
      </div>
    </Create>
  );
}

export const CustomMethodCardWizardView = memo(
  CustomMethodCardWizardViewComponent,
);
CustomMethodCardWizardView.displayName = "CustomMethodCardWizardView";
