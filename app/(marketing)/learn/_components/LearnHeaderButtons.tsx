"use client";

import { useCallback, useState } from "react";
import Button from "../../../components/buttons/Button";
import AskOrganizerInquiryModal from "../../../components/modals/AskOrganizerInquiry";

type LearnHeaderButtonsProps = {
  guideText: string;
  guideHref: string;
  askText: string;
};

/**
 * Figma: "Phone / Learn" (25359:66947), "Learn buttons". The wider Learn
 * frames have no buttons in the header.
 */
export default function LearnHeaderButtons({
  guideText,
  guideHref,
  askText,
}: LearnHeaderButtonsProps) {
  const [open, setOpen] = useState(false);
  const openInquiry = useCallback(() => setOpen(true), []);
  const closeInquiry = useCallback(() => setOpen(false), []);

  return (
    <>
      <div className="flex flex-wrap justify-center gap-[var(--space-300)] md:hidden">
        <Button href={guideHref} size="large">
          {guideText}
        </Button>
        <Button buttonType="outline" size="large" onClick={openInquiry}>
          {askText}
        </Button>
      </div>
      <AskOrganizerInquiryModal isOpen={open} onClose={closeInquiry} />
    </>
  );
}
