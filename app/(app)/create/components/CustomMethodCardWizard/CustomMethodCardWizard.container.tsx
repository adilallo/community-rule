"use client";

import {
  memo,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import type { AddCustomFieldType } from "../../../../components/controls/AddCustomField";
import {
  useMessages,
  useTranslation,
} from "../../../../contexts/MessagesContext";
import { useBeforeUnloadGuard } from "../../../../hooks/useBeforeUnloadGuard";
import {
  facetBlockHasContent,
  MAX_ADDED_PARTS,
  type CustomMethodCardFieldBlock,
} from "../../../../../lib/create/customMethodCardFieldBlocks";
import {
  addedPartLine,
  addedPartTitle,
} from "../../../../../lib/create/methodCardPartRows";
import { isValueOwnSectionId } from "../../../../../lib/create/methodCardWizardPrefill";
import {
  isBlankMethodCardPart,
  newMethodCardPart,
} from "../../../../../lib/create/methodCardWorkingCopy";
import { reorderCustomMethodCardFieldBlocks } from "../../../../../lib/create/reorderCustomMethodCardFieldBlocks";
import { useAskToKeep } from "../../hooks/useAskToKeep";
import { useCreateFlowDialogHistory } from "../../hooks/useCreateFlowDialogHistory";
import { useRunningUploads } from "../../hooks/useRunningUploads";
import type {
  CardDialogCopy,
  MethodCardRow,
} from "../MethodCardEditor/MethodCardEditor.types";
import { CustomMethodCardWizardView } from "./CustomMethodCardWizard.view";
import type {
  CustomMethodCardWizardPlace,
  CustomMethodCardWizardProps,
} from "./CustomMethodCardWizard.types";

const STEPS: CustomMethodCardWizardPlace = { view: "steps" };

function rowFor(
  block: CustomMethodCardFieldBlock,
  words: CardDialogCopy,
  textQuestion: string,
  uploadingLine: string,
  finishedBefore: readonly string[] | null,
): MethodCardRow {
  const { addSection, rowState } = words;
  const finished = facetBlockHasContent(block);
  const question = {
    text: textQuestion,
    badges: addSection.choicesLabel,
    upload: "",
    proportion: "",
  }[block.kind];
  return {
    partId: block.id,
    title: addedPartTitle(block, addSection),
    line: uploadingLine || addedPartLine(block, words) || question,
    finished,
    hasNewTick:
      finished && finishedBefore !== null && !finishedBefore.includes(block.id),
    stateText: finished ? rowState.finished : rowState.empty,
  };
}

function WizardSession({
  onClose,
  onFinalize,
  onKeep,
  onPersistCustomUploadFile,
  initialValues,
  changedValues,
  onChange,
  backRef,
}: Omit<CustomMethodCardWizardProps, "isOpen"> & {
  backRef: Ref<(() => void | Promise<void>) | null>;
}) {
  const { customMethodCardWizard: copy, cardDialog: words } =
    useMessages().create.customRule;
  const t = useTranslation("common");
  const tUpload = useTranslation("create.upload");

  const [opened] = useState(() => ({
    title: initialValues?.title ?? "",
    description: initialValues?.description ?? "",
    blocks: structuredClone(initialValues?.fieldBlocks ?? []),
  }));
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [place, setPlace] = useState(STEPS);
  const [title, setTitle] = useState(changedValues?.title ?? opened.title);
  const [description, setDescription] = useState(
    changedValues?.description ?? opened.description,
  );
  const [blocks, setBlocks] = useState(
    changedValues?.fieldBlocks ?? opened.blocks,
  );
  const [spoken, setSpoken] = useState("");
  /** The sections that had a tick when the list last showed. */
  const [finishedBefore, setFinishedBefore] = useState<string[] | null>(null);
  const { runningPartIds, uploadFile } = useRunningUploads(
    onPersistCustomUploadFile,
  );

  const bodyRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef({ place, wizardStep });

  const changed =
    title !== opened.title ||
    description !== opened.description ||
    JSON.stringify(blocks) !== JSON.stringify(opened.blocks);
  const payload = useMemo(
    () => ({
      // A cleared name goes back to the one it had: a value needs one.
      title: title.trim() || opened.title,
      description: description.trim(),
      fieldBlocks: blocks.filter(
        (block) =>
          isValueOwnSectionId(block.id) || !isBlankMethodCardPart(block),
      ),
    }),
    [blocks, description, opened, title],
  );
  useEffect(() => {
    onChange?.(changed ? payload : null);
  }, [changed, onChange, payload]);
  const { requestClose, keepDialog } = useAskToKeep({
    changed,
    question: words.leave.value,
    onKeep: () => {
      onKeep(payload);
      onClose();
    },
    onLeave: () => {
      onChange?.(null);
      onClose();
    },
  });
  useBeforeUnloadGuard(changed);

  // The dialog itself moves focus when the arrow comes or goes. It stays while
  // the picker makes place for the picked section.
  useLayoutEffect(() => {
    const before = shownRef.current;
    shownRef.current = { place, wizardStep };
    const pickedPart =
      before.place.view === "pickKind" && place.view === "part";
    // Enter in the name takes that field away with the focus in it.
    const lostField =
      before.wizardStep !== wizardStep &&
      document.activeElement === document.body;
    if (!pickedPart && !lostField) return;
    const heading = bodyRef.current
      ?.closest('[role="dialog"]')
      ?.querySelector<HTMLElement>("h1, h2");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus();
  }, [place, wizardStep]);

  const openIndex =
    place.view === "part"
      ? blocks.findIndex(({ id }) => id === place.partId)
      : -1;
  const openBlock = blocks[openIndex] ?? null;

  const changeBlock = (
    partId: string,
    change: Partial<CustomMethodCardFieldBlock>,
  ) =>
    setBlocks((current) =>
      current.map((block) =>
        block.id === partId
          ? ({ ...block, ...change } as CustomMethodCardFieldBlock)
          : block,
      ),
    );

  const goTo = (next: CustomMethodCardWizardPlace) => {
    if (place.view === "steps") {
      setFinishedBefore(
        blocks.filter(facetBlockHasContent).map(({ id }) => id),
      );
    }
    setPlace(next);
    setSpoken("");
  };

  const goBack = () => {
    if (openBlock && isValueOwnSectionId(openBlock.id)) {
      const before = opened.blocks.find(({ id }) => id === openBlock.id);
      if (!openBlock.blockTitle.trim() && before) {
        changeBlock(openBlock.id, { blockTitle: before.blockTitle });
      }
    } else if (
      openBlock &&
      isBlankMethodCardPart(openBlock) &&
      !runningPartIds.includes(openBlock.id)
    ) {
      setBlocks((current) => current.filter(({ id }) => id !== openBlock.id));
    }
    goTo(STEPS);
  };

  useImperativeHandle<
    (() => void | Promise<void>) | null,
    (() => void | Promise<void>) | null
  >(backRef, () => (place.view === "steps" ? requestClose : goBack));

  const pickKind = (kind: AddCustomFieldType) => {
    const part = newMethodCardPart(kind);
    setBlocks((current) => [...current, part]);
    goTo({ view: "part", partId: part.id });
  };

  const move = (by: -1 | 1) => {
    if (!openBlock) return;
    setBlocks((current) =>
      reorderCustomMethodCardFieldBlocks(current, openIndex, openIndex + by),
    );
    setSpoken(
      words.addSection.moved
        .replace("{section}", addedPartTitle(openBlock, words.addSection))
        .replace("{place}", String(openIndex + by + 1))
        .replace("{total}", String(blocks.length)),
    );
  };

  const isNamed = title.trim().length > 0;
  const isUploading = blocks.some(({ id }) => runningPartIds.includes(id));

  const goOn = () => {
    if (wizardStep < 3) {
      setWizardStep(wizardStep === 1 ? 2 : 3);
      return;
    }
    onFinalize(payload);
    onClose();
  };

  return (
    <>
      <CustomMethodCardWizardView
        copy={copy}
        words={words}
        place={place}
        wizardStep={wizardStep}
        isExisting={opened.title.trim().length > 0}
        title={title}
        description={description}
        rows={blocks.map((block) =>
          rowFor(
            block,
            words,
            copy.fieldModals.text.contentLabel,
            runningPartIds.includes(block.id) ? tUpload("uploading") : "",
            finishedBefore,
          ),
        )}
        canAddPart={blocks.length < MAX_ADDED_PARTS}
        part={openBlock}
        isUploading={
          openBlock !== null && runningPartIds.includes(openBlock.id)
        }
        canMove={{
          up: openIndex > 0,
          down: openIndex >= 0 && openIndex < blocks.length - 1,
        }}
        spoken={spoken}
        nextLabel={wizardStep === 3 ? copy.footer.finalize : t("buttons.next")}
        nextDisabled={!isNamed || (wizardStep === 3 && isUploading)}
        canGoOn={wizardStep > 1 || isNamed}
        canGoOnMessage={t("dialogs.canContinue")}
        bodyRef={bodyRef}
        onTitleChange={setTitle}
        onDescriptionChange={setDescription}
        onOpenPart={(partId) => goTo({ view: "part", partId })}
        onOpenPickKind={() => goTo({ view: "pickKind" })}
        onPickKind={pickKind}
        onPartChange={(change) => {
          if (openBlock) changeBlock(openBlock.id, change);
        }}
        onUploadFile={(file) => uploadFile(openBlock?.id ?? "", file)}
        onMovePart={move}
        onRemovePart={
          openBlock && !isValueOwnSectionId(openBlock.id)
            ? () => {
                setBlocks((current) =>
                  current.filter(({ id }) => id !== openBlock.id),
                );
                goTo(STEPS);
              }
            : undefined
        }
        onHeaderBack={goBack}
        onDismiss={() => void requestClose()}
        onStepBack={() => {
          setFinishedBefore(null);
          setWizardStep(wizardStep === 3 ? 2 : 1);
        }}
        onNext={goOn}
      />
      {keepDialog}
    </>
  );
}

/**
 * Figma: "Modal / Create" (20066:14748, 20094:48551, 20066:14361) and its
 * section views (22078:809974 to 22078:809977). The steps of a value of the
 * community's own: its name, one sentence about it and its sections.
 */
function CustomMethodCardWizardContainer({
  isOpen,
  ...session
}: CustomMethodCardWizardProps) {
  const backRef = useRef<(() => void | Promise<void>) | null>(null);
  // Browser Back has to see `isOpen` turn false, so this cannot move into the
  // session, which is gone by then.
  useCreateFlowDialogHistory(isOpen, () => backRef.current?.());

  return isOpen ? <WizardSession {...session} backRef={backRef} /> : null;
}

CustomMethodCardWizardContainer.displayName = "CustomMethodCardWizard";

export default memo(CustomMethodCardWizardContainer);
