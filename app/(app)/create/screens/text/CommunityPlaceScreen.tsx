"use client";

import { useId } from "react";
import { useMessages } from "../../../../contexts/MessagesContext";
import TextInput from "../../../../components/controls/TextInput";
import { CreateFlowHeaderLockup } from "../../components/CreateFlowHeaderLockup";
import { CreateFlowStepShell } from "../../components/CreateFlowStepShell";
import { PlaceChoices } from "../../components/PlaceChoices";
import { useCreateFlow } from "../../context/CreateFlowContext";
import { usePlaceField } from "../../hooks/usePlaceField";
import type { SearchPlaces } from "../../hooks/usePlaceSearch";
import { CREATE_FLOW_TEXT_STEP_FORM_ID } from "../../utils/createFlowPaths";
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
  const { input, choices } = usePlaceField({
    answer,
    onChange: (next) => {
      markCreateFlowInteraction();
      onAnswerChange(next);
    },
    searchPlaces,
    words: fromCard
      ? { notPicked: copy.notPickedFromCard, tooShort: copy.tooShortFromCard }
      : { notPicked: copy.notPicked, tooShort: copy.tooShort },
    onEnter: (field) => field.form?.requestSubmit(),
  });

  return (
    <CreateFlowStepShell
      centered
      below={
        <div className="page-measure pt-[var(--space-200)] md:pt-[var(--space-300)]">
          <PlaceChoices
            {...choices}
            failedMessage={
              fromCard ? copy.searchFailedFromCard : copy.searchFailed
            }
          />
        </div>
      }
    >
      {/* The frames leave 6 more under the field than over the title from 640 up. */}
      <div className="page-measure flex flex-col gap-[var(--space-200)] md:gap-[30px] md:pb-[6px]">
        <CreateFlowHeaderLockup
          titleId={titleId}
          title={copy.title}
          description={
            <p id={descriptionId} className="measure-medium md:measure-large">
              {copy.description}
            </p>
          }
          justification="left"
          className="!py-0"
        />
        <TextInput
          {...input}
          form={CREATE_FLOW_TEXT_STEP_FORM_ID}
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          placeholder={copy.placeholder}
          autoFocus
        />
      </div>
    </CreateFlowStepShell>
  );
}
