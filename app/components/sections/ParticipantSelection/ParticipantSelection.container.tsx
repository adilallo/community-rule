"use client";

/**
 * Figma: "Section / Participant Selection" (24227:30762)
 */

import { memo } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import ParticipantSelectionView from "./ParticipantSelection.view";

const ParticipantSelectionContainer = memo(() => {
  const copy = useMessages().pages.about.participantSelection;
  return <ParticipantSelectionView {...copy} />;
});

ParticipantSelectionContainer.displayName = "ParticipantSelection";

export default ParticipantSelectionContainer;
