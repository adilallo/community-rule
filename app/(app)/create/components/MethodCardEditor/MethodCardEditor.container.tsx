"use client";

/**
 * Figma: "Overlay / Card" (26511:551302), its part views "A4b" (25489:80567)
 * and a community's own card "D5" (22078:809970).
 */

import {
  memo,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { AddCustomFieldType } from "../../../../components/controls/AddCustomField";
import {
  useMessages,
  useTranslation,
} from "../../../../contexts/MessagesContext";
import { MAX_ADDED_PARTS } from "../../../../../lib/create/customMethodCardFieldBlocks";
import {
  methodCardPartLine,
  methodCardPartTitle,
} from "../../../../../lib/create/methodCardPartRows";
import {
  addMethodCardPart,
  decisionStepsWithShare,
  differsFromLibraryCard,
  hasMethodCardChanged,
  isBlankMethodCardPart,
  isMethodCardOneText,
  isMethodCardPartFinished,
  methodCardConsensusLevel,
  methodCardPartHasWords,
  methodCardPartIds,
  moveMethodCardPart,
  newMethodCardPart,
  removeMethodCardPart,
  resetMethodCard,
  visitMethodCardPart,
  type MethodCardWorkingCopy,
} from "../../../../../lib/create/methodCardWorkingCopy";
import { useListPlace } from "../../hooks/useListPlace";
import { useRunningUploads } from "../../hooks/useRunningUploads";
import { MethodCardEditorView } from "./MethodCardEditor.view";
import type {
  CardDialogCopy,
  MethodCardEditorPlace,
  MethodCardEditorProps,
  MethodCardRow,
} from "./MethodCardEditor.types";
import {
  ADD_PART_ROW_ID,
  EDIT_NAME_BUTTON_ID,
  partRowId,
} from "./methodCardEditorIds";

const LIST: MethodCardEditorPlace = { view: "list" };

function ownIds(copy: MethodCardWorkingCopy): string[] {
  return methodCardPartIds(copy).filter(
    (id) => !copy.addedParts.some((part) => part.id === id),
  );
}

function emptyQuestion(
  copy: MethodCardWorkingCopy,
  partId: string,
  words: CardDialogCopy,
): string {
  const kind = copy.addedParts.find((part) => part.id === partId)?.kind;
  if (kind === "text") return words.addSection.contentLabel;
  if (kind === "badges") return words.addSection.choicesLabel;
  return (words.questions[copy.group] as Record<string, string>)[partId] ?? "";
}

function rowFor(
  copy: MethodCardWorkingCopy,
  partId: string,
  words: CardDialogCopy,
  uploadingLine: string,
  finishedBefore: readonly string[] | null,
): MethodCardRow {
  const finished = isMethodCardPartFinished(copy, partId);
  return {
    partId,
    title: methodCardPartTitle(copy, partId, words),
    line:
      uploadingLine ||
      methodCardPartLine(copy, partId, words) ||
      emptyQuestion(copy, partId, words),
    finished,
    hasNewTick:
      finished && finishedBefore !== null && !finishedBefore.includes(partId),
    stateText: finished
      ? words.rowState.finished
      : methodCardPartHasWords(copy, partId)
        ? words.rowState.written
        : words.rowState.empty,
  };
}

/** Mount once per open card; `opened` stays the same object until it closes. */
function MethodCardEditorContainer({
  opened,
  copy,
  inRule,
  draftSaved,
  backRef,
  onChange,
  onClose,
  onSave,
  onDeselect,
  against,
  reason = "",
  alternative,
}: MethodCardEditorProps) {
  const words = useMessages().create.customRule.cardDialog;
  const tUpload = useTranslation("create.upload");
  const { runningPartIds, uploadFile } = useRunningUploads();
  const [place, setPlace] = useState(LIST);
  const [spoken, setSpoken] = useState("");
  /** The sections that had a tick when the list last showed. */
  const [finishedBefore, setFinishedBefore] = useState<string[] | null>(null);
  const [asksSummary, setAsksSummary] = useState(false);
  const [library, setLibrary] = useState<{
    before: MethodCardWorkingCopy;
    restored: MethodCardWorkingCopy;
  } | null>(null);
  const [isOneText] = useState(() => isMethodCardOneText(opened));

  const bodyRef = useRef<HTMLDivElement>(null);
  const listPlace = useListPlace(bodyRef);
  const shownRef = useRef(place);
  const focusIdRef = useRef("");
  const cameByNextRef = useRef(false);
  const stepsRef = useRef<{
    steps: string;
    level: number;
    result: string;
  } | null>(null);

  const changed = hasMethodCardChanged(opened, copy);
  // A community's own card loses its built-in sections once their last word is
  // erased, which would take the open one away while someone is typing.
  const ownPartIds = useMemo(() => {
    const atStart = ownIds(opened);
    return atStart.length > 0 ? atStart : ownIds(copy);
  }, [opened, copy]);
  const firstAdded = isOneText ? 1 : 0;
  const rowIds = [
    ...ownPartIds,
    ...copy.addedParts.slice(firstAdded).map((part) => part.id),
  ];
  const openPartId = place.view === "part" ? place.partId : null;
  const addedIndex = copy.addedParts.findIndex(({ id }) => id === openPartId);
  const nextOwnId =
    openPartId && ownPartIds.includes(openPartId)
      ? ownPartIds[ownPartIds.indexOf(openPartId) + 1]
      : undefined;

  const go = (next: MethodCardEditorPlace, focusId = "") => {
    if (place.view === "list") {
      listPlace.keep(next.view === "part" ? partRowId(next.partId) : "");
      setFinishedBefore(
        rowIds.filter((id) => isMethodCardPartFinished(copy, id)),
      );
    }
    focusIdRef.current = focusId;
    cameByNextRef.current = false;
    setPlace(next);
    setSpoken("");
  };

  useLayoutEffect(() => {
    if (shownRef.current === place) return;
    shownRef.current = place;
    if (place.view === "list") {
      const row =
        document.getElementById(focusIdRef.current) ??
        document.getElementById(ADD_PART_ROW_ID);
      listPlace.goBackTo(row);
      if (row) return;
    } else {
      listPlace.startAtTop();
    }
    const body = bodyRef.current;
    const box = cameByNextRef.current ? body?.querySelector("textarea") : null;
    if (box) {
      box.focus({ preventScroll: true });
      return;
    }
    const heading = body
      ?.closest('[role="dialog"]')
      ?.querySelector<HTMLElement>("h1, h2");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
  }, [listPlace, place]);

  const dropBlankPart = (partId: string) =>
    onChange((current) => {
      const part = current.addedParts.find(({ id }) => id === partId);
      return part &&
        isBlankMethodCardPart(part) &&
        !runningPartIds.includes(partId)
        ? removeMethodCardPart(current, partId)
        : current;
    });

  const goBack = () => {
    switch (place.view) {
      case "part":
        dropBlankPart(place.partId);
        go(LIST, partRowId(place.partId));
        return;
      case "name":
        if (!copy.name.trim()) {
          onChange((current) => ({ ...current, name: opened.name }));
        }
        go(LIST, EDIT_NAME_BUTTON_ID);
        return;
      default:
        go(LIST, ADD_PART_ROW_ID);
    }
  };

  useImperativeHandle<(() => void) | null, (() => void) | null>(backRef, () =>
    place.view === "list" ? null : goBack,
  );

  const openPart = (partId: string) => {
    onChange((current) => visitMethodCardPart(current, partId));
    go({ view: "part", partId });
  };

  const pickKind = (kind: AddCustomFieldType) => {
    const part = newMethodCardPart(kind);
    onChange((current) =>
      visitMethodCardPart(addMethodCardPart(current, part), part.id),
    );
    go({ view: "part", partId: part.id });
  };

  const setConsensusLevel = (level: number) => {
    if (!("stepByStepInstructions" in copy.details)) return;
    const steps = copy.details.stepByStepInstructions;
    const base =
      stepsRef.current?.result === steps
        ? stepsRef.current
        : { steps, level: methodCardConsensusLevel(copy) ?? 0 };
    const result = decisionStepsWithShare(
      copy.cardId,
      base.steps,
      base.level,
      level,
    );
    stepsRef.current = { steps: base.steps, level: base.level, result };
    onChange((current) =>
      "stepByStepInstructions" in current.details
        ? {
            ...current,
            details: {
              ...current.details,
              consensusLevel: level,
              stepByStepInstructions: result,
            },
          }
        : current,
    );
  };

  const move = (by: -1 | 1) => {
    if (!openPartId) return;
    onChange((current) => moveMethodCardPart(current, openPartId, by));
    setSpoken(
      words.addSection.moved
        .replace("{section}", methodCardPartTitle(copy, openPartId, words))
        .replace("{place}", String(addedIndex - firstAdded + by + 1))
        .replace("{total}", String(copy.addedParts.length - firstAdded)),
    );
  };

  const isRestored =
    library !== null && !hasMethodCardChanged(library.restored, copy);

  return (
    <MethodCardEditorView
      words={words}
      place={place}
      copy={copy}
      opened={opened}
      isOneText={isOneText}
      showsSummary={asksSummary || Boolean(opened.summary || copy.summary)}
      inRule={inRule}
      changed={changed}
      canSave={
        copy.name.trim().length > 0 &&
        !copy.addedParts.some(({ id }) => runningPartIds.includes(id))
      }
      draftSaved={changed && draftSaved}
      rows={rowIds.map((partId) =>
        rowFor(
          copy,
          partId,
          words,
          runningPartIds.includes(partId) ? tUpload("uploading") : "",
          finishedBefore,
        ),
      )}
      canAddPart={copy.addedParts.length < MAX_ADDED_PARTS}
      runningPartIds={runningPartIds}
      spoken={spoken}
      libraryNote={
        isRestored
          ? "restored"
          : differsFromLibraryCard(copy)
            ? "changed"
            : null
      }
      against={against}
      reason={reason}
      alternative={alternative}
      bodyRef={bodyRef}
      onChange={onChange}
      onConsensusLevel={setConsensusLevel}
      onUploadFile={uploadFile}
      onAddSummary={() => setAsksSummary(true)}
      onOpenPart={openPart}
      onOpenName={() => go({ view: "name" })}
      onOpenPickKind={() => go({ view: "pickKind" })}
      onPickKind={pickKind}
      onBack={goBack}
      onNext={
        nextOwnId
          ? () => {
              openPart(nextOwnId);
              cameByNextRef.current = true;
            }
          : undefined
      }
      onRemovePart={
        openPartId && addedIndex >= 0
          ? () => {
              onChange((current) => removeMethodCardPart(current, openPartId));
              go(LIST, ADD_PART_ROW_ID);
            }
          : undefined
      }
      onMovePart={move}
      canMove={{
        up: addedIndex > firstAdded,
        down: addedIndex >= 0 && addedIndex < copy.addedParts.length - 1,
      }}
      onGoBackToLibrary={() => {
        const restored = resetMethodCard(copy);
        setLibrary({ before: copy, restored });
        onChange(() => restored);
      }}
      onUndoLibrary={() => {
        if (!library) return;
        onChange(() => library.before);
        setLibrary(null);
      }}
      onClose={onClose}
      onSave={onSave}
      onDeselect={onDeselect}
    />
  );
}

MethodCardEditorContainer.displayName = "MethodCardEditor";

export default memo(MethodCardEditorContainer);
