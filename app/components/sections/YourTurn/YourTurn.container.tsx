"use client";

/**
 * Figma: "Section / Your Turn" (24239:1397)
 */

import { memo, useState } from "react";
import { useEnabledPages } from "../../../contexts/EnabledPagesContext";
import { useMessages } from "../../../contexts/MessagesContext";
import { useCreateRuleLink } from "../../../hooks";
import AskOrganizerInquiryModal from "../../modals/AskOrganizerInquiry";
import YourTurnView from "./YourTurn.view";

const YourTurnContainer = memo(() => {
  const copy = useMessages().pages.about.yourTurn;
  const { kit } = useEnabledPages();
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const { createRuleLink, draftQuestion } = useCreateRuleLink();

  return (
    <>
      <YourTurnView
        heading={copy.heading}
        body={kit ? copy.body : copy.bodyWithoutKit}
        createRule={copy.createRule}
        facilitator={copy.facilitator}
        facilitatorHref={copy.facilitatorHref}
        questionsLead={copy.questionsLead}
        faq={copy.faq}
        faqHref={copy.faqHref}
        or={copy.or}
        askOrganizer={copy.askOrganizer}
        artAlt={copy.art.alt}
        artCrossedOut={copy.art.crossedOut}
        artAnswer={copy.art.answer}
        createRuleLink={createRuleLink}
        onAskOrganizer={() => setInquiryOpen(true)}
      />
      <AskOrganizerInquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
      />
      {draftQuestion}
    </>
  );
});

YourTurnContainer.displayName = "YourTurn";

export default YourTurnContainer;
