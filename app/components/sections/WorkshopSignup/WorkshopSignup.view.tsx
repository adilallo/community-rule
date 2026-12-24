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
  "field rounded-[var(--radius-300)] border-[var(--color-border-default-tertiary)] bg-[var(--color-surface-default-primary)] px-[var(--space-400)]";
const FIELD_ROW_CLASS = `${FIELD_CLASS} h-12 lg:h-[52px]`;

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

function WorkshopSignupView({
  className,
  issuedAt,
  schedulingUrl,
  sourceUrl,
  status,
  largeOrganization,
  values,
  fieldErrors,
  onSubmit,
}: WorkshopSignupViewProps) {
  const copy = useMessages().pages.workshops.signup;
  const sending = status === "sending";
  const sent = status === "sent";
  const showSummary =
    status === "invalid" && Object.keys(fieldErrors).length > 0;
  const banner =
    status === "failed"
      ? copy.errors.failed
      : status === "rate_limited"
        ? copy.errors.rateLimited
        : showSummary
          ? copy.errors.summary
          : null;

  return (
    <section
      id={WORKSHOP_SIGNUP_ANCHOR_ID}
      data-figma-node="24323-55538"
      tabIndex={-1}
      className={`scroll-mt-28 outline-none bg-[var(--color-surface-default-primary)] py-[var(--space-1000)] md:py-[var(--space-1800)] lg:py-[var(--space-3000)] ${className}`}
    >
      <div className="page-container grid gap-12 lg:grid-cols-[minmax(0,1fr)_max(368px,calc((100%-var(--space-1200))/3))] lg:gap-[var(--space-600)]">
        <div className="relative min-w-0">
          <div
            className="pointer-events-none absolute -left-32 top-[176px] hidden size-[280px] rotate-[15deg] rounded-full bg-[var(--color-surface-invert-brand-lavender)] lg:block"
            aria-hidden
          />
          <div
            className="pointer-events-none absolute -left-10 bottom-24 hidden size-[240px] -rotate-[15deg] rounded-[64px] bg-[var(--color-surface-invert-brand-teal)] lg:block"
            aria-hidden
          />
          <div className="relative flex flex-col gap-4 text-[var(--color-content-default-primary)]">
            <h2 className="x-large-heading">{copy.title}</h2>
            <p className="medium-paragraph max-w-[640px]">{copy.intro}</p>
          </div>

          <div className="relative mt-6 md:mt-8 md:rounded-[24px] md:bg-[var(--color-surface-default-secondary)] md:p-8 lg:p-12">
            {sent ? (
              <div className="flex flex-col items-start gap-4">
                <p className="text-[20px] font-medium leading-7 text-[var(--color-content-default-primary)]">
                  {largeOrganization
                    ? copy.sent.largeTitle
                    : copy.sent.standardTitle}
                </p>
                <p className="medium-paragraph text-[var(--color-content-default-tertiary)]">
                  {largeOrganization
                    ? copy.sent.largeBody
                    : copy.sent.standardBody}
                </p>
                {largeOrganization ? (
                  schedulingUrl ? (
                    <Button href={schedulingUrl} size="medium">
                      {copy.sent.largeButton}
                    </Button>
                  ) : (
                    <p className="medium-label text-[var(--color-content-default-primary)]">
                      {copy.sent.largeButton}
                    </p>
                  )
                ) : (
                  <Button
                    href={copy.side.kitHref}
                    buttonType="outline"
                    size="medium"
                  >
                    {copy.sent.standardButton}
                  </Button>
                )}
              </div>
            ) : (
              <form
                action="/api/workshop-signup"
                method="post"
                className="flex flex-col gap-10"
                onSubmit={onSubmit}
                noValidate
              >
                <input
                  type="hidden"
                  name={WORKSHOP_STARTED_AT_FIELD}
                  value={issuedAt}
                />
                <input type="hidden" name="sourcePage" value="/workshops" />
                <input type="hidden" name="sourceUrl" value={sourceUrl} />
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

                {banner ? (
                  <Alert
                    type="banner"
                    status="danger"
                    size="s"
                    title={banner}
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
                      className="medium-label text-[var(--color-content-default-primary)]"
                    >
                      {copy.challenges.label}
                    </p>
                    <p
                      id="workshop-challenges-hint"
                      className="small-paragraph text-[var(--color-content-default-tertiary)]"
                    >
                      {copy.challenges.hint}
                    </p>
                    <div className="flex flex-col items-start gap-3">
                      {copy.challenges.options.map((option) => {
                        const checkbox = (
                          <Checkbox
                            name="challenges"
                            value={option.id}
                            label={option.label}
                            defaultChecked={values.challenges.includes(
                              option.id,
                            )}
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
                                defaultValue={values.challengeOther}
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
                      className="medium-label text-[var(--color-content-default-primary)]"
                    >
                      {copy.question.label}{" "}
                      <span className="text-[var(--color-content-default-tertiary)]">
                        {copy.optional}
                      </span>
                    </label>
                    <p
                      id="workshop-unspokenQuestion-hint"
                      className="small-paragraph text-[var(--color-content-default-tertiary)]"
                    >
                      {copy.question.hint}
                    </p>
                    <textarea
                      id="workshop-unspokenQuestion"
                      name="unspokenQuestion"
                      defaultValue={values.unspokenQuestion}
                      maxLength={1000}
                      aria-invalid={
                        Boolean(fieldErrors.unspokenQuestion) || undefined
                      }
                      aria-describedby="workshop-unspokenQuestion-hint"
                      className={`${FIELD_CLASS} field-area [--field-area-max:none] [--field-area-min:100px] py-[var(--space-300)] lg:[--field-area-min:120px]`}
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
                    defaultValue={values.organizationName}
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
                    placeholder={copy.organizationKind.placeholder}
                    options={copy.organizationKind.options}
                    defaultValue={values.organizationKind}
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
                    placeholder={copy.members.placeholder}
                    options={copy.members.options}
                    defaultValue={values.memberCount}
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
                    defaultValue={values.contactName}
                    maxLength={100}
                    invalid={Boolean(fieldErrors.contactName)}
                    message={errorText(fieldErrors, "contactName", copy.errors)}
                  />
                  <Field
                    label={copy.email.label}
                    name="email"
                    type="email"
                    defaultValue={values.email}
                    invalid={Boolean(fieldErrors.email)}
                    message={errorText(fieldErrors, "email", copy.errors)}
                  />
                  <SelectField
                    label={copy.role.label}
                    optional={copy.optional}
                    name="role"
                    placeholder={copy.role.placeholder}
                    options={copy.role.options}
                    defaultValue={values.role}
                    invalid={Boolean(fieldErrors.role)}
                    message={errorText(fieldErrors, "role", copy.errors)}
                  />
                </fieldset>

                <div className="flex flex-col items-start gap-4">
                  <Button type="submit" size="large" disabled={sending}>
                    {sending ? copy.sending : copy.send}
                  </Button>
                  <p className="text-[12px] leading-4 text-[var(--color-content-default-tertiary)]">
                    {copy.assurance}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-8 lg:pt-[156px]">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-2">
              <p className="x-small-label-caps text-[var(--color-content-default-tertiary)]">
                {copy.side.eyebrow}
              </p>
              <h3 className="x-small-heading text-[var(--color-content-default-primary)]">
                {copy.side.title}
              </h3>
            </div>
            {copy.side.questions.map((item) => (
              <div key={item.q} className="flex flex-col gap-2">
                <p className="text-[14px] font-bold leading-5 text-[var(--color-content-default-primary)]">
                  {item.q}
                </p>
                <p className="small-paragraph text-[var(--color-content-default-tertiary)]">
                  {item.a}
                </p>
              </div>
            ))}
            <div className="flex flex-col gap-3 rounded-[12px] bg-[var(--color-surface-default-secondary)] p-4">
              <p className="text-[14px] font-bold leading-5 text-[var(--color-content-default-primary)]">
                {copy.side.volunteerTitle}
              </p>
              <p className="small-paragraph text-[var(--color-content-default-tertiary)]">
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
          </div>
          <div className="flex flex-col gap-6 rounded-[12px] bg-[var(--color-surface-default-secondary)] p-6">
            <p className="x-small-label-caps text-[var(--color-content-default-primary)]">
              {copy.side.nextTitle}
            </p>
            <ol className="flex flex-col gap-4">
              {copy.side.steps.map((step, index) => (
                <li key={step} className="flex items-baseline gap-3">
                  <span className="medium-label text-[var(--color-content-default-brand-teal)]">
                    {index + 1}
                  </span>
                  <span className="small-paragraph text-[var(--color-content-default-tertiary)]">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
            <p className="border-t border-[var(--color-border-default-secondary)] pt-4 text-[12px] leading-[14px] text-[var(--color-content-default-tertiary)]">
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
      className="small-paragraph text-[var(--color-content-default-utility-negative)]"
    >
      {message}
    </p>
  );
}

function Field({
  label,
  name,
  defaultValue,
  maxLength,
  invalid,
  message,
  type = "text",
}: {
  label: string;
  name: string;
  defaultValue: string;
  maxLength?: number;
  invalid: boolean;
  message?: string;
  type?: string;
}) {
  const id = `workshop-${name}`;
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="medium-label text-[var(--color-content-default-primary)]"
      >
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        defaultValue={defaultValue}
        maxLength={maxLength}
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
  defaultValue,
  invalid,
  message,
}: {
  label: string;
  hint?: string;
  optional?: string;
  name: string;
  placeholder: string;
  options: ReadonlyArray<{ id: string; label: string }>;
  defaultValue: string;
  invalid: boolean;
  message?: string;
}) {
  const id = `workshop-${name}`;
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="medium-label text-[var(--color-content-default-primary)]"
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
          className="small-paragraph text-[var(--color-content-default-tertiary)]"
        >
          {hint}
        </p>
      ) : null}
      <span className="relative flex">
        <select
          id={id}
          name={name}
          defaultValue={defaultValue}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy(
            Boolean(hint) && `${id}-hint`,
            Boolean(message) && `${id}-error`,
          )}
          className={`${FIELD_ROW_CLASS} cursor-pointer pr-[var(--space-1200)]`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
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
      <FieldError id={`${id}-error`} message={message} />
    </div>
  );
}

export default memo(WorkshopSignupView);
