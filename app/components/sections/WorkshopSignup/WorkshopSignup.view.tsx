"use client";

import { Fragment, memo } from "react";
import Icon from "../../asset/icon";
import Alert from "../../modals/Alert";
import Button from "../../buttons/Button";
import Checkbox from "../../controls/Checkbox";
import { useMessages } from "../../../contexts/MessagesContext";
import {
  WORKSHOP_HONEYPOT_FIELD,
  WORKSHOP_SIGNUP_ANCHOR_ID,
  WORKSHOP_STARTED_AT_FIELD,
  type WorkshopFieldErrors,
} from "../../../../lib/workshopSignup";
import type { WorkshopSignupViewProps } from "./WorkshopSignup.types";

/** The page draws its fields taller and rounder than the create flow does. */
const FIELD_CLASS =
  "field rounded-[var(--radius-300)] bg-[var(--color-surface-default-primary)] px-[var(--space-400)]";
const FIELD_ROW_CLASS = `${FIELD_CLASS} h-12 lg:h-[52px]`;

/** The shapes behind the form, placed from the top corners of its column. */
const SHAPE_CLASSES = [
  "size-[280px] rounded-full left-[41px] top-[156px] lg:left-[-106px] lg:top-[210px] bg-[var(--color-surface-invert-brand-lavender)] opacity-60",
  "size-80 rounded-[32px] rotate-[5deg] right-[-43px] top-[144px] lg:right-[-11px] lg:top-[198px] bg-[var(--color-surface-invert-brand-kiwi)] opacity-60",
  "size-[300px] rotate-[25deg] left-[15px] top-[658px] lg:left-[-178px] lg:top-[735px] bg-[var(--color-surface-invert-brand-red)]",
  "h-[260px] w-[364px] rounded-full rotate-[35deg] right-[-194px] top-[1291px] lg:right-[-181px] lg:top-[1417px] bg-[var(--color-surface-invert-brand-secondary)]",
  "size-80 rounded-[64px] rotate-[-15deg] left-[-38px] top-[1231px] lg:left-[-104px] lg:top-[1499px] bg-[var(--color-surface-invert-brand-teal)]",
];

function describedBy(...ids: Array<string | false | undefined>) {
  return ids.filter(Boolean).join(" ") || undefined;
}

function errorText(
  errors: WorkshopFieldErrors,
  key: keyof WorkshopFieldErrors,
  messages: Record<string, string>,
): string | undefined {
  const code = errors[key];
  if (!code) return undefined;
  return messages[key];
}

const NOT_SENT_ID = "workshop-not-sent";

