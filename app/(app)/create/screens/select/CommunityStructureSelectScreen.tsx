"use client";

import { useState, useEffect } from "react";
import MultiSelect from "../../../../components/controls/MultiSelect";
import type { ChipOption } from "../../../../components/controls/MultiSelect/MultiSelect.types";
import { useMessages } from "../../../../contexts/MessagesContext";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { useCreateFlowContinueAttempt } from "../../context/CreateFlowContinueAttemptContext";
import type { CommunityStructureChipSnapshotRow } from "../../types";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowTwoColumnSelectShell } from "../../components/CreateFlowTwoColumnSelectShell";

function withOpenField(options: ChipOption[]): ChipOption[] {
  return [...options, { id: crypto.randomUUID(), label: "", state: "custom" }];
}

function withTypedChip(
  options: ChipOption[],
  chipId: string,
  label: string,
): ChipOption[] {
  return options.map((opt) =>
    opt.id === chipId ? { ...opt, label, state: "selected" as const } : opt,
  );
}

function chipRowsFromLabels(
  rows: readonly { id?: string; label: string }[],
): ChipOption[] {
  return rows.map((row, i) => ({
    id: row.id ?? String(i + 1),
    label: row.label,
    state: "unselected" as const,
  }));
}

function applySavedSelection(
  options: ChipOption[],
  saved: string[] | undefined,
): ChipOption[] {
  const selected = new Set(saved ?? []);
  return options.map((opt) =>
    opt.state === "custom"
      ? opt
      : {
          ...opt,
          state: selected.has(opt.id)
            ? ("selected" as const)
            : ("unselected" as const),
        },
  );
}

function withSoleSelection(
  options: ChipOption[],
  selectedId: string | null,
): ChipOption[] {
  return options.map((opt) =>
    opt.state === "custom"
      ? opt
      : {
          ...opt,
          state:
            opt.id === selectedId
              ? ("selected" as const)
              : ("unselected" as const),
        },
  );
}

function selectedIdsFromOptions(options: ChipOption[]): string[] {
  return options.filter((o) => o.state === "selected").map((o) => o.id);
}

function firstSelectedId(options: ChipOption[]): string | null {
  return selectedIdsFromOptions(options)[0] ?? null;
}

function chipOptionsToSnapshotRows(
  options: ChipOption[],
): CommunityStructureChipSnapshotRow[] {
  return options.map((o) => ({
    id: o.id,
    label: o.label,
    ...(o.state !== undefined ? { state: o.state } : {}),
  }));
}

/** Returns chips when a draft snapshot exists; otherwise null (use preset rows + selected ids). */
function snapshotRowsToChipOptions(
  rows: CommunityStructureChipSnapshotRow[] | undefined,
): ChipOption[] | null {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    ...(r.state !== undefined
      ? { state: r.state as ChipOption["state"] }
      : {}),
  }));
}

function organizationIdsForPersist(
  mainId: string | null,
  otherIds: readonly string[],
): string[] {
  if (!mainId) return [];
  return [mainId, ...otherIds.filter((id) => id !== mainId)];
}

/** "Other" says nothing as a second answer, so only the main kind offers it. */
const MAIN_KIND_ONLY_ID = "other";

function namedChipGroup(label: string, helper?: string): string {
  if (!helper) return label;
  const join = /[.?!]$/.test(label.trim()) ? " " : ". ";
  return `${label.trim()}${join}${helper}`;
}

function otherKindPresetRows(
  organizationTypes: readonly { id: string; label: string }[],
): { id: string; label: string }[] {
  return organizationTypes.filter((row) => row.id !== MAIN_KIND_ONLY_ID);
}

