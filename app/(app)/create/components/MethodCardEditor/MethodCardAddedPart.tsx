"use client";

/** Figma: "Overlay / Card / Added part" (26546:621090). A section the community added, open. */

import { useRef } from "react";
import Button from "../../../../components/buttons/Button";
import IncrementerBlock from "../../../../components/controls/IncrementerBlock";
import { useMessages } from "../../../../contexts/MessagesContext";
import type { CustomMethodCardFieldBlock } from "../../../../../lib/create/customMethodCardFieldBlocks";
import type { UploadSectionFile } from "../../hooks/useRunningUploads";
import { CustomMethodCardUploadBlockRow } from "../CustomMethodCardFieldBlocksSummary/CustomMethodCardUploadBlockRow.container";
import { MethodCardChoicesField } from "./MethodCardChoicesField";
import { MethodCardLineField } from "./MethodCardLineField";
import { MethodCardTextField } from "./MethodCardTextField";

const TITLE_MAX_CHARS = 200;

type AddedPartContentProps = {
  part: CustomMethodCardFieldBlock;
  isUploading: boolean;
  uploadFile: UploadSectionFile;
  /**
   * The question over a text section.
   * @default The question of an agreement
   */
  textLabel?: string;
  /**
   * What kind of file fits.
   * @default The line for an agreement
   */
  fileHint?: string;
  onPart: (_change: Partial<CustomMethodCardFieldBlock>) => void;
};

function AddedPartContent({
  part,
  isUploading,
  uploadFile,
  textLabel,
  fileHint,
  onPart,
}: AddedPartContentProps) {
  const m = useMessages().create.customRule;
  const words = m.cardDialog.addSection;
  const wizard = m.customMethodCardWizard;

  switch (part.kind) {
    case "text":
      return (
        <MethodCardTextField
          label={textLabel ?? words.contentLabel}
          value={part.placeholderText}
          placeholder={m.cardDialog.textPlaceholder}
          onChange={(placeholderText) => onPart({ placeholderText })}
        />
      );
    case "badges":
      return (
        <MethodCardChoicesField
          label={words.choicesLabel}
          addLabel={wizard.fieldModals.badges.addOptionLabel}
          removeLabel={words.removeChoice}
          choices={part.options}
          onChange={(options) => onPart({ options })}
        />
      );
    case "upload": {
      const file = wizard.fieldModals.upload;
      const row = { ...part, blockTitle: words.fileLabel };
      return (
        <CustomMethodCardUploadBlockRow
          block={row}
          blocks={[row]}
          onPatch={([next]) => {
            if (next?.kind !== "upload") return;
            onPart({ fileName: next.fileName, assetUrl: next.assetUrl });
          }}
          uploadFileInputAriaLabel={file.uploadFileInputAriaLabel}
          uploadHint={fileHint ?? words.fileHint}
          clearPendingUploadAriaLabel={file.clearPendingUploadAriaLabel}
          clearPendingUploadTooltip={file.clearPendingUploadTooltip}
          uploadPreviewImageAlt={file.uploadPreviewImageAlt}
          uploadFile={uploadFile}
          isUploading={isUploading}
        />
      );
    }
    case "proportion":
      return (
        <IncrementerBlock
          label={words.percentLabel}
          hasHelpIcon={false}
          blockClassName="[&_p]:text-medium-label"
          value={part.defaultPercent}
          min={1}
          max={100}
          step={1}
          formatValue={(value) => `${value}%`}
          onChange={(defaultPercent) => onPart({ defaultPercent })}
          decrementAriaLabel={wizard.fieldModals.proportion.decrementAriaLabel}
          incrementAriaLabel={wizard.fieldModals.proportion.incrementAriaLabel}
        />
      );
  }
}

export function MethodCardAddedPart({
  title,
  canMove,
  onMove,
  ...content
}: AddedPartContentProps & {
  /** What the section is called for now, also before it has a name. */
  title: string;
  canMove: { up: boolean; down: boolean };
  onMove: (_by: -1 | 1) => void;
}) {
  const { part, onPart } = content;
  const m = useMessages().create.customRule;
  const words = m.cardDialog.addSection;
  const moveRef = useRef<HTMLDivElement>(null);

  const move = (by: -1 | 1) => {
    onMove(by);
    // At either end the pressed button turns off and would drop the focus.
    requestAnimationFrame(() => {
      const [up, down] = moveRef.current?.querySelectorAll("button") ?? [];
      const pressed = by === -1 ? up : down;
      (pressed?.disabled ? (by === -1 ? down : up) : pressed)?.focus();
    });
  };

  return (
    <>
      <MethodCardLineField
        label={words.nameLabel}
        tip={m.partHelp.card.ownPart}
        value={part.blockTitle}
        maxLength={TITLE_MAX_CHARS}
        onChange={(blockTitle) => onPart({ blockTitle })}
      />
      <AddedPartContent {...content} />
      {canMove.up || canMove.down ? (
        <div
          ref={moveRef}
          className="-ml-[var(--space-250)] flex shrink-0 flex-wrap"
        >
          <Button
            buttonType="ghost"
            size="small"
            disabled={!canMove.up}
            ariaLabel={words.moveUpLabel.replace("{section}", title)}
            onClick={() => move(-1)}
          >
            {words.moveUp}
          </Button>
          <Button
            buttonType="ghost"
            size="small"
            disabled={!canMove.down}
            ariaLabel={words.moveDownLabel.replace("{section}", title)}
            onClick={() => move(1)}
          >
            {words.moveDown}
          </Button>
        </div>
      ) : null}
    </>
  );
}
MethodCardAddedPart.displayName = "MethodCardAddedPart";
