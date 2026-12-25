"use client";

import {
  memo,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import { sendForm } from "../../../../lib/sendForm";
import {
  WORKSHOP_HONEYPOT_FIELD,
  WORKSHOP_STARTED_AT_FIELD,
  checkWorkshopFormValues,
  readWorkshopFormValues,
  type WorkshopFieldErrors,
  type WorkshopFormValues,
} from "../../../../lib/workshopSignup";
import { useEnabledPages } from "../../../contexts/EnabledPagesContext";
import { useStayOnBackspace } from "../../../hooks/useStayOnBackspace";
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

function submitButton(form: HTMLFormElement | null) {
  return form?.querySelector<HTMLButtonElement>('button[type="submit"]');
}

/** Figma: "Section / Workshop Signup" (24323:55538). Full field set at every width. */
function WorkshopSignupContainer({
  className,
  issuedAt,
  schedulingUrl = "",
  initialStatus = "idle",
  initialLarge = false,
}: WorkshopSignupProps) {
  const { kit } = useEnabledPages();
  const [status, setStatus] = useState<WorkshopSignupStatus>(initialStatus);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [largeOrganization, setLargeOrganization] = useState(initialLarge);
  const [fieldErrors, setFieldErrors] = useState<WorkshopFieldErrors>({});
  const [sentValues, setSentValues] = useState<WorkshopFormValues | null>(null);
  const [sendWidth, setSendWidth] = useState<number>();
  const formRef = useRef<HTMLFormElement | null>(null);
  const sentTitleRef = useRef<HTMLHeadingElement>(null);
  const sendingRef = useRef(false);
  useStayOnBackspace(status === "sending");

  useEffect(() => {
    const first = FIELD_ORDER.find((name) => fieldErrors[name]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      // Safari does not scroll to a focused checkbox, and other browsers can
      // leave the words under the choices off a phone screen.
      document
        .getElementById(`workshop-${first}-error`)
        ?.parentElement?.scrollIntoView?.({ block: "nearest" });
    }
  }, [fieldErrors]);

  useEffect(() => {
    if (status === "sent" && formRef.current) sentTitleRef.current?.focus();
    if (status === "failed" || status === "rate_limited") {
      submitButton(formRef.current)?.focus();
    }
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
    const values = readWorkshopFormValues(answers);
    const missing = checkWorkshopFormValues(values);
    if (Object.keys(missing).length > 0) {
      showErrors(missing);
      return;
    }
    setFieldErrors({});
    setRefusal(null);
    sendingRef.current = true;
    setSentValues(values);
    setSendWidth(submitButton(event.currentTarget)?.offsetWidth);
    setStatus("sending");
    try {
      const response = await sendForm("/api/workshop-signup", answers);
      const body = (response.body ?? {}) as {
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
      setSentValues(null);
    }
  };

  // A checkbox has no read-only state, and turning it off would drop its focus.
  const onFormClick = (event: MouseEvent<HTMLFormElement>) => {
    if (
      sendingRef.current &&
      event.target instanceof HTMLInputElement &&
      event.target.type === "checkbox"
    ) {
      event.preventDefault();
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
      hasKit={kit}
      fieldErrors={fieldErrors}
      sentTitleRef={sentTitleRef}
      sentValues={sentValues}
      sendWidth={sendWidth}
      onSubmit={onSubmit}
      onFormClick={onFormClick}
    />
  );
}

WorkshopSignupContainer.displayName = "WorkshopSignup";

export default memo(WorkshopSignupContainer);
