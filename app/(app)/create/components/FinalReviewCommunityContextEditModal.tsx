"use client";

/**
 * Edit published rule: community description with the same 200-char limit as
 * {@link CreateFlowScreenView} `community-context` step.
 */

import { useEffect, useRef, useState } from "react";
import { useAskBeforeClosing } from "../../../hooks/useAskBeforeClosing";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
import Create from "../../../components/modals/Create";
import TextArea from "../../../components/controls/TextArea";
import { useTranslation } from "../../../contexts/MessagesContext";

/** Matches `community-context` step and `createFlowSchemas` communityContext.max(200). */
export const COMMUNITY_CONTEXT_FIELD_MAX_LENGTH = 200;

export interface FinalReviewCommunityContextEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Current `communityContext` (trimmed for display; draft seeds from raw state in parent). */
  initialValue: string;
  onSave: (_value: string) => void;
}

export function FinalReviewCommunityContextEditModal({
  isOpen,
  onClose,
  initialValue,
  onSave,
}: FinalReviewCommunityContextEditModalProps) {
  const tModal = useTranslation(
    "create.reviewAndComplete.finalReview.communityContextEditModal",
  );
  const tField = useTranslation("create.community.communityContext");
  const tSave = useTranslation(
    "create.reviewAndComplete.finalReview.chipEditModal",
  );

  const [draft, setDraft] = useState("");
  const [initial, setInitial] = useState("");
  const seededOpenRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      seededOpenRef.current = false;
      return;
    }
    if (seededOpenRef.current) return;
    seededOpenRef.current = true;
    const seed = initialValue;
    setDraft(seed);
    setInitial(seed);
  }, [isOpen, initialValue]);

  const isDirty = draft !== initial;

  useBeforeUnloadGuard(isOpen && isDirty);

  const { requestClose, confirmDialog } = useAskBeforeClosing(
    isDirty,
    onClose,
  );

  const characterHint = tField("characterCountTemplate")
    .replace("{current}", String(draft.length))
    .replace("{max}", String(COMMUNITY_CONTEXT_FIELD_MAX_LENGTH));

  const handleSave = () => {
    const trimmed = draft.trimEnd();
    const capped = trimmed.slice(0, COMMUNITY_CONTEXT_FIELD_MAX_LENGTH);
    onSave(capped);
    onClose();
  };

  return (
    <>
      <Create
        isOpen={isOpen}
        onClose={requestClose}
        title={tModal("title")}
        description={tModal("description")}
        showBackButton={false}
        changed={isDirty}
        onCancel={requestClose}
        nextButtonText={tSave("saveButton")}
        onNext={handleSave}
        ariaLabel={tModal("title")}
      >
        <TextArea
          label={tModal("title")}
          placeholder={tField("placeholder")}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
          }}
          hasFormHeader={false}
          hasHelpIcon={false}
          textHint={characterHint}
          maxLength={COMMUNITY_CONTEXT_FIELD_MAX_LENGTH}
        />
      </Create>
      {confirmDialog}
    </>
  );
}
