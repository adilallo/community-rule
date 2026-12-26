"use client";

/**
 * Figma: "Section / Ask Organizer" (17487-12261)
 */
import { memo, useCallback, useState } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { useAnalytics } from "../../../hooks";
import AskOrganizerInquiryModal from "../../modals/AskOrganizerInquiry";
import AskOrganizerView from "./AskOrganizer.view";
import type { AskOrganizerProps } from "./AskOrganizer.types";

const AskOrganizerContainer = memo<AskOrganizerProps>(
  ({
    title,
    subtitle,
    description,
    buttonText,
    className = "",
    buttonClassName = "",
    palette = "default",
    onContactClick,
  }) => {
    const t = useTranslation();
    const defaultButtonText = buttonText ?? t("askOrganizer.buttonText");
    const ctaAriaLabel = t("askOrganizer.ariaLabel");
    const { trackEvent, trackCustomEvent } = useAnalytics();
    const [inquiryOpen, setInquiryOpen] = useState(false);

    // The names analytics has recorded since launch.
    const trackedVariant = palette === "inverse" ? "inverse" : "centered";

    const labelledBy = title ? "ask-organizer-headline" : undefined;

    const handleContactClick = useCallback(
      (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        trackEvent({
          event: "contact_button_click",
          category: "engagement",
          label: "ask_organizer",
          component: "AskOrganizer",
          variant: trackedVariant,
        });

        trackCustomEvent(
          "contact_button_click",
          {
            component: "AskOrganizer",
            variant: trackedVariant,
            buttonText: defaultButtonText,
            buttonHref: "modal",
          },
          onContactClick as
            | ((_data: Record<string, unknown>) => void)
            | undefined,
        );

        setInquiryOpen(true);
      },
      [
        defaultButtonText,
        onContactClick,
        trackedVariant,
        trackCustomEvent,
        trackEvent,
      ],
    );

    const closeInquiry = useCallback(() => {
      setInquiryOpen(false);
    }, []);

    return (
      <>
        <AskOrganizerView
          title={title}
          subtitle={subtitle}
          description={description}
          buttonText={defaultButtonText}
          ctaAriaLabel={ctaAriaLabel}
          className={className}
          buttonClassName={buttonClassName}
          palette={palette}
          labelledBy={labelledBy}
          onContactClick={handleContactClick}
        />
        <AskOrganizerInquiryModal isOpen={inquiryOpen} onClose={closeInquiry} />
      </>
    );
  },
);

AskOrganizerContainer.displayName = "AskOrganizer";

export default AskOrganizerContainer;
