import { emailAddressSchema } from "../../emailAddress";
import {
  WORKSHOP_HONEYPOT_FIELD,
  WORKSHOP_STARTED_AT_FIELD,
  checkWorkshopFormValues,
  readWorkshopFormValues,
  type WorkshopFieldErrors,
  type WorkshopFormValues,
} from "../../workshopSignup";

export interface ParsedWorkshopSignup {
  values: WorkshopFormValues;
  fieldErrors: WorkshopFieldErrors;
  honeypot: string;
  startedAt: number | null;
}

export function parseWorkshopSignupPayload(raw: unknown): ParsedWorkshopSignup {
  const record =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const values = readWorkshopFormValues(record);

  const startedRaw = record[WORKSHOP_STARTED_AT_FIELD];
  const startedAt =
    typeof startedRaw === "number"
      ? startedRaw
      : typeof startedRaw === "string" && startedRaw.trim().length > 0
        ? Number(startedRaw)
        : null;

  const honeypot = record[WORKSHOP_HONEYPOT_FIELD];

  // Here and not in checkWorkshopFormValues(), which every page with the form
  // loads: it would bring zod along.
  const fieldErrors = checkWorkshopFormValues(values);
  if (
    !fieldErrors.email &&
    !emailAddressSchema.safeParse(values.email).success
  ) {
    fieldErrors.email = "invalid";
  }

  return {
    values,
    fieldErrors,
    honeypot: typeof honeypot === "string" ? honeypot.trim() : "",
    startedAt: startedAt !== null && Number.isFinite(startedAt) ? startedAt : null,
  };
}

export function workshopSignupFromFormData(formData: FormData): ParsedWorkshopSignup {
  return parseWorkshopSignupPayload({
    challenges: formData.getAll("challenges"),
    challengeOther: formData.get("challengeOther"),
    unspokenQuestion: formData.get("unspokenQuestion"),
    organizationName: formData.get("organizationName"),
    organizationKind: formData.get("organizationKind"),
    memberCount: formData.get("memberCount"),
    contactName: formData.get("contactName"),
    email: formData.get("email"),
    role: formData.get("role"),
    sourcePage: formData.get("sourcePage"),
    sourceUrl: formData.get("sourceUrl"),
    [WORKSHOP_STARTED_AT_FIELD]: formData.get(WORKSHOP_STARTED_AT_FIELD),
    [WORKSHOP_HONEYPOT_FIELD]: formData.get(WORKSHOP_HONEYPOT_FIELD),
  });
}
