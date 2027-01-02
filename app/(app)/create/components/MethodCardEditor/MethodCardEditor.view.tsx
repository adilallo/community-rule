"use client";

import { memo, useId } from "react";
import Icon from "../../../../components/asset/icon";
import Button from "../../../../components/buttons/Button";
import InlineTextButton from "../../../../components/buttons/InlineTextButton";
import AddCustomField from "../../../../components/controls/AddCustomField";
import Create from "../../../../components/modals/Create";
import type { CreateProps } from "../../../../components/modals/Create/Create.types";
import { useMessages } from "../../../../contexts/MessagesContext";
import type { CustomMethodCardFieldBlock } from "../../../../../lib/create/customMethodCardFieldBlocks";
import { changeMethodCardPart } from "../../../../../lib/create/methodCardWorkingCopy";
import {
  methodCardPartTitle,
  openPartTitle,
} from "../../../../../lib/create/methodCardPartRows";
import { CardPartRow } from "../CardPartRow";
import { WholeWords } from "../WholeWords";
import {
  CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS,
  CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS,
} from "../../../../../lib/create/customMethodCardWizardConstants";
import { MethodCardAddedPart } from "./MethodCardAddedPart";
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
  text,
  against,
  reason,
  reasonId,
}: {
  titleId: string;
  title: string;
  /** The summary of a card, or the card a section is part of. */
  text: string;
  reasonId?: string;
} & Partial<Pick<MethodCardEditorViewProps, "against" | "reason">>) {
  return (
    <div className="flex w-full min-w-0 flex-col gap-[var(--space-200)] text-left">
      <h1
        id={titleId}
        className="min-w-0 whitespace-pre-wrap font-bricolage-grotesque text-medium-heading text-balance text-[color:var(--color-content-default-primary)] [overflow-wrap:anywhere]"
      >
        <WholeWords text={title} />
      </h1>
      {text.trim() ? (
        <p className="min-w-0 whitespace-pre-wrap text-medium-paragraph text-[color:var(--color-content-default-tertiary)] [overflow-wrap:anywhere]">
          {text}
        </p>
      ) : null}
      {reason ? (
        <p
          id={reasonId}
          className="mt-[var(--space-100)] max-w-none! text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]"
        >
          {against ? (
            <span className="text-[color:var(--color-content-default-primary)]">
              {against}{" "}
            </span>
          ) : null}
          {reason}
        </p>
      ) : null}
    </div>
  );
}

function PartRows({
  rows,
  onOpenPart,
}: Pick<MethodCardEditorViewProps, "rows" | "onOpenPart">) {
  return rows.map(({ partId, ...row }) => (
    <CardPartRow
      key={partId}
      id={partRowId(partId)}
      {...row}
      onClick={() => onOpenPart(partId)}
    />
  ));
}

function AddPartRow({
  words,
  canAddPart,
  onOpenPickKind,
}: Pick<MethodCardEditorViewProps, "words" | "canAddPart" | "onOpenPickKind">) {
  return canAddPart ? (
    <CardPartRow
      kind="add"
      id={ADD_PART_ROW_ID}
      title={words.addSection.title}
      line={words.addSection.hint}
      onClick={onOpenPickKind}
    />
  ) : null;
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
  const { words, copy, rows, showsSummary, onChange, onAddSummary } = props;
  const { canSave, changed, inRule, onSave } = props;
  const { partHelp } = useMessages().create.customRule;
  const [text] = copy.addedParts;
  return (
    <div className="flex shrink-0 flex-col gap-[var(--space-600)] max-md:flex-1">
      <MethodCardLineField
        label={words.ownCard.name}
        tip={partHelp.card.name}
        placeholder={words.ownCard.namePlaceholder}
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
      {rows.length > 0 ? (
        <div className="flex shrink-0 flex-col gap-[var(--space-200)]">
          <PartRows {...props} />
        </div>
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
          // The padding and the space inside the icon, so the plus itself is on the margin.
          className="-ml-[13px] self-start max-md:button-m max-md:-ml-[15.5px]"
          onClick={onAddSummary}
          leadingIcon={
            <Icon
              name="add"
              className="text-[color:var(--color-content-default-brand-primary)]"
            />
          }
        >
          {words.ownCard.addSummary}
        </Button>
      )}
      <AddPartRow {...props} />
    </div>
  );
}

