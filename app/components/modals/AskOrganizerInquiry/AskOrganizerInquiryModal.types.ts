export interface AskOrganizerInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface AskOrganizerInquiryModalCopy {
  title: string;
  description: string;
  emergencyHint: string;
  emailLabel: string;
  emailPlaceholder: string;
  questionLabel: string;
  questionPlaceholder: string;
  submitButton: string;
  submitting: string;
  closeAfterSuccess: string;
  successTitle: string;
  successDescription: string;
  sendFailed: string;
  ariaDialog: string;
  honeypotLabel: string;
}

export interface AskOrganizerInquiryModalViewProps
  extends AskOrganizerInquiryModalProps {
  copy: AskOrganizerInquiryModalCopy;
  email: string;
  message: string;
  honeypot: string;
  isEmpty: boolean;
  submitting: boolean;
  success: boolean;
  sendFailed: boolean;
  emailError: string | null;
  questionError: string | null;
  formRef: import("react").RefObject<HTMLFormElement | null>;
  onEmailChange: (_v: string) => void;
  onMessageChange: (_v: string) => void;
  onHoneypotChange: (_v: string) => void;
  onSubmit: (_e: import("react").FormEvent<HTMLFormElement>) => void;
}
