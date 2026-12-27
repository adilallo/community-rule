"use client";

import { memo, useId } from "react";
import Button from "../../../../components/buttons/Button";
import InlineTextButton from "../../../../components/buttons/InlineTextButton";
import AddCustomField from "../../../../components/controls/AddCustomField";
import Create from "../../../../components/modals/Create";
import type { CreateProps } from "../../../../components/modals/Create/Create.types";
import { useMessages } from "../../../../contexts/MessagesContext";
import type { CustomMethodCardFieldBlock } from "../../../../../lib/create/customMethodCardFieldBlocks";
import { changeMethodCardPart } from "../../../../../lib/create/methodCardWorkingCopy";
import { methodCardPartTitle } from "../../../../../lib/create/methodCardPartRows";
import { CardPartRow } from "../CardPartRow";
import {
  CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS,
  CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS,
} from "../../../../../lib/create/customMethodCardWizardConstants";
import { MethodCardAddedPart } from "./MethodCardAddedPart";
import { MethodCardDraftRow } from "./MethodCardDraftRow";
import type { MethodCardEditorViewProps } from "./MethodCardEditor.types";
import { MethodCardLineField } from "./MethodCardLineField";
import { MethodCardOwnPart } from "./MethodCardOwnPart";
import { MethodCardTextField } from "./MethodCardTextField";
import {
  ADD_PART_ROW_ID,
  EDIT_NAME_BUTTON_ID,
  partRowId,
} from "./methodCardEditorIds";

const NOTE_CLASS =
  "text-small-paragraph text-[color:var(--color-content-default-tertiary)]";

function CardHeader({
  titleId,
  title,
  summary,
  editLabel,
  editText,
  onEdit,
}: {
  titleId: string;
  title: string;
  summary: string;
  editLabel: string;
  editText: string;
  onEdit: () => void;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-[var(--space-200)] text-left">
      <div className="flex items-baseline justify-between gap-[var(--space-200)]">
        <h1
          id={titleId}
          className="min-w-0 whitespace-pre-wrap font-bricolage-grotesque text-medium-heading text-balance text-[color:var(--color-content-default-primary)] [overflow-wrap:anywhere]"
        >
          {title}
        </h1>
        <Button
          id={EDIT_NAME_BUTTON_ID}
          buttonType="ghost"
          size="small"
          ariaLabel={editLabel}
          onClick={onEdit}
          className="relative -my-[7px] -mr-[var(--space-250)] shrink-0 after:absolute after:-inset-[7px] after:content-['']"
        >
          {editText}
        </Button>
      </div>
      {summary.trim() ? (
        <p className="min-w-0 whitespace-pre-wrap text-medium-paragraph text-[color:var(--color-content-default-tertiary)] [overflow-wrap:anywhere]">
          {summary}
        </p>
      ) : null}
    </div>
  );
}

