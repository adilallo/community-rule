"use client";

/**
 * Figma: "A4b" part views (25489:80567). One of a deck's own sections, open:
 * its text, its scope or its consensus level.
 */

import { useState } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import { withDecisionApproachKeyResourceScopes } from "../../../../../lib/create/decisionApproachKeyResources";
import {
  decisionApproachPresetFor,
  writerNotesFor,
} from "../../../../../lib/create/finalReviewChipPresets";
import {
  hasLibraryWords,
  methodCardConsensusLevel,
  methodCardPartHasWords,
  type MethodCardDetails,
  type MethodCardWorkingCopy,
} from "../../../../../lib/create/methodCardWorkingCopy";
import { isCatalogMethodCardId } from "../../../../../lib/create/customRuleFacets";
import { silenceCountsAsYes } from "../../../../../lib/create/ruleSectionsFromMethodSelections";
import ApplicableScopeField from "../ApplicableScopeField";
import ConsensusLevelPicker from "../ConsensusLevelPicker";
import { MethodCardTextField } from "./MethodCardTextField";
import type { ChangeMethodCard } from "./MethodCardEditor.types";

type OwnPartProps = {
  copy: MethodCardWorkingCopy;
  opened: MethodCardWorkingCopy;
  partId: string;
  onChange: ChangeMethodCard;
  onConsensusLevel: (_level: number) => void;
};

type ScopeDetails = Extract<
  MethodCardDetails,
  { selectedApplicableScope: string[] }
>;

type FieldWords = { label: string; tip?: string; note?: string };

function changeScope(
  onChange: ChangeMethodCard,
  change: (_details: ScopeDetails) => Partial<ScopeDetails>,
) {
  onChange((copy) =>
    "selectedApplicableScope" in copy.details
      ? {
          ...copy,
          details: { ...copy.details, ...change(copy.details) },
        }
      : copy,
  );
}

function DecisionScopePart({
  details,
  opened,
  label,
  tip,
  note,
  onChange,
}: FieldWords & {
  details: ScopeDetails;
  opened: MethodCardWorkingCopy;
  onChange: ChangeMethodCard;
}) {
  const t = useMessages().create.customRule.decisionApproaches;
  // A scope that is unticked here stays on offer until the card closes.
  const [atStart] = useState(() => [
    ...decisionApproachPresetFor(opened.cardId).applicableScope,
    ...("selectedApplicableScope" in opened.details
      ? opened.details.selectedApplicableScope
      : []),
    ...details.selectedApplicableScope,
  ]);
  return (
    <ApplicableScopeField
      label={label}
      tip={tip}
      note={note}
      size="m"
      addLabel={t.scopeAddButtonLabel}
      scopes={withDecisionApproachKeyResourceScopes([
        ...atStart,
        ...details.applicableScope,
      ])}
      selectedScopes={details.selectedApplicableScope}
      onToggleScope={(scope) =>
        changeScope(onChange, ({ selectedApplicableScope: ticked }) => ({
          selectedApplicableScope: ticked.includes(scope)
            ? ticked.filter((item) => item !== scope)
            : [...ticked, scope],
        }))
      }
      onAddScope={(scope) =>
        changeScope(onChange, (current) => ({
          applicableScope: [...current.applicableScope, scope],
          selectedApplicableScope: [...current.selectedApplicableScope, scope],
        }))
      }
    />
  );
}

/** One scope on each line, as the finished Rule prints them. The lines are kept as typed while the part is open. */
function ConflictScopePart({
  details,
  label,
  tip,
  note,
  onChange,
}: FieldWords & { details: ScopeDetails; onChange: ChangeMethodCard }) {
  const t = useMessages().create.customRule.conflictManagement;
  const [text, setText] = useState(() =>
    (details.selectedApplicableScope.length > 0
      ? details.selectedApplicableScope
      : details.applicableScope
    ).join("\n"),
  );
  return (
    <MethodCardTextField
      label={label}
      tip={tip}
      note={note}
      value={text}
      placeholder={t.applicableScopePlaceholder}
      onChange={(next) => {
        setText(next);
        const scopes = next
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        changeScope(onChange, () => ({
          applicableScope: scopes,
          selectedApplicableScope: scopes,
        }));
      }}
    />
  );
}

export function MethodCardOwnPart({
  copy,
  opened,
  partId,
  onChange,
  onConsensusLevel,
}: OwnPartProps) {
  const { customRule: m, draftField } = useMessages().create;
  const words = m.cardDialog;
  const { group, cardId, details } = copy;
  const hasDraft = isCatalogMethodCardId(cardId);
  const field: FieldWords = {
    label: (words.questions[group] as Record<string, string>)[partId] ?? partId,
    tip: (m.partHelp[group] as Record<string, string>)[partId],
    note:
      hasDraft && methodCardPartHasWords(copy, partId)
        ? hasLibraryWords(copy, partId)
          ? draftField.firstDraft
          : draftField.communityWords
        : undefined,
  };

  if (partId === "consensusLevel") {
    const isLazy = silenceCountsAsYes(cardId);
    const method = m.decisionApproaches.methods.find(({ id }) => id === cardId);
    return (
      <ConsensusLevelPicker
        level={methodCardConsensusLevel(copy) ?? 0}
        onChange={onConsensusLevel}
        canBeEmpty={
          !isLazy &&
          ((methodCardConsensusLevel(opened) ?? 0) <= 50 ||
            decisionApproachPresetFor(cardId).consensusLevel === 0)
        }
        silenceCountsAsYes={isLazy}
        unit={method && "levelUnit" in method ? method.levelUnit : undefined}
      />
    );
  }
  if (partId === "applicableScope" && "selectedApplicableScope" in details) {
    return group === "conflictManagement" ? (
      <ConflictScopePart {...field} details={details} onChange={onChange} />
    ) : (
      <DecisionScopePart
        {...field}
        details={details}
        opened={opened}
        onChange={onChange}
      />
    );
  }

  const value = (details as unknown as Record<string, string>)[partId] ?? "";
  return (
    <MethodCardTextField
      {...field}
      value={value}
      placeholder={words.textPlaceholder}
      onChange={(next) =>
        onChange((current) => ({
          ...current,
          details: { ...current.details, [partId]: next } as MethodCardDetails,
        }))
      }
      writerNote={writerNotesFor(group, cardId)?.[partId]}
    />
  );
}
MethodCardOwnPart.displayName = "MethodCardOwnPart";
