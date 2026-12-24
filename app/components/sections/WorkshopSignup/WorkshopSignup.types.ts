import type { FormEvent, RefObject } from "react";
import type { WorkshopFieldErrors } from "../../../../lib/workshopSignup";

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
  largeOrganization: boolean;
  fieldErrors: WorkshopFieldErrors;
  sentTitleRef: RefObject<HTMLHeadingElement | null>;
  onSubmit: (_event: FormEvent<HTMLFormElement>) => void;
}
