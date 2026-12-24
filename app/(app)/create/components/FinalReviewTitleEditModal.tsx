"use client";

/**
 * Edit published rule: community name with the same 48-char limit as
 * {@link CreateFlowTextFieldScreen} `community-name` step.
 */

import { useEffect, useRef, useState } from "react";
import Create from "../../../components/modals/Create";
import TextInput from "../../../components/controls/TextInput";
import { useTranslation } from "../../../contexts/MessagesContext";
import { useAskBeforeClosing } from "../../../hooks/useAskBeforeClosing";

/** Matches `community-name` step (`CreateFlowTextFieldScreen` `maxLength={48}`). */
export const COMMUNITY_TITLE_FIELD_MAX_LENGTH = 48;

export interface FinalReviewTitleEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialValue: string;
  onSave: (_value: string) => void;
}

export function FinalReviewTitleEditModal({
  isOpen,
  onClose,
  initialValue,
  onSave,
}: FinalReviewTitleEditModalProps) {
  const tModal = useTranslation(
    "create.reviewAndComplete.finalReview.titleEditModal",
  );
  const tField = useTranslation("create.community.communityName");
  const tSave = useTranslation(
    "create.reviewAndComplete.finalReview.chipEditModal",
  );

  const [draft, setDraft] = useState("");
  const [attempted, setAttempted] = useState(false);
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
    setAttempted(false);
    setInitial(seed);
  }, [isOpen, initialValue]);

  const isDirty = draft !== initial;

  const trimmedDraft = draft.trim();
  const nameMissing = attempted && trimmedDraft.length === 0;
  const { requestClose, confirmDialog } = useAskBeforeClosing(isDirty, onClose);

  const characterHint = tField("characterCountTemplate")
    .replace("{current}", String(draft.length))
    .replace("{max}", String(COMMUNITY_TITLE_FIELD_MAX_LENGTH));

  const handleSave = () => {
    setAttempted(true);
    if (trimmedDraft.length === 0) return;
    const capped = trimmedDraft.slice(0, COMMUNITY_TITLE_FIELD_MAX_LENGTH);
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
        <TextInput
          type="text"
          label={tModal("title")}
          placeholder={tField("placeholder")}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
          }}
          inputSize="medium"
          hasFormHeader={false}
          hasHelpIcon={false}
          textHint={nameMissing ? tModal("nameRequired") : characterHint}
          error={nameMissing}
          maxLength={COMMUNITY_TITLE_FIELD_MAX_LENGTH}
          required
        />
      </Create>
      {confirmDialog}
    </>
  );
}
