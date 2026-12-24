"use client";

import { memo, useEffect, useRef, useState, type FormEvent } from "react";
import {
  WORKSHOP_HONEYPOT_FIELD,
  WORKSHOP_STARTED_AT_FIELD,
  checkWorkshopFormValues,
  readWorkshopFormValues,
  type WorkshopFieldErrors,
} from "../../../../lib/workshopSignup";
import WorkshopSignupView from "./WorkshopSignup.view";
import type {
  WorkshopSignupProps,
  WorkshopSignupStatus,
} from "./WorkshopSignup.types";

/** The checked answers in the order the form shows them. */
const FIELD_ORDER = [
  "challenges",
  "challengeOther",
  "unspokenQuestion",
  "organizationName",
  "organizationKind",
  "memberCount",
  "contactName",
  "email",
  "role",
] as const;

/** Figma: "Section / Workshop Signup" (24323:55538). Full field set at every width. */
function WorkshopSignupContainer({
  className,
  issuedAt,
  schedulingUrl = "",
  initialStatus = "idle",
  initialLarge = false,
}: WorkshopSignupProps) {
  const [status, setStatus] = useState<WorkshopSignupStatus>(initialStatus);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [largeOrganization, setLargeOrganization] = useState(initialLarge);
  const [fieldErrors, setFieldErrors] = useState<WorkshopFieldErrors>({});
  const formRef = useRef<HTMLFormElement | null>(null);
  const sentTitleRef = useRef<HTMLHeadingElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    const first = FIELD_ORDER.find((name) => fieldErrors[name]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    }
  }, [fieldErrors]);

  useEffect(() => {
    if (status === "sent" && formRef.current) sentTitleRef.current?.focus();
  }, [status]);

  const showErrors = (errors: WorkshopFieldErrors) => {
    setFieldErrors(errors);
    setStatus("invalid");
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sendingRef.current) return;
    formRef.current = event.currentTarget;
    const data = new FormData(event.currentTarget);
    const answers = {
      challenges: data.getAll("challenges"),
      challengeOther: data.get("challengeOther"),
      unspokenQuestion: data.get("unspokenQuestion"),
      organizationName: data.get("organizationName"),
      organizationKind: data.get("organizationKind"),
      memberCount: data.get("memberCount"),
      contactName: data.get("contactName"),
      email: data.get("email"),
      role: data.get("role"),
      sourcePage: "/workshops",
      [WORKSHOP_HONEYPOT_FIELD]: data.get(WORKSHOP_HONEYPOT_FIELD),
      [WORKSHOP_STARTED_AT_FIELD]: Number(
        data.get(WORKSHOP_STARTED_AT_FIELD) ?? issuedAt,
      ),
    };
    const missing = checkWorkshopFormValues(readWorkshopFormValues(answers));
    if (Object.keys(missing).length > 0) {
      showErrors(missing);
      return;
    }
    setFieldErrors({});
    setRefusal(null);
    sendingRef.current = true;
    setStatus("sending");
    try {
      const response = await fetch("/api/workshop-signup", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json",
        },
        body: JSON.stringify(answers),
      });
      const body = (await response.json()) as {
        status?: string;
        message?: string;
        largeOrganization?: boolean;
        fieldErrors?: WorkshopFieldErrors;
      };
      if (body.status === "sent") {
        setLargeOrganization(Boolean(body.largeOrganization));
        setStatus("sent");
        return;
      }
      if (body.fieldErrors && Object.keys(body.fieldErrors).length > 0) {
        showErrors(body.fieldErrors);
        return;
      }
      if (body.status === "rate_limited" || response.status === 429) {
        setRefusal(body.message ?? null);
        setStatus("rate_limited");
        return;
      }
      setStatus("failed");
    } catch {
      setStatus("failed");
    } finally {
      sendingRef.current = false;
    }
  };

  return (
    <WorkshopSignupView
      className={className ?? ""}
      issuedAt={issuedAt}
      schedulingUrl={schedulingUrl}
      status={status}
      refusal={refusal}
      largeOrganization={largeOrganization}
      fieldErrors={fieldErrors}
      sentTitleRef={sentTitleRef}
      onSubmit={onSubmit}
    />
  );
}

WorkshopSignupContainer.displayName = "WorkshopSignup";

export default memo(WorkshopSignupContainer);
