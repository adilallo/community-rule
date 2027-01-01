"use client";

import {
  useState,
  useEffect,
  useMemo,
  useRef,
  type CSSProperties,
} from "react";
import { useSearchParams } from "next/navigation";
import Button from "../../../../components/buttons/Button";
import Chip from "../../../../components/controls/Chip";
import type { ChipOption } from "../../../../components/controls/MultiSelect/MultiSelect.types";
import { useMessages } from "../../../../contexts/MessagesContext";
import { buildCoreValueChipOptionsFromDraft } from "../../../../../lib/create/coreValueChipOptionsFromDraft";
import {
  findCoreValueByName,
  matchCoreValues,
} from "../../../../../lib/create/coreValueSearch";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useShownAfterDialog } from "../../hooks/useShownAfterDialog";
import { parseReviewReturnSearchParam } from "../../utils/flowSteps";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";
import { MAX_SELECTED_CORE_VALUES } from "../../../../../lib/create/coreValueChipFacet";
import {
  inValuesStepOrder,
  isRetiredCoreValue,
} from "../../../../../lib/create/savedCoreValues";
import { groupAnswersFromCreateFlowState } from "../../../../../lib/create/groupAnswers";
import { suggestedCoreValueIds } from "../../../../../lib/create/suggestedCoreValues";
import { isTemplateCreatePath } from "../../../../../lib/create/templatePath";
import { useFullPicks } from "../../hooks/useFullPicks";
import { useRemovedNotice } from "../../hooks/useRemovedNotice";
import { useValueEditor } from "../../hooks/useValueEditor";
import { CoreValuesTools, type CoreValuesField } from "./CoreValuesTools";

/** Row in `coreValues.json` `values`. */
type CoreValuePresetJson = {
  id: string;
  label: string;
  meaning?: string;
  signals?: string;
};

type CoreValuePreset = {
  id: string;
  label: string;
  meaning: string;
  signals: string;
};

function normalizeCoreValuePresets(
  values: readonly CoreValuePresetJson[],
): CoreValuePreset[] {
  return values.map((v) => ({
    id: v.id,
    label: v.label,
    meaning: typeof v.meaning === "string" ? v.meaning : "",
    signals: typeof v.signals === "string" ? v.signals : "",
  }));
}

function coreValueItemId(id: string): string {
  return `core-value-${id}`;
}

function findChip(id: string): HTMLElement | null | undefined {
  return document.getElementById(coreValueItemId(id))?.querySelector("button");
}

/**
 * Create Custom, core values. Figma: "Flow - Values" (20264:68378), and
 * "A4e Values, search and write" (26763:467393) for the row above the values.
 */
