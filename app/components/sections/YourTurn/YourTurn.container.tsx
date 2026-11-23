"use client";

/**
 * Figma: "Section / Your Turn" (24239:1397)
 */

import { memo, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useMessages } from "../../../contexts/MessagesContext";
import { createRuleEntryPath } from "../../../(app)/create/utils/createRuleEntry";
import AskOrganizerInquiryModal from "../../modals/AskOrganizerInquiry";
import YourTurnView from "./YourTurn.view";

const YourTurnContainer = memo(() => {
  const router = useRouter();
  const copy = useMessages().pages.about.yourTurn;
  const [inquiryOpen, setInquiryOpen] = useState(false);

  const onCreateRule = useCallback(() => {
    router.push(createRuleEntryPath());
  }, [router]);

  return (
    <>
      <YourTurnView
        heading={copy.heading}
        body={copy.body}
        createRule={copy.createRule}
        facilitator={copy.facilitator}
        facilitatorHref={copy.facilitatorHref}
        questionsLead={copy.questionsLead}
        faq={copy.faq}
        faqHref={copy.faqHref}
        or={copy.or}
        askOrganizer={copy.askOrganizer}
        illustrationCaption={copy.illustrationCaption}
        onCreateRule={onCreateRule}
        onAskOrganizer={() => setInquiryOpen(true)}
      />
      <AskOrganizerInquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
      />
    </>
  );
});

YourTurnContainer.displayName = "YourTurn";

export default YourTurnContainer;
