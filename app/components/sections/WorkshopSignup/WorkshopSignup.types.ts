import type { FormEvent, MouseEvent, RefObject } from "react";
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
  initialStatus?: Exclude<WorkshopSignupStatus, "sending">;
  initialLarge?: boolean;
}

export interface WorkshopSignupViewProps {
  className: string;
  issuedAt: number;
  schedulingUrl: string;
  status: WorkshopSignupStatus;
  /** The server's own words for why the form was not sent. */
  refusal: string | null;
  largeOrganization: boolean;
  /** Whether the kit page is on. Without it nothing here names the kit. */
  hasKit: boolean;
  fieldErrors: WorkshopFieldErrors;
  sentTitleRef: RefObject<HTMLHeadingElement | null>;
  /** The answers on their way, `null` when nothing is being sent. */
  sentValues: WorkshopFormValues | null;
  /** Width of the resting button, kept while its label is the shorter one. */
  sendWidth: number | undefined;
  onSubmit: (_event: FormEvent<HTMLFormElement>) => void;
  onFormClick: (_event: MouseEvent<HTMLFormElement>) => void;
}