/** Create Community type step — Figma `25224:105767`. */
export function CommunityStructureSelectScreen() {
  const m = useMessages();
  const cs = m.create.community.communityStructure;
  const { markCreateFlowInteraction, updateState, state } = useCreateFlow();
  const { attempted } = useCreateFlowContinueAttempt();

  const savedKindIds = state.selectedOrganizationTypeIds ?? [];
  const savedMainIndex = savedKindIds.findIndex((id) => id.length > 0);
  const savedMainId =
    savedMainIndex >= 0 ? savedKindIds[savedMainIndex]! : null;
  const savedOtherIds =
    savedMainIndex >= 0 ? savedKindIds.slice(savedMainIndex + 1) : [];

  const [mainKindOptions, setMainKindOptions] = useState<ChipOption[]>(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.organizationTypes,
    );
    return withSoleSelection(
      fromSnap ?? chipRowsFromLabels(cs.organizationTypes),
      savedMainId,
    );
  });

  const [otherKindOptions, setOtherKindOptions] = useState<ChipOption[]>(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.otherOrganizationTypes,
    );
    if (fromSnap) return fromSnap;
    return applySavedSelection(
      chipRowsFromLabels(otherKindPresetRows(cs.organizationTypes)),
      savedOtherIds,
    );
  });

  const [scaleOptions, setScaleOptions] = useState<ChipOption[]>(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.scale,
    );
    if (fromSnap) return fromSnap;
    return applySavedSelection(
      chipRowsFromLabels(cs.scaleOptions),
      state.selectedScaleIds,
    );
  });

  const [maturityOptions, setMaturityOptions] = useState<ChipOption[]>(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.maturity,
    );
    const base = fromSnap ?? chipRowsFromLabels(cs.maturityOptions);
    const maturityId =
      (state.selectedMaturityIds ?? []).find((id) => id.length > 0) ?? null;
    return withSoleSelection(base, maturityId);
  });

  useEffect(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.organizationTypes,
    );
    const mainId =
      (state.selectedOrganizationTypeIds ?? []).find((id) => id.length > 0) ??
      null;
    setMainKindOptions(
      withSoleSelection(
        fromSnap ?? chipRowsFromLabels(cs.organizationTypes),
        mainId,
      ),
    );
  }, [
    cs.organizationTypes,
    state.communityStructureChipSnapshots?.organizationTypes,
    state.selectedOrganizationTypeIds,
  ]);

  useEffect(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.otherOrganizationTypes,
    );
    const ids = state.selectedOrganizationTypeIds ?? [];
    const mainId = ids.find((id) => id.length > 0);
    const otherIds = mainId ? ids.slice(ids.indexOf(mainId) + 1) : [];
    if (fromSnap) {
      setOtherKindOptions(fromSnap);
      return;
    }
    setOtherKindOptions(
      applySavedSelection(
        chipRowsFromLabels(otherKindPresetRows(cs.organizationTypes)),
        otherIds,
      ),
    );
  }, [
    cs.organizationTypes,
    state.communityStructureChipSnapshots?.otherOrganizationTypes,
    state.selectedOrganizationTypeIds,
  ]);

  useEffect(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.scale,
    );
    if (fromSnap) {
      setScaleOptions(fromSnap);
      return;
    }
    setScaleOptions((prev) => applySavedSelection(prev, state.selectedScaleIds));
  }, [
    state.communityStructureChipSnapshots?.scale,
    state.selectedScaleIds,
  ]);

  useEffect(() => {
    const fromSnap = snapshotRowsToChipOptions(
      state.communityStructureChipSnapshots?.maturity,
    );
    const maturityId =
      (state.selectedMaturityIds ?? []).find((id) => id.length > 0) ?? null;
    if (fromSnap) {
      setMaturityOptions(withSoleSelection(fromSnap, maturityId));
      return;
    }
    setMaturityOptions((prev) => withSoleSelection(prev, maturityId));
  }, [
    state.communityStructureChipSnapshots?.maturity,
    state.selectedMaturityIds,
  ]);

  const persistKinds = (main: ChipOption[], others: ChipOption[]) => {
    markCreateFlowInteraction();
    setMainKindOptions(main);
    setOtherKindOptions(others);
    const mainId = firstSelectedId(main);
    updateState({
      selectedOrganizationTypeIds: organizationIdsForPersist(
        mainId,
        selectedIdsFromOptions(others),
      ),
      communityStructureChipSnapshots: {
        organizationTypes: chipOptionsToSnapshotRows(main),
        otherOrganizationTypes: chipOptionsToSnapshotRows(others),
      },
    });
  };

  const persistScale = (next: ChipOption[]) => {
    markCreateFlowInteraction();
    setScaleOptions(next);
    updateState({
      selectedScaleIds: selectedIdsFromOptions(next),
      communityStructureChipSnapshots: {
        scale: chipOptionsToSnapshotRows(next),
      },
    });
  };

  const persistMaturity = (next: ChipOption[]) => {
    markCreateFlowInteraction();
    setMaturityOptions(next);
    updateState({
      selectedMaturityIds: selectedIdsFromOptions(next),
      communityStructureChipSnapshots: {
        maturity: chipOptionsToSnapshotRows(next),
      },
    });
  };

  const handleMainKindClick = (chipId: string) =>
    persistKinds(withSoleSelection(mainKindOptions, chipId), otherKindOptions);

  const mainKindCustomHandlers = {
    onAddClick: () => setMainKindOptions(withOpenField),
    onCustomChipConfirm: (chipId: string, value: string) =>
      persistKinds(
        withSoleSelection(
          withTypedChip(mainKindOptions, chipId, value),
          chipId,
        ),
        otherKindOptions,
      ),
    onCustomChipClose: (chipId: string) =>
      setMainKindOptions((prev) => prev.filter((opt) => opt.id !== chipId)),
  };

  const otherKindCustomHandlers = {
    onAddClick: () => setOtherKindOptions(withOpenField),
    onCustomChipConfirm: (chipId: string, value: string) =>
      persistKinds(
        mainKindOptions,
        withTypedChip(otherKindOptions, chipId, value),
      ),
    onCustomChipClose: (chipId: string) =>
      setOtherKindOptions((prev) => prev.filter((opt) => opt.id !== chipId)),
  };

  const handleOtherKindClick = (chipId: string) => {
    persistKinds(
      mainKindOptions,
      otherKindOptions.map((opt) =>
        opt.id === chipId
          ? {
              ...opt,
              state:
                opt.state === "selected"
                  ? ("unselected" as const)
                  : ("selected" as const),
            }
          : opt,
      ),
    );
  };

  const handleScaleClick = (chipId: string) => {
    persistScale(
      scaleOptions.map((opt) =>
        opt.id === chipId
          ? {
              ...opt,
              state:
                opt.state === "selected"
                  ? ("unselected" as const)
                  : ("selected" as const),
            }
          : opt,
      ),
    );
  };

  const handleMaturityClick = (chipId: string) =>
    persistMaturity(withSoleSelection(maturityOptions, chipId));

  const showMainError = attempted && firstSelectedId(mainKindOptions) == null;
  const showMaturityError =
    attempted && firstSelectedId(maturityOptions) == null;

  const errorCount = Number(showMainError) + Number(showMaturityError);
  const errorHeight = errorCount
    ? `calc(${errorCount} * (var(--space-200) + var(--text-x-small-label--line-height)))`
    : undefined;

  useEffect(() => {
    if (!showMainError && !showMaturityError) return;
    const groupId = showMainError
      ? "create-flow-main-kind"
      : "create-flow-maturity";
    const group = document.getElementById(groupId);
    group?.scrollIntoView({ block: "center", behavior: "smooth" });
    const firstChip = group?.querySelector<HTMLElement>("button, [tabindex]");
    firstChip?.focus();
  }, [showMainError, showMaturityError]);

  const multiSelectBlock = (
    <div className="flex w-full min-w-0 flex-col gap-[var(--space-600)]">
      <div id="create-flow-main-kind" className="w-full min-w-0">
        <MultiSelect
          label={cs.mainKindMultiSelect.label}
          helperText={cs.mainKindMultiSelect.helperText}
          groupName={namedChipGroup(
            cs.mainKindMultiSelect.label,
            cs.mainKindMultiSelect.helperText,
          )}
          selectionMode="single"
          size="s"
          labelSize="m"
          options={mainKindOptions}
          onChipClick={handleMainKindClick}
          {...mainKindCustomHandlers}
          hasAddButton
          addButtonText={cs.mainKindMultiSelect.addButtonText}
          hasCompactAddButton
          addButtonAriaLabel={`${cs.mainKindMultiSelect.addButtonText}: ${cs.mainKindMultiSelect.label}`}
          errorMessage={showMainError ? cs.pickOneError : undefined}
        />
      </div>
      <MultiSelect
        label={cs.otherKindMultiSelect.label}
        groupName={cs.otherKindMultiSelect.label}
        size="s"
        labelSize="m"
        options={otherKindOptions}
        onChipClick={handleOtherKindClick}
        {...otherKindCustomHandlers}
        hasAddButton
        addButtonText={cs.otherKindMultiSelect.addButtonText}
        hasCompactAddButton
        addButtonAriaLabel={`${cs.otherKindMultiSelect.addButtonText}: ${cs.otherKindMultiSelect.label}`}
      />
      <MultiSelect
        label={cs.scaleMultiSelect.label}
        groupName={cs.scaleMultiSelect.label}
        size="s"
        labelSize="m"
        options={scaleOptions}
        onChipClick={handleScaleClick}
        hasAddButton={false}
      />
      <div id="create-flow-maturity" className="w-full min-w-0">
        <MultiSelect
          label={cs.maturityMultiSelect.label}
          helperText={cs.maturityMultiSelect.helperText}
          groupName={namedChipGroup(
            cs.maturityMultiSelect.label,
            cs.maturityMultiSelect.helperText,
          )}
          selectionMode="single"
          size="s"
          labelSize="m"
          options={maturityOptions}
          onChipClick={handleMaturityClick}
          hasAddButton={false}
          errorMessage={showMaturityError ? cs.pickOneError : undefined}
        />
      </div>
    </div>
  );

  return (
    <CreateFlowTwoColumnSelectShell
      errorHeight={errorHeight}
      header={
        <CreateFlowHeaderLockup
          title={cs.header.title}
          description={cs.header.description}
          justification="left"
          className="max-lg:!pt-0"
        />
      }
    >
      {multiSelectBlock}
    </CreateFlowTwoColumnSelectShell>
  );
}
