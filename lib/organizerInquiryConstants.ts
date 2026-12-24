/**
 * Shared between client (form JSON) and server (Zod + honeypot check).
 * Ask an organizer.
 */
export const ORGANIZER_INQUIRY_HONEYPOT_FIELD = "company" as const;

/** After trimming. */
export const ORGANIZER_INQUIRY_EMAIL_MAX = 254;
export const ORGANIZER_INQUIRY_MESSAGE_MIN = 10;
export const ORGANIZER_INQUIRY_MESSAGE_MAX = 10_000;

export const ASK_ORGANIZER_INQUIRY_FORM_ID = "ask-organizer-inquiry-form" as const;
