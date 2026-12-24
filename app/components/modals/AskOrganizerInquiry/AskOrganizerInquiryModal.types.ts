export interface AskOrganizerInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface AskOrganizerInquiryModalCopy {
  title: string;
  description: string;
  emailLabel: string;
  emailPlaceholder: string;
  emailInvalid: string;
  emailMissingAt: string;
  questionLabel: string;
  questionPlaceholder: string;
  questionTooShort: string;
  submitButton: string;
  closeAfterSuccess: string;
  successTitle: string;
  successDescription: string;
  sendFailedTitle: string;
  sendFailedDescription: string;
  ariaDialog: string;
  honeypotLabel: string;
  backToHome: string;
}

export interface AskOrganizerInquiryModalViewProps
  extends AskOrganizerInquiryModalProps {
  copy: AskOrganizerInquiryModalCopy;
  email: string;
  message: string;
  honeypot: string;
  submitting: boolean;
  success: boolean;
  sendFailed: boolean;
  emailError: boolean;
  questionError: boolean;
  onEmailChange: (_v: string) => void;
  onMessageChange: (_v: string) => void;
  onHoneypotChange: (_v: string) => void;
  onSubmit: (_e: import("react").FormEvent<HTMLFormElement>) => void;
  onDismissFailed: () => void;
}
