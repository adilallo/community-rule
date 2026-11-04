import type { FormEvent } from "react";
import type {
  WorkshopFieldErrors,
  WorkshopFormValues,
} from "../../../../lib/workshopSignup";

export type WorkshopSignupStatus =
  | "idle"
  | "sending"
  | "sent"
  | "invalid"
  | "failed"
  | "rate_limited";

export interface WorkshopSignupProps {
  className?: string;
  issuedAt: number;
  schedulingUrl?: string;
  sourceUrl?: string;
  initialStatus?: Exclude<WorkshopSignupStatus, "sending">;
  initialLarge?: boolean;
  initialValues?: WorkshopFormValues;
  initialFieldErrors?: WorkshopFieldErrors;
}

export interface WorkshopSignupViewProps {
  className: string;
  issuedAt: number;
  schedulingUrl: string;
  sourceUrl: string;
  status: WorkshopSignupStatus;
  largeOrganization: boolean;
  values: WorkshopFormValues;
  fieldErrors: WorkshopFieldErrors;
  onSubmit: (_event: FormEvent<HTMLFormElement>) => void;
}
