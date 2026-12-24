import { z } from "zod";
import {
  ORGANIZER_INQUIRY_EMAIL_MAX,
  ORGANIZER_INQUIRY_HONEYPOT_FIELD,
  ORGANIZER_INQUIRY_MESSAGE_MAX,
  ORGANIZER_INQUIRY_MESSAGE_MIN,
} from "../../organizerInquiryConstants";

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(ORGANIZER_INQUIRY_EMAIL_MAX)
  .transform((s) => s.toLowerCase())
  .pipe(z.string().email("Enter a valid email address"));

const messageSchema = z
  .string()
  .trim()
  .min(ORGANIZER_INQUIRY_MESSAGE_MIN, "Please enter at least 10 characters")
  .max(ORGANIZER_INQUIRY_MESSAGE_MAX, "Message is too long");

/** Optional honeypot; non-empty after trim indicates a bot. */
const honeypotSchema = z
  .union([z.string(), z.undefined()])
  .optional()
  .transform((v) => (typeof v === "string" ? v.trim() : ""));

export const organizerInquiryBodySchema = z.object({
  email: emailSchema,
  message: messageSchema,
  [ORGANIZER_INQUIRY_HONEYPOT_FIELD]: honeypotSchema,
});

export type OrganizerInquiryBody = z.infer<typeof organizerInquiryBodySchema>;
