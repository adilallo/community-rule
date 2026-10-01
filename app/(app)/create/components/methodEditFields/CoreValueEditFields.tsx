"use client";

/**
 * Controlled meaning/signals field set for a core-value chip. Rendered both
 * by `core-values` (custom-rule selection step) and `final-review` (chip
 * edit modal). Holds no state — the parent owns the draft and decides when
 * to persist (`updateState`) or discard.
 */

import { memo, useCallback } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import ModalTextAreaField from "../ModalTextAreaField";
import type { CoreValueDetailEntry } from "../../types";

export interface CoreValueEditFieldsProps {
  value: CoreValueDetailEntry;
  onChange: (_next: CoreValueDetailEntry) => void;
  /** Disable meaning/signals. Facet and final-review callers omit this so fields stay editable on open. */
  readOnly?: boolean;
  /** Catalog copy inserted by Generate draft. */
  generateDraft?: CoreValueDetailEntry;
}

function CoreValueEditFieldsComponent({
  value,
  onChange,
  readOnly = false,
  generateDraft,
}: CoreValueEditFieldsProps) {
  const m = useMessages();
  const t = m.create.customRule.coreValues.detailModal;
  const draftField = m.create.draftField;

  const patch = useCallback(
    <K extends keyof CoreValueDetailEntry>(
      key: K,
      next: CoreValueDetailEntry[K],
    ) => {
      onChange({ ...value, [key]: next });
    },
    [value, onChange],
  );

  return (
    <div className="flex flex-col gap-[var(--measures-spacing-600,24px)] pb-2">
      <ModalTextAreaField
        label={t.meaningLabel}
        value={value.meaning}
        onChange={(v) => patch("meaning", v)}
        rows={4}
        disabled={readOnly}
        placeholder={draftField.placeholder}
        generateDraftText={generateDraft?.meaning}
        generateDraftLabel={draftField.generateDraft}
        generateDraftHint={draftField.generateDraftHint}
      />
      <ModalTextAreaField
        label={t.signalsLabel}
        value={value.signals}
        onChange={(v) => patch("signals", v)}
        rows={4}
        disabled={readOnly}
        placeholder={draftField.placeholder}
        generateDraftText={generateDraft?.signals}
        generateDraftLabel={draftField.generateDraft}
        generateDraftHint={draftField.generateDraftHint}
      />
    </div>
  );
}

CoreValueEditFieldsComponent.displayName = "CoreValueEditFields";

export default memo(CoreValueEditFieldsComponent);