export function CoreValuesSelectScreen() {
  const m = useMessages();
  const cv = m.create.customRule.coreValues;
  const presets = useMemo(
    () =>
      normalizeCoreValuePresets([
        ...cv.values,
        ...cv.retiredValues,
      ] as CoreValuePresetJson[]),
    [cv.values, cv.retiredValues],
  );

  const { state } = useCreateFlow();
  const { showRemoved, notice } = useRemovedNotice();
  const opensFromReview =
    parseReviewReturnSearchParam(useSearchParams()) !== null;
  // Values the Rule or its template already holds would be lost among the rest.
  const picksFirst = opensFromReview || isTemplateCreatePath(state);

  const coreValueOptions = useMemo(() => {
    const options = buildCoreValueChipOptionsFromDraft(
      presets,
      state.coreValuesChipsSnapshot,
      state.selectedCoreValueIds,
    ).filter(
      (option) =>
        option.state !== "custom" &&
        (option.state === "selected" || !isRetiredCoreValue(option.id)),
    );
    const ordered = inValuesStepOrder(options);
    if (!picksFirst) return ordered;
    const picked = (state.selectedCoreValueIds ?? []).flatMap(
      (id) => ordered.find((option) => option.id === id) ?? [],
    );
    return [...picked, ...ordered.filter((option) => !picked.includes(option))];
  }, [
    picksFirst,
    presets,
    state.coreValuesChipsSnapshot,
    state.selectedCoreValueIds,
  ]);

  const [removedId, setRemovedId] = useState<string | null>(null);
  const [field, setField] = useState<CoreValuesField | null>(null);
  const [fieldText, setFieldText] = useState("");
  const closeField = () => {
    setField(null);
    setFieldText("");
  };
  const optionsRef = useRef<HTMLDivElement>(null);
  // Fewer results would center lower and take the field away from the typist.
  const [heldHeight, setHeldHeight] = useState(0);
  const typedNameRef = useRef(false);
  const focusAfterRef = useRef<string | null>(null);

  const { openValue, isOpen, dialogs } = useValueEditor({
    showRemoved,
    findValue: findChip,
    onStays: (id) => {
      if (!typedNameRef.current) return;
      focusAfterRef.current = id;
      closeField();
    },
    onDeselect: setRemovedId,
    // A search may hide the chip.
    onUndo: (id) => {
      if (!findChip(id)) closeField();
    },
  });
  const shownOptions = useShownAfterDialog(coreValueOptions, isOpen);

  // No dependencies: the new chip is there only once the draft has it.
  useEffect(() => {
    if (!focusAfterRef.current || shownOptions !== coreValueOptions) return;
    findChip(focusAfterRef.current)?.focus();
    focusAfterRef.current = null;
  });

  const countPicked = (options: typeof coreValueOptions) =>
    options.filter((option) => option.state === "selected").length;
  const pickedCount = countPicked(shownOptions);
  // The sixth counts at once, or a quick press could open a seventh.
  const atSelectionLimit =
    countPicked(coreValueOptions) >= MAX_SELECTED_CORE_VALUES;
  const { isRestDim, isCountBright, onPressWhenFull } = useFullPicks(
    pickedCount >= MAX_SELECTED_CORE_VALUES,
    cv.tools.limitReached,
  );
  const visibleOptions =
    field === "search"
      ? matchCoreValues(shownOptions, fieldText)
      : shownOptions;
  const typedName = fieldText.trim().replace(/\s+/g, " ");
  const suggestedIds = suggestedCoreValueIds(
    groupAnswersFromCreateFlowState(state),
  );
  const isOneList =
    suggestedIds.length === 0 || (field === "search" && typedName !== "");
  const isSuggested = ({ id }: ChipOption) => suggestedIds.includes(id);
  const lists = isOneList
    ? [{ id: "all", heading: "", options: visibleOptions }]
    : [
        {
          id: "suggested",
          heading: cv.lists.suggested,
          options: inValuesStepOrder(visibleOptions.filter(isSuggested)),
        },
        {
          id: "others",
          heading: cv.lists.others,
          options: visibleOptions.filter((option) => !isSuggested(option)),
        },
      ];
  const canAddTyped =
    field === "search" &&
    typedName !== "" &&
    !findCoreValueByName(shownOptions, typedName);

  const openOption = (option: ChipOption) => {
    setRemovedId(null);
    openValue({
      id: option.id,
      label: option.label,
      inRule: option.state === "selected",
    });
  };

  const openTypedName = () => {
    if (!typedName) return;
    typedNameRef.current = true;
    const existing = findCoreValueByName(coreValueOptions, typedName);
    if (existing) openOption(existing);
    else {
      openValue({ id: crypto.randomUUID(), label: typedName, inRule: false });
    }
  };

  return (
    <>
    <CreateFlowTwoColumnSelectShell
      lgVerticalAlign="start"
      hasWideGap
      header={
        <CreateFlowHeaderLockup
          title={cv.header.title}
          justification="left"
          className="pt-0 pb-0"
        />
      }
    >
      <div
        ref={optionsRef}
        style={
          field
            ? ({ "--held-height": `${heldHeight}px` } as CSSProperties)
            : undefined
        }
        className="flex w-full min-w-0 flex-col gap-[var(--space-200)] max-lg:min-h-[var(--held-height,0px)] md:gap-[var(--space-300)]"
      >
        <CoreValuesTools
          copy={cv.tools}
          countText={cv.tools.selectionCount
            .replace("{count}", String(pickedCount))
            .replace("{max}", String(MAX_SELECTED_CORE_VALUES))}
          isCountBright={isCountBright}
          atLimit={isRestDim}
          field={field}
          text={fieldText}
          onTextChange={setFieldText}
          onOpen={(next) => {
            if (next === "write" && atSelectionLimit) {
              onPressWhenFull();
              return;
            }
            setHeldHeight(
              optionsRef.current?.getBoundingClientRect().height ?? 0,
            );
            setField(next);
          }}
          onClose={closeField}
          onWrite={openTypedName}
        />
        {field === "search" ? (
          <p
            role="status"
            className={
              visibleOptions.length > 0
                ? "sr-only"
                : "text-small-paragraph text-[color:var(--color-content-default-tertiary)]"
            }
          >
            {visibleOptions.length > 0
              ? cv.tools.found.replace("{count}", String(visibleOptions.length))
              : cv.tools.noMatch}
          </p>
        ) : null}
        <div className="flex flex-col gap-[var(--space-300)]">
          {lists.map(({ id, heading, options }) => (
            <div key={id} className="flex flex-col gap-[var(--space-300)]">
              {heading ? (
                <h2
                  id={`values-${id}`}
                  className="text-medium-label text-[color:var(--color-content-default-primary)]"
                >
                  {heading}
                </h2>
              ) : null}
              <ul
                aria-labelledby={heading ? `values-${id}` : undefined}
                className="flex flex-wrap gap-x-[var(--space-200)] gap-y-[14px] md:gap-y-[var(--space-200)] [&_button]:scroll-mt-[var(--space-200)]"
              >
                {options.map((option) => {
                  const picked = option.state === "selected";
                  return (
                    <li
                      key={option.id}
                      id={coreValueItemId(option.id)}
                      className="flex max-w-full"
                    >
                      <Chip
                        label={option.label}
                        selected={picked}
                        disabled={!picked && isRestDim}
                        pressableWhenDisabled
                        // A value just taken out loses its fill at once.
                        className={
                          !picked && option.id === removedId
                            ? "!transition-none"
                            : ""
                        }
                        onClick={() => {
                          if (!picked && atSelectionLimit) {
                            onPressWhenFull();
                            return;
                          }
                          typedNameRef.current = false;
                          openOption(option);
                        }}
                      />
                    </li>
                  );
                })}
                {canAddTyped ? (
                  <li className="flex max-w-full">
                    <Button
                      buttonType="outline"
                      size="small"
                      className="!outline-dashed enabled:text-[color:var(--color-content-default-brand-primary)] enabled:not-hover:outline-[var(--color-border-default-control)]"
                      disabled={atSelectionLimit}
                      onClick={openTypedName}
                    >
                      {cv.tools.add.replace("{name}", typedName)}
                    </Button>
                  </li>
                ) : null}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </CreateFlowTwoColumnSelectShell>
    {dialogs}
    {notice}
    </>
  );
}