function CardList(props: BodyProps) {
  const { words, libraryNote, alternative } = props;
  return (
    <>
      <div className="flex shrink-0 flex-col gap-[var(--space-200)]">
        <PartRows {...props} />
        <AddPartRow {...props} />
      </div>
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
      {alternative ? (
        <p className={NOTE_CLASS}>
          {alternative.label}{" "}
          <InlineTextButton onClick={alternative.onOpen}>
            {alternative.name}
          </InlineTextButton>
          {alternative.reason ? (
            <span className="block">{alternative.reason}</span>
          ) : null}
        </p>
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
      onChange={props.onChange}
      onConsensusLevel={props.onConsensusLevel}
    />
  );
}

/** Figma: "Overlay / Card" (26511:551302) and its part views (25489:80567). */
function MethodCardEditorViewComponent({
  bodyRef,
  ...props
}: MethodCardEditorViewProps) {
  const { words, place, copy, isOneText, inRule } = props;
  const titleId = useId();
  const reasonId = useId();
  const inList = place.view === "list";
  const cardTitle =
    isOneText && !copy.name.trim() ? words.ownCard.title : copy.name;
  const draftSaved = (
    <span role="status" className={`${NOTE_CLASS} empty:absolute`}>
      {props.draftSaved ? words.draftSaved : null}
    </span>
  );

  const listDialog: Partial<CreateProps> = {
    ...(isOneText
      ? { title: words.ownCard.title }
      : {
          ariaLabelledBy: titleId,
          headerContent: (
            <CardHeader
              titleId={titleId}
              title={cardTitle}
              text={copy.summary}
              against={props.against}
              reason={props.reason}
              reasonId={reasonId}
            />
          ),
          headerAction: (
            <Button
              id={EDIT_NAME_BUTTON_ID}
              buttonType="ghost"
              size="medium"
              onClick={props.onOpenName}
              className="relative -mr-[var(--space-300)] shrink! text-right whitespace-normal! after:absolute after:inset-x-0 after:-inset-y-[3px] after:content-['']"
            >
              {words.edit}
            </Button>
          ),
        }),
    nextButtonText: inRule ? words.save : words.addToRule,
    onNext: props.onSave,
    nextButtonDisabled: !props.canSave,
    nextButtonDescribedBy: props.against && !inRule ? reasonId : undefined,
    ...(inRule
      ? {
          changed: props.changed,
          cancelButtonText: words.cancel,
          onCancel: () => void props.onClose(),
          startContent: (
            <Button buttonType="ghost" size="medium" onClick={props.onDeselect}>
              {words.deselect}
            </Button>
          ),
        }
      : isOneText
        ? { startContent: draftSaved }
        : {}),
  };

  const openAdded =
    place.view === "part"
      ? copy.addedParts.find((part) => part.id === place.partId)
      : undefined;
  const heading =
    place.view === "part"
      ? openAdded
        ? openPartTitle(openAdded, words.addSection)
        : methodCardPartTitle(copy, place.partId, words)
      : place.view === "name"
        ? words.nameView.title
        : words.addSection.pickTitle;

  const insideDialog: Partial<CreateProps> = {
    ariaLabelledBy: titleId,
    headerContent: (
      <CardHeader titleId={titleId} title={heading} text={cardTitle} />
    ),
    onHeaderBack: props.onBack,
    backAriaLabel: words.backTo.replace("{card}", cardTitle),
    showNextButton: place.view !== "pickKind",
    nextButtonText: props.onNext ? words.nextSection : words.done,
    onNext: props.onNext ?? props.onBack,
    showCancelButton: Boolean(props.onNext),
    cancelButtonText: words.done,
    onCancel: props.onBack,
    showRemoveButton: Boolean(props.onRemovePart),
    removeButtonText: words.addSection.remove,
    onRemove: props.onRemovePart,
    startContent: draftSaved,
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