function Rows({
  words,
  rows,
  canAddPart,
  onOpenPart,
  onOpenPickKind,
}: Pick<
  MethodCardEditorViewProps,
  "words" | "rows" | "canAddPart" | "onOpenPart" | "onOpenPickKind"
>) {
  return (
    <div className="flex shrink-0 flex-col gap-[var(--space-200)]">
      {rows.map(({ partId, title, line, finished, stateText }) => (
        <CardPartRow
          key={partId}
          id={partRowId(partId)}
          title={title}
          line={line}
          finished={finished}
          stateText={stateText}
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

function SummaryField({
  label,
  copy,
  onChange,
}: { label: string } & Pick<MethodCardEditorViewProps, "copy" | "onChange">) {
  const { partHelp } = useMessages().create.customRule;
  return (
    <MethodCardTextField
      area="s"
      label={label}
      tip={partHelp.card.summary}
      value={copy.summary}
      maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS}
      onChange={(summary) =>
        onChange((current) => ({
          ...current,
          // The Rule prints it as one line.
          summary: summary.replace(/\s*\n\s*/g, " "),
        }))
      }
    />
  );
}

type BodyProps = Omit<MethodCardEditorViewProps, "bodyRef">;

/** A card the community wrote itself: a name, one text and any sections after it. */
function OneTextForm(props: BodyProps) {
  const { words, copy, showsSummary, onChange, onAddSummary } = props;
  const { canSave, changed, inRule, onSave } = props;
  const { partHelp } = useMessages().create.customRule;
  const [text] = copy.addedParts;
  return (
    <div className="flex shrink-0 flex-col gap-[var(--space-500)] max-md:flex-1">
      <MethodCardLineField
        label={words.ownCard.name}
        tip={partHelp.card.name}
        value={copy.name}
        maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS}
        onChange={(name) => onChange((current) => ({ ...current, name }))}
        onEnter={canSave && (changed || !inRule) ? onSave : undefined}
      />
      {text?.kind === "text" ? (
        <MethodCardTextField
          area="m"
          label={words.ownCard.content}
          tip={partHelp.card.ownCard}
          value={text.placeholderText}
          placeholder={words.ownCard.contentPlaceholder}
          onChange={(placeholderText) =>
            onChange((current) =>
              changeMethodCardPart(current, text.id, (part) =>
                part.kind === "text" ? { ...part, placeholderText } : part,
              ),
            )
          }
        />
      ) : null}
      {showsSummary ? (
        <SummaryField
          copy={copy}
          onChange={onChange}
          label={words.ownCard.summary}
        />
      ) : (
        <Button
          buttonType="ghost"
          size="small"
          className="-ml-[var(--space-250)] self-start"
          onClick={onAddSummary}
        >
          {words.ownCard.addSummary}
        </Button>
      )}
      <Rows {...props} />
    </div>
  );
}

function CardList(props: BodyProps) {
  const { words, libraryNote, reason, alternative } = props;
  const draftHintId = useId();
  return (
    <>
      {props.offersDraft ? (
        <MethodCardDraftRow
          label={words.draftList}
          hint={words.draftListHint}
          hintId={draftHintId}
          onDraft={() => props.onDraft()}
        />
      ) : null}
      <Rows {...props} />
      {libraryNote ? (
        <p className={NOTE_CLASS}>
          {libraryNote === "changed"
            ? words.library.changed
            : words.library.restored}{" "}
          <InlineTextButton
            onClick={
              libraryNote === "changed"
                ? props.onGoBackToLibrary
                : props.onUndoLibrary
            }
          >
            {libraryNote === "changed"
              ? words.library.goBack
              : words.library.undo}
          </InlineTextButton>
        </p>
      ) : null}
      {reason || alternative ? (
        <div className={`flex flex-col gap-[var(--space-200)] ${NOTE_CLASS}`}>
          {reason ? <p>{reason}</p> : null}
          {alternative ? (
            <p>
              {alternative.label}{" "}
              <InlineTextButton onClick={alternative.onOpen}>
                {alternative.name}
              </InlineTextButton>
              {alternative.reason ? (
                <span className="block">{alternative.reason}</span>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function NameFields({ copy, words, onChange, onBack }: BodyProps) {
  const { partHelp } = useMessages().create.customRule;
  return (
    <div className="flex shrink-0 flex-col gap-[var(--space-500)]">
      <MethodCardLineField
        label={words.nameView.name}
        tip={partHelp.card.name}
        value={copy.name}
        maxLength={CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS}
        onChange={(name) => onChange((current) => ({ ...current, name }))}
        onEnter={onBack}
      />
      <SummaryField
        copy={copy}
        onChange={onChange}
        label={words.nameView.summary}
      />
    </div>
  );
}

function PartFields({ partId, ...props }: BodyProps & { partId: string }) {
  const { copy, words } = props;
  const added = copy.addedParts.find((part) => part.id === partId);
  return added ? (
    <MethodCardAddedPart
      key={partId}
      part={added}
      title={methodCardPartTitle(copy, partId, words)}
      canMove={props.canMove}
      isUploading={props.runningPartIds.includes(partId)}
      uploadFile={(file) => props.onUploadFile(partId, file)}
      onPart={(change) =>
        props.onChange((current) =>
          changeMethodCardPart(
            current,
            partId,
            (part) => ({ ...part, ...change }) as CustomMethodCardFieldBlock,
          ),
        )
      }
      onMove={props.onMovePart}
    />
  ) : (
    <MethodCardOwnPart
      key={partId}
      copy={copy}
      opened={props.opened}
      partId={partId}
      isDrafted={props.draftedPartIds.includes(partId)}
      onChange={props.onChange}
      onConsensusLevel={props.onConsensusLevel}
      onDraft={props.onDraft}
    />
  );
}

/** Figma: "Overlay / Card" (26511:551302) and its part views (25489:80567). */
function MethodCardEditorViewComponent({
  bodyRef,
  ...props
}: MethodCardEditorViewProps) {
  const { words, place, copy, opened, isOneText, inRule } = props;
  const titleId = useId();
  const inList = place.view === "list";
  const cardTitle = isOneText
    ? (inRule && opened.name) || words.ownCard.title
    : copy.name;

  const listDialog: Partial<CreateProps> = {
    ...(isOneText
      ? { title: cardTitle }
      : {
          ariaLabelledBy: titleId,
          headerContent: (
            <CardHeader
              titleId={titleId}
              title={cardTitle}
              summary={copy.summary}
              editLabel={words.editLabel}
              editText={words.edit}
              onEdit={props.onOpenName}
            />
          ),
        }),
    nextButtonText: inRule ? words.save : words.addToRule,
    onNext: props.onSave,
    nextButtonDisabled: !props.canSave,
    ...(inRule
      ? {
          changed: props.changed,
          cancelButtonText: words.cancel,
          onCancel: () => void props.onClose(),
          startContent: (
            <Button
              buttonType="ghost"
              size="medium"
              onClick={props.onDeselect}
            >
              {words.deselect}
            </Button>
          ),
        }
      : {}),
  };

  const heading =
    place.view === "part"
      ? methodCardPartTitle(copy, place.partId, words)
      : place.view === "name"
        ? words.nameView.title
        : words.addSection.pickTitle;

  const insideDialog: Partial<CreateProps> = {
    title: heading,
    description: cardTitle,
    onHeaderBack: props.onBack,
    backAriaLabel: words.backTo.replace("{card}", cardTitle),
    showNextButton: Boolean(props.onNext),
    nextButtonText: words.nextSection,
    onNext: props.onNext,
    showCancelButton: place.view !== "pickKind",
    cancelButtonText: words.done,
    onCancel: props.onBack,
    showRemoveButton: Boolean(props.onRemovePart),
    removeButtonText: words.addSection.remove,
    onRemove: props.onRemovePart,
    startContent: (
      <span
        role="status"
        className="text-x-small-paragraph text-[color:var(--color-content-default-tertiary)] empty:absolute"
      >
        {props.draftSaved ? words.draftSaved : null}
      </span>
    ),
  };

  return (
    <Create
      isOpen
      onClose={() => void props.onClose()}
      showBackButton={false}
      {...(inList ? listDialog : insideDialog)}
    >
      <div ref={bodyRef} className="contents">
        <span role="status" className="sr-only">
          {props.spoken}
        </span>
        {place.view === "part" ? (
          <PartFields {...props} partId={place.partId} />
        ) : place.view === "name" ? (
          <NameFields {...props} />
        ) : place.view === "pickKind" ? (
          <AddCustomField onSelectFieldType={props.onPickKind} />
        ) : isOneText ? (
          <OneTextForm {...props} />
        ) : (
          <CardList {...props} />
        )}
      </div>
    </Create>
  );
}

MethodCardEditorViewComponent.displayName = "MethodCardEditorView";

export const MethodCardEditorView = memo(MethodCardEditorViewComponent);
