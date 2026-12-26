"use client";

import { useCallback, useState } from "react";
import AskOrganizerInquiryModal from "../../components/modals/AskOrganizerInquiry";

type LegalAskOrganizerLinkProps = {
  label: string;
  className: string;
};

/** Inline control that opens the Ask an organizer dialog. */
export default function LegalAskOrganizerLink({
  label,
  className,
}: LegalAskOrganizerLinkProps) {
  const [open, setOpen] = useState(false);
  const openInquiry = useCallback(() => setOpen(true), []);
  const closeInquiry = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        className={`cursor-pointer border-none bg-transparent p-0 font-[inherit] text-[inherit] ${className}`}
        onClick={openInquiry}
      >
        {label}
      </button>
      <AskOrganizerInquiryModal isOpen={open} onClose={closeInquiry} />
    </>
  );
}
