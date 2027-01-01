"use client";

import { useMemo } from "react";
import Create from "../../modals/Create";
import { useMessages, useTranslation } from "../../../contexts/MessagesContext";
import type { TemplateChipDetail } from "../../../../lib/create/templateReviewMapping";
import { methodFromTemplateTitle } from "../../../../lib/create/methodSlugFromTitle";
import {
  consensusLevelBody,
  formatConflictApplicableScopeForTextarea,
} from "../../../../lib/create/ruleSectionsFromMethodSelections";

export interface TemplateChipDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  detail: TemplateChipDetail | null;
}

/**
 * Figma: Overlay / Modal / Card, read only (26166:415465)
 *
 * Shows the card's own text from `messages/en/create/customRule/*.json`, never
 * the template `body` placeholder. A card with no text here says so.
 */
export function TemplateChipDetailModal({
  isOpen,
  onClose,
  detail,
}: TemplateChipDetailModalProps) {
  const { customRule } = useMessages().create;
  const t = useTranslation("create.templateReview.chipDetailModal");

  const resolved = useMemo(
    () => resolveChipContent(detail, customRule),
    [detail, customRule],
  );
  const isValue = detail?.groupKey === "coreValues";

  return (
    <Create
      isOpen={isOpen}
      onClose={onClose}
      title={resolved?.title ?? ""}
      description={resolved?.subtitle ?? ""}
      showBackButton={false}
      showNextButton
      onNext={onClose}
      nextButtonText={t("closeButton")}
      ariaLabel={resolved?.title || "Template entry details"}
    >
      {resolved?.parts ? (
        <dl className="flex flex-col gap-2">
          {resolved.parts.map(({ label, text }) => (
            <div
              key={label}
              className="flex flex-col gap-1 rounded-[var(--radius-300)] border border-[var(--color-border-default-secondary)] bg-[var(--color-surface-default-secondary)] p-3"
            >
              <dt className="text-medium-label text-[color:var(--color-content-default-primary)]">
                {label}
              </dt>
              <dd
                className={`whitespace-pre-line ${
                  isValue
                    ? "text-small-paragraph text-[color:var(--color-content-default-secondary)]"
                    : "text-medium-paragraph text-[color:var(--color-content-default-tertiary)]"
                }`}
              >
                {text}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-medium-paragraph text-[color:var(--color-content-default-secondary)]">
          {t("fallback.bodyLabel")}
        </p>
      )}
    </Create>
  );
}

type ResolvedChipContent = {
  title: string;
  subtitle: string;
  parts: { label: string; text: string }[] | null;
};

function resolveChipContent(
  detail: TemplateChipDetail | null,
  custom: ReturnType<typeof useMessages>["create"]["customRule"],
): ResolvedChipContent | null {
  if (!detail) return null;
  const title = detail.chipLabel;
  const noPreset = { title, subtitle: "", parts: null };
  if (!detail.groupKey) return noPreset;

  if (detail.groupKey === "coreValues") {
    const { values, retiredValues, detailModal } = custom.coreValues;
    const preset = findCoreValuePreset([...values, ...retiredValues], title);
    if (!preset) return noPreset;
    return {
      title,
      subtitle: "",
      parts: [
        { label: detailModal.meaningLabel, text: preset.meaning },
        { label: detailModal.signalsLabel, text: preset.signals },
      ],
    };
  }

  // A template that has not been seeded again still holds a card's old title.
  const { groupKey } = detail;
  const current = findMethodByLabel(custom[groupKey].methods, title);
  const method = current
    ? { deck: groupKey, id: current.id }
    : methodFromTemplateTitle(groupKey, title);
  const find = <T extends { id: string }>(methods: readonly T[]) =>
    methods.find(({ id }) => id === method?.id);

  switch (method?.deck) {
    case "communication": {
      const { methods, sectionHeadings: h } = custom.communication;
      const preset = find(methods);
      if (!preset) return noPreset;
      const s = preset.sections;
      return {
        title,
        subtitle: preset.supportText,
        parts: [
          { label: h.corePrinciple, text: s.corePrinciple },
          { label: h.logisticsAdmin, text: s.logisticsAdmin },
          { label: h.codeOfConduct, text: s.codeOfConduct },
        ],
      };
    }

    case "membership": {
      const { methods, sectionHeadings: h } = custom.membership;
      const preset = find(methods);
      if (!preset) return noPreset;
      const s = preset.sections;
      return {
        title,
        subtitle: preset.supportText,
        parts: [
          { label: h.eligibility, text: s.eligibility },
          { label: h.joiningProcess, text: s.joiningProcess },
          { label: h.expectations, text: s.expectations },
        ],
      };
    }

    case "decisionApproaches": {
      const {
        methods,
        sectionHeadings: h,
        consensusLevelDisplay,
      } = custom.decisionApproaches;
      const preset = find(methods);
      if (!preset) return noPreset;
      const s = preset.sections;
      const { noSetShare, supermajorityShare } = consensusLevelDisplay;
      const level =
        s.consensusLevel === 0 && preset.id !== "lazy-consensus"
          ? noSetShare
          : (consensusLevelBody(
              s.consensusLevel,
              supermajorityShare,
              preset.id,
            ) ?? "");
      return {
        title,
        subtitle: preset.supportText,
        parts: [
          { label: h.corePrinciple, text: s.corePrinciple },
          {
            label: h.applicableScope,
            text: (detail.decisionScopes ?? s.applicableScope).join(", "),
          },
          { label: h.consensusLevel, text: level },
          { label: h.stepByStepInstructions, text: s.stepByStepInstructions },
          { label: h.objectionsDeadlocks, text: s.objectionsDeadlocks },
        ],
      };
    }

    case "conflictManagement": {
      const { methods, sectionHeadings: h } = custom.conflictManagement;
      const preset = find(methods);
      if (!preset) return noPreset;
      const s = preset.sections;
      return {
        title,
        subtitle: preset.supportText,
        parts: [
          { label: h.corePrinciple, text: s.corePrinciple },
          {
            label: h.applicableScope,
            text: formatConflictApplicableScopeForTextarea(
              [],
              s.applicableScope,
            ),
          },
          { label: h.processProtocol, text: s.processProtocol },
          { label: h.restorationFallbacks, text: s.restorationFallbacks },
        ],
      };
    }

    default:
      return noPreset;
  }
}

/** Case-insensitive, trim-tolerant method lookup by `label`. */
function findMethodByLabel(
  methods: readonly { id: string; label: string }[],
  label: string,
) {
  const normalized = label.trim().toLowerCase();
  return methods.find((m) => m.label.trim().toLowerCase() === normalized);
}

type CoreValuePreset = { label: string; meaning: string; signals: string };

function findCoreValuePreset(
  values: readonly unknown[],
  label: string,
): CoreValuePreset | undefined {
  const normalized = label.trim().toLowerCase();
  for (const v of values) {
    if (
      v &&
      typeof v === "object" &&
      "label" in v &&
      typeof (v as CoreValuePreset).label === "string" &&
      (v as CoreValuePreset).label.trim().toLowerCase() === normalized
    ) {
      const preset = v as Partial<CoreValuePreset>;
      return {
        label: preset.label ?? label,
        meaning: preset.meaning ?? "",
        signals: preset.signals ?? "",
      };
    }
  }
  return undefined;
}
