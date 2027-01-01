"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import TextInput from "../../../../components/controls/TextInput";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { PlaceChoices } from "../../components/PlaceChoices";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { usePlaceField } from "../../hooks/usePlaceField";
import type { SearchPlaces } from "../../hooks/usePlaceSearch";
import { CREATE_FLOW_TEXT_STEP_FORM_ID } from "../../utils/createFlowPaths";
import { readAnonymousCreateFlowStateUntracked } from "../../utils/anonymousDraftStorage";
import type { PlaceAnswer } from "../../utils/placeAnswer";

interface CommunityPlaceScreenProps {
  answer: PlaceAnswer;
  onAnswerChange: (_answer: PlaceAnswer) => void;
  /** Must be the same function on every render. */
  searchPlaces: SearchPlaces;
  /** Opened from the community card, where the main button says Confirm. */
  fromCard?: boolean;
}

/**
 * Create Community: where the community is based.
 * Figma: "Create Community / Place" (29055:631946)
 */
export function CommunityPlaceScreen({
  answer,
  onAnswerChange,
  searchPlaces,
  fromCard = false,
}: CommunityPlaceScreenProps) {
  const copy = useMessages().create.community.communityPlace;
  const { markCreateFlowInteraction } = useCreateFlow();
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const fieldRef = useRef<HTMLInputElement>(null);
  const change = (next: PlaceAnswer) => {
    markCreateFlowInteraction();
    onAnswerChange(next);
  };
  const { input, choices } = usePlaceField({
    answer,
    onChange: change,
    searchPlaces,
    words: fromCard
      ? { notPicked: copy.notPickedFromCard, tooShort: copy.tooShortFromCard }
      : { notPicked: copy.notPicked, tooShort: copy.tooShort },
    onEnter: (field) => field.form?.requestSubmit(),
  });

  // Text typed before the page's scripts arrive fires no `onChange`, and the
  // next render empties the box. A plain effect can run after that render.
  useLayoutEffect(() => {
    const words = fieldRef.current?.value;
    if (!words || words === answer.words) return;
    // A browser may put the text back itself on a reload. That is no edit.
    const stored = readAnonymousCreateFlowStateUntracked();
    if (words !== stored.communityLocation) change({ words, picked: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only as the step becomes ready
  }, []);

  return (
    <CreateFlowStepShell titleStart="centered">
      <div className="page-measure flex flex-col gap-[var(--space-200)] md:gap-[30px]">
        <CreateFlowHeaderLockup
          titleId={titleId}
          title={copy.title}
          description={
            <p id={descriptionId} className="measure-medium">
              {copy.description}
            </p>
          }
          justification="left"
          className="!py-0"
        />
        <div>
          <TextInput
            {...input}
            ref={fieldRef}
            form={CREATE_FLOW_TEXT_STEP_FORM_ID}
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            placeholder={copy.placeholder}
            autoFocus
          />
          {/* No height while the shell looks for the middle, or the step would be
              centered around them. In a short window the page scrolls, and
              without a height after that they would lie over the footer. */}
          <div className="relative h-0 not-tall:in-data-held:h-auto">
            <div className="pt-[var(--space-200)] md:pt-[var(--space-300)] tall:pb-[var(--space-600)]">
              <PlaceChoices
                {...choices}
                failedMessage={
                  fromCard ? copy.searchFailedFromCard : copy.searchFailed
                }
              />
            </div>
          </div>
        </div>
      </div>
    </CreateFlowStepShell>
  );
}