function WorkshopSignupView({
  className,
  issuedAt,
  schedulingUrl,
  status,
  refusal,
  largeOrganization,
  hasKit,
  fieldErrors,
  sentTitleRef,
  sentValues,
  onSubmit,
  onFormClick,
}: WorkshopSignupViewProps) {
  const copy = useMessages().pages.workshops.signup;
  const sending = status === "sending";
  const sent = status === "sent";
  const notSent =
    status === "failed"
      ? copy.errors.failed
      : status === "rate_limited"
        ? (refusal ?? copy.errors.rateLimited)
        : null;

  return (
    <section
      data-figma-node="24323-55538"
      className={`overflow-x-clip bg-[var(--color-surface-default-primary)] py-[var(--space-1000)] md:py-[var(--space-1800)] lg:py-[var(--space-3000)] ${className}`}
    >
      <div className="page-container grid gap-6 lg:grid-cols-[minmax(0,1fr)_max(368px,calc((100%-var(--space-1200))/3))] ">
        <div className="relative min-w-0">
          {sent
            ? null
            : SHAPE_CLASSES.map((shape) => (
                <div
                  key={shape}
                  className={`pointer-events-none absolute hidden md:block ${shape}`}
                  aria-hidden
                />
              ))}
          <div className="relative flex flex-col gap-4 text-[var(--color-content-default-primary)]">
            <h2
              id={WORKSHOP_SIGNUP_ANCHOR_ID}
              tabIndex={-1}
              className="scroll-mt-6 font-bricolage-grotesque text-x-large-heading outline-none"
            >
              {copy.title}
            </h2>
            <p className="text-medium-paragraph text-[var(--color-content-default-tertiary)] lg:text-[var(--color-content-default-primary)]">
              {copy.intro}
            </p>
          </div>

          <div className="relative mt-6 md:rounded-[var(--radius-500)] md:border md:border-[var(--color-border-default-secondary)] md:bg-[var(--color-surface-default-secondary)] md:p-8 lg:mt-12 lg:p-12">
            {sent ? (
              <div className="flex flex-col items-start gap-6">
                <div className="flex flex-col gap-2">
                  <h3
                    ref={sentTitleRef}
                    tabIndex={-1}
                    className="font-bricolage-grotesque text-x-small-heading text-[var(--color-content-default-primary)] outline-none"
                  >
                    {copy.sent.title}
                  </h3>
                  <p className="text-medium-paragraph text-[var(--color-content-default-tertiary)]">
                    {copy.sent.body}
                  </p>
                </div>
                {largeOrganization && schedulingUrl ? (
                  <div className="flex flex-col items-start gap-3">
                    <p className="text-medium-label text-[var(--color-content-default-primary)]">
                      {copy.sent.scheduleLead}
                    </p>
                    <Button href={schedulingUrl} size="medium">
                      {copy.sent.scheduleButton}
                    </Button>
                  </div>
                ) : null}
                {hasKit ? (
                  <div className="flex flex-col items-start gap-3">
                    <p className="text-medium-paragraph text-[var(--color-content-default-tertiary)]">
                      {copy.sent.kitBody}
                    </p>
                    <Button
                      href={copy.side.kitHref}
                      buttonType="outline"
                      size="medium"
                    >
                      {copy.sent.kitButton}
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : (
              <form
                action="/api/workshop-signup"
                method="post"
                className="flex flex-col gap-10 md:gap-8 lg:gap-10"
                onSubmit={onSubmit}
                onClick={onFormClick}
                noValidate
              >
                <input
                  type="hidden"
                  name={WORKSHOP_STARTED_AT_FIELD}
                  value={issuedAt}
                />
                <input type="hidden" name="sourcePage" value="/workshops" />
                <div
                  className="absolute left-[-9999px] h-px w-px overflow-hidden"
                  aria-hidden="true"
                >
                  <label>
                    {copy.honeypotLabel}
                    <input
                      name={WORKSHOP_HONEYPOT_FIELD}
                      tabIndex={-1}
                      autoComplete="off"
                    />
                  </label>
                </div>

                {status === "invalid" ? (
                  <Alert
                    type="banner"
                    status="danger"
                    size="s"
                    title={copy.errors.summary}
                    hasBodyText={false}
                  />
                ) : null}

                <fieldset className="flex flex-col gap-6">
                  <legend className="mb-[var(--space-400)] text-small-label text-[var(--color-content-default-tertiary)]">
                    {copy.sections.takeOn}
                  </legend>
                  <div
                    role="group"
                    aria-labelledby="workshop-challenges-label"
                    aria-describedby={describedBy(
                      "workshop-challenges-hint",
                      Boolean(fieldErrors.challenges) &&
                        "workshop-challenges-error",
                    )}
                    className="flex flex-col gap-3"
                  >
                    <p
                      id="workshop-challenges-label"
                      className="text-medium-label text-[var(--color-content-default-primary)]"
                    >
                      {copy.challenges.label}
                    </p>
                    <p
                      id="workshop-challenges-hint"
                      className="text-small-paragraph text-[var(--color-content-default-tertiary)]"
                    >
                      {copy.challenges.hint}
                    </p>
                    <div className="flex flex-col items-start md:gap-3">
                      {copy.challenges.options.map((option) => {
                        const checkbox = (
                          <Checkbox
                            name="challenges"
                            value={option.id}
                            label={option.label}
                            className="max-md:py-2.5"
                          />
                        );
                        return option.id === "something-else" ? (
                          <div
                            key={option.id}
                            className="group flex w-full flex-col items-start gap-3"
                          >
                            {checkbox}
                            <div className="hidden w-full group-has-[:checked]:block">
                              <Field
                                label={copy.challenges.otherLabel}
                                name="challengeOther"
                                readOnly={sending}
                                maxLength={200}
                                invalid={Boolean(fieldErrors.challengeOther)}
                                message={errorText(
                                  fieldErrors,
                                  "challengeOther",
                                  copy.errors,
                                )}
                              />
                            </div>
                          </div>
                        ) : (
                          <Fragment key={option.id}>{checkbox}</Fragment>
                        );
                      })}
                    </div>
                    <FieldError
                      id="workshop-challenges-error"
                      message={errorText(
                        fieldErrors,
                        "challenges",
                        copy.errors,
                      )}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor="workshop-unspokenQuestion"
                      className="text-medium-label text-[var(--color-content-default-primary)]"
                    >
                      {copy.question.label}{" "}
                      <span className="text-[var(--color-content-default-tertiary)]">
                        {copy.optional}
                      </span>
                    </label>
                    <p
                      id="workshop-unspokenQuestion-hint"
                      className="text-small-paragraph text-[var(--color-content-default-tertiary)]"
                    >
                      {copy.question.hint}
                    </p>
                    <textarea
                      id="workshop-unspokenQuestion"
                      name="unspokenQuestion"
                      readOnly={sending}
                      aria-invalid={
                        Boolean(fieldErrors.unspokenQuestion) || undefined
                      }
                      aria-describedby={describedBy(
                        "workshop-unspokenQuestion-hint",
                        Boolean(fieldErrors.unspokenQuestion) &&
                          "workshop-unspokenQuestion-error",
                      )}
                      className={`${FIELD_CLASS} field-area [--field-area-max:none] [--field-area-min:100px] py-[var(--space-300)] lg:[--field-area-min:120px]`}
                    />
                    <FieldError
                      id="workshop-unspokenQuestion-error"
                      message={errorText(
                        fieldErrors,
                        "unspokenQuestion",
                        copy.errors,
                      )}
                    />
                  </div>
                </fieldset>

                <fieldset className="flex flex-col gap-6">
                  <legend className="mb-[var(--space-400)] text-small-label text-[var(--color-content-default-tertiary)]">
                    {copy.sections.organization}
                  </legend>
                  <Field
                    label={copy.organizationName.label}
                    name="organizationName"
                    readOnly={sending}
                    required
                    maxLength={150}
                    invalid={Boolean(fieldErrors.organizationName)}
                    message={errorText(
                      fieldErrors,
                      "organizationName",
                      copy.errors,
                    )}
                  />
                  <SelectField
                    label={copy.organizationKind.label}
                    name="organizationKind"
                    held={sentValues?.organizationKind}
                    required
                    placeholder={copy.organizationKind.placeholder}
                    options={copy.organizationKind.options}
                    volunteerNote={
                      hasKit ? copy.organizationKind.volunteerNote : undefined
                    }
                    invalid={Boolean(fieldErrors.organizationKind)}
                    message={errorText(
                      fieldErrors,
                      "organizationKind",
                      copy.errors,
                    )}
                  />
                  <SelectField
                    label={copy.members.label}
                    hint={copy.members.hint}
                    name="memberCount"
                    held={sentValues?.memberCount}
                    required
                    placeholder={copy.members.placeholder}
                    options={copy.members.options}
                    invalid={Boolean(fieldErrors.memberCount)}
                    message={errorText(fieldErrors, "memberCount", copy.errors)}
                  />
                </fieldset>

                <fieldset className="flex flex-col gap-6">
                  <legend className="mb-[var(--space-400)] text-small-label text-[var(--color-content-default-tertiary)]">
                    {copy.sections.aboutYou}
                  </legend>
                  <Field
                    label={copy.name.label}
                    name="contactName"
                    readOnly={sending}
                    autoComplete="name"
                    required
                    maxLength={100}
                    invalid={Boolean(fieldErrors.contactName)}
                    message={errorText(fieldErrors, "contactName", copy.errors)}
                  />
                  <Field
                    label={copy.email.label}
                    name="email"
                    readOnly={sending}
                    required
                    type="email"
                    autoComplete="email"
                    invalid={Boolean(fieldErrors.email)}
                    message={errorText(fieldErrors, "email", copy.errors)}
                  />
                  <SelectField
                    label={copy.role.label}
                    optional={copy.optional}
                    name="role"
                    held={sentValues?.role}
                    placeholder={copy.role.placeholder}
                    options={copy.role.options}
                    invalid={Boolean(fieldErrors.role)}
                    message={errorText(fieldErrors, "role", copy.errors)}
                  />
                </fieldset>

                <div className="flex flex-col items-start gap-4">
                  {notSent ? (
                    <div id={NOT_SENT_ID} className="w-full">
                      <Alert
                        type="banner"
                        status="danger"
                        size="s"
                        title={notSent}
                        hasBodyText={false}
                      />
                    </div>
                  ) : null}
                  <Button
                    type="submit"
                    size="large"
                    loading={sending}
                    aria-describedby={notSent ? NOT_SENT_ID : undefined}
                  >
                    {sending ? copy.sending : copy.send}
                  </Button>
                  <p className="text-small-paragraph text-[var(--color-content-default-tertiary)] lg:text-x-small-paragraph">
                    {copy.assurance}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>

        <aside className="relative flex flex-col gap-6 lg:gap-12 lg:pt-[156px]">
          <div className="flex flex-col gap-6">
            <div className="mb-2 flex flex-col gap-2 md:px-8 lg:px-0">
              <p className="x-small-label-caps text-[var(--color-content-default-tertiary)]">
                {copy.side.eyebrow}
              </p>
              <h3 className="font-bricolage-grotesque text-x-small-heading text-[var(--color-content-default-primary)]">
                {copy.side.title}
              </h3>
            </div>
            {copy.side.questions.map((item) => (
              <div key={item.q} className="flex flex-col gap-2 md:px-8 lg:px-0">
                <p className="text-[14px] font-bold leading-5 text-[var(--color-content-default-primary)]">
                  {item.q}
                </p>
                <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                  {(!hasKit && item.aWithoutKit) || item.a}
                </p>
              </div>
            ))}
            {hasKit ? (
              <div className="flex flex-col gap-3 rounded-[12px] bg-[var(--color-surface-default-secondary)] p-4 md:px-8 lg:px-4">
                <p className="text-[14px] font-bold leading-5 text-[var(--color-content-default-primary)]">
                  {copy.side.volunteerTitle}
                </p>
                <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                  {copy.side.volunteerBodyBefore}
                  {copy.side.volunteerLink ? (
                    <a href={copy.side.kitHref} className="underline">
                      {copy.side.volunteerLink}
                    </a>
                  ) : null}
                  {copy.side.volunteerBodyAfter}
                </p>
                <Button
                  href={copy.side.kitHref}
                  buttonType="outline"
                  size="medium"
                  className="w-full"
                >
                  {copy.side.volunteerButton}
                </Button>
              </div>
            ) : null}
          </div>
          <div className="flex flex-col gap-6 rounded-[12px] bg-[var(--color-surface-default-secondary)] px-8 py-6 lg:px-6">
            <p className="x-small-label-caps text-[var(--color-content-default-primary)]">
              {copy.side.nextTitle}
            </p>
            <ol className="flex flex-col gap-4">
              {copy.side.steps.map((step, index) => (
                <li key={step} className="flex items-baseline gap-3">
                  <span className="w-2.5 shrink-0 text-small-label text-[var(--color-content-default-brand-teal)]">
                    {index + 1}
                  </span>
                  <span className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
            <p className="border-t border-[var(--color-border-default-secondary)] pt-6 text-x-small-label text-[var(--color-content-default-tertiary)]">
              {copy.side.nextCredit}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      className="text-small-paragraph text-[var(--color-content-default-utility-negative)]"
    >
      {message}
    </p>
  );
}

function Field({
  label,
  name,
  maxLength,
  required,
  readOnly,
  autoComplete,
  invalid,
  message,
  type = "text",
}: {
  label: string;
  name: string;
  maxLength?: number;
  required?: boolean;
  readOnly?: boolean;
  autoComplete?: string;
  invalid: boolean;
  message?: string;
  type?: string;
}) {
  const id = `workshop-${name}`;
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-medium-label text-[var(--color-content-default-primary)]"
      >
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        maxLength={maxLength}
        required={required}
        readOnly={readOnly}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        aria-describedby={message ? `${id}-error` : undefined}
        className={FIELD_ROW_CLASS}
      />
      <FieldError id={`${id}-error`} message={message} />
    </div>
  );
}

function SelectField({
  label,
  hint,
  optional,
  name,
  placeholder,
  options,
  required,
  held,
  volunteerNote,
  invalid,
  message,
}: {
  label: string;
  hint?: string;
  optional?: string;
  name: string;
  placeholder: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  required?: boolean;
  /**
   * The one value that can be chosen while the form is sent. A select has no
   * read-only state, and turning it off would drop the focus on it.
   */
  held?: string;
  /** Read out and shown while "Volunteer-run group" is the answer. */
  volunteerNote?: string;
  invalid: boolean;
  message?: string;
}) {
  const id = `workshop-${name}`;
  const isOff = (value: string) => held !== undefined && value !== held;
  return (
    <div className="group flex flex-col gap-2">
      <label
        htmlFor={id}
        className="text-medium-label text-[var(--color-content-default-primary)]"
      >
        {label}{" "}
        {optional ? (
          <span className="text-[var(--color-content-default-tertiary)]">
            {optional}
          </span>
        ) : null}
      </label>
      {hint ? (
        <p
          id={`${id}-hint`}
          className="text-small-paragraph text-[var(--color-content-default-tertiary)]"
        >
          {hint}
        </p>
      ) : null}
      <span className="relative flex">
        <select
          id={id}
          name={name}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy(
            Boolean(hint) && `${id}-hint`,
            Boolean(message) && `${id}-error`,
          )}
          className={`${FIELD_ROW_CLASS} cursor-pointer pr-[var(--space-1200)]`}
        >
          <option value="" disabled={isOff("")}>
            {placeholder}
          </option>
          {options.map((option) => (
            <option
              key={option.id}
              value={option.id}
              disabled={isOff(option.id)}
            >
              {option.label}
            </option>
          ))}
        </select>
        <Icon
          name="expand_more"
          size={20}
          className="pointer-events-none absolute top-1/2 right-[var(--space-400)] -translate-y-1/2 text-[color:var(--color-content-default-tertiary)]"
        />
      </span>
      {volunteerNote ? (
        <div role="status" className="contents">
          <p className="mt-3 hidden rounded-[var(--radius-300)] border border-[var(--color-border-default-brand-primary)] p-[var(--space-400)] text-small-paragraph text-[var(--color-content-default-primary)] group-has-[option[value=volunteer]:checked]:block">
            {volunteerNote}
          </p>
        </div>
      ) : null}
      <FieldError id={`${id}-error`} message={message} />
    </div>
  );
}

export default memo(WorkshopSignupView);
