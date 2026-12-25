import workshopsMessages from "../../messages/en/pages/workshops.json";
import {
  WORKSHOP_HONEYPOT_FIELD,
  WORKSHOP_STARTED_AT_FIELD,
  workshopErrorText,
  type WorkshopFieldErrors,
  type WorkshopFormValues,
} from "../workshopSignup";
import { escapeHtml } from "../workshopSignupMail";

const copy = workshopsMessages.signup;

type FieldKey = keyof WorkshopFieldErrors;

/** Builds a control around the id, name and error attributes it must carry. */
type Control = (_attributes: string) => string;

/** Field order on the form, so the list of errors reads in the same order. */
const FIELD_ORDER: FieldKey[] = [
  "challenges",
  "challengeOther",
  "unspokenQuestion",
  "organizationName",
  "organizationKind",
  "memberCount",
  "contactName",
  "email",
  "role",
];

/** Literal colors because the site's stylesheet has no fixed address to link. */
const STYLES = `
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:#000;color:#fff;font:16px/24px Inter,system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
a{color:inherit}
main{max-width:720px;margin:0 auto;padding:48px 16px 72px}
h1{margin:0 0 24px;font-size:32px;line-height:40px}
form{display:flex;flex-direction:column;gap:40px;margin-top:32px}
fieldset{display:flex;flex-direction:column;gap:20px;min-width:0;margin:0;padding:0;border:0}
legend{margin-bottom:16px;padding:0;color:#a4a4a4;font-weight:500}
.alert{padding:16px 20px;border:2px solid #ff6a62;border-radius:12px}
.alert p,.alert ul{margin:0}
.alert ul{margin-top:8px;padding-left:20px}
.field{display:flex;flex-direction:column;gap:8px}
.field>label,.label{margin:0;font-weight:500}
.hint,.assurance{margin:0;color:#a4a4a4;font-size:14px;line-height:20px}
.error{margin:0;color:#ff6a62;font-size:14px;line-height:20px}
.field input,.field select,.field textarea{width:100%;min-height:52px;padding:12px 16px;border:1px solid #707070;border-radius:12px;background:#000;color:#fff;font:inherit}
.field [aria-invalid=true]{border:2px solid #ff6a62}
.choice{display:flex;align-items:flex-start;gap:12px;min-height:44px;padding:10px 0}
.choice input{flex:none;width:24px;height:24px;margin:0}
button{align-self:flex-start;min-height:44px;padding:12px 20px;border:0;border-radius:9999px;background:#fefcc9;color:#000;font:inherit;font-weight:500;cursor:pointer}
:focus-visible{outline:2px solid #fff;outline-offset:2px}
.trap{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
`;

function fieldId(key: FieldKey): string {
  return `workshop-${key}`;
}

function describe(
  key: FieldKey,
  errors: WorkshopFieldErrors,
  hint?: string,
): { attributes: string; hintHtml: string; errorHtml: string } {
  const words = workshopErrorText(errors, key, copy.errors);
  const invalid = words !== undefined;
  const ids = [
    ...(hint ? [`${fieldId(key)}-hint`] : []),
    ...(invalid ? [`${fieldId(key)}-error`] : []),
  ];
  return {
    attributes:
      (ids.length > 0 ? ` aria-describedby="${ids.join(" ")}"` : "") +
      (invalid ? ` aria-invalid="true"` : ""),
    hintHtml: hint
      ? `<p class="hint" id="${fieldId(key)}-hint">${escapeHtml(hint)}</p>`
      : "",
    errorHtml: invalid
      ? `<p class="error" id="${fieldId(key)}-error">${escapeHtml(words)}</p>`
      : "",
  };
}

interface FieldOptions {
  key: Exclude<FieldKey, "challenges">;
  label: string;
  hint?: string;
  optional?: boolean;
}

function field(
  options: FieldOptions,
  errors: WorkshopFieldErrors,
  control: Control,
): string {
  const { key, label, hint, optional } = options;
  const parts = describe(key, errors, hint);
  const required = optional ? "" : ` aria-required="true"`;
  return (
    `<div class="field"><label for="${fieldId(key)}">${escapeHtml(label)}` +
    `${optional ? ` <span class="hint">${escapeHtml(copy.optional)}</span>` : ""}</label>` +
    parts.hintHtml +
    control(
      ` id="${fieldId(key)}" name="${key}"${required}${parts.attributes}`,
    ) +
    `${parts.errorHtml}</div>`
  );
}

function selectControl(
  placeholder: string,
  options: { id: string; label: string }[],
  selected: string,
): Control {
  const items = options
    .map(
      (option) =>
        `<option value="${escapeHtml(option.id)}"${option.id === selected ? " selected" : ""}>${escapeHtml(option.label)}</option>`,
    )
    .join("");
  return (attributes) =>
    `<select${attributes}><option value="">${escapeHtml(placeholder)}</option>${items}</select>`;
}

export type WorkshopSignupFormProblem = "invalid" | "rate_limited" | "failed";

/**
 * Answer to a form posted with scripts off that was not sent: the same form,
 * filled in with what the person wrote. The answers exist only in this
 * response, so none are left in a cookie, a URL or the database.
 */
export function renderWorkshopSignupFormPage(input: {
  problem: WorkshopSignupFormProblem;
  /** Shown in place of the usual words for `problem`. */
  message?: string;
  values: WorkshopFormValues;
  fieldErrors: WorkshopFieldErrors;
  startedAt: number | null;
}): string {
  const { values, fieldErrors } = input;
  const failing = FIELD_ORDER.filter((key) => fieldErrors[key]);
  const banner =
    input.message ??
    {
      invalid: copy.errors.summary,
      rate_limited: copy.errors.rateLimited,
      failed: copy.errors.failed,
    }[input.problem];

  const list =
    failing.length > 0
      ? `<ul>${failing
          .map(
            (key) =>
              `<li><a href="#${fieldId(key)}">${escapeHtml(workshopErrorText(fieldErrors, key, copy.errors) ?? "")}</a></li>`,
          )
          .join("")}</ul>`
      : "";

  const challenges = describe("challenges", fieldErrors, copy.challenges.hint);
  const choices = copy.challenges.options
    .map(
      (option, index) =>
        `<label class="choice"><input type="checkbox" name="challenges" value="${escapeHtml(option.id)}"` +
        `${index === 0 ? ` id="${fieldId("challenges")}"` : ""}` +
        `${values.challenges.includes(option.id) ? " checked" : ""} />` +
        `<span>${escapeHtml(option.label)}</span></label>`,
    )
    .join("");

  const textInput =
    (value: string, extra: string): Control =>
    (attributes) =>
      `<input${attributes} ${extra} value="${escapeHtml(value)}" />`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<title>${escapeHtml(`${banner} ${copy.title}`)}</title>
<style>${STYLES}</style>
</head>
<body>
<main>
<h1>${escapeHtml(copy.title)}</h1>
<div class="alert" id="workshop-problem" role="alert" tabindex="-1" autofocus><p>${escapeHtml(banner)}</p>${list}</div>
<form action="/api/workshop-signup" method="post" novalidate>
<input type="hidden" name="${WORKSHOP_STARTED_AT_FIELD}" value="${input.startedAt ?? ""}" />
<div class="trap" aria-hidden="true"><label>${escapeHtml(copy.honeypotLabel)}<input name="${WORKSHOP_HONEYPOT_FIELD}" tabindex="-1" autocomplete="off" /></label></div>
<fieldset>
<legend>${escapeHtml(copy.sections.takeOn)}</legend>
<div class="field" role="group" aria-labelledby="workshop-challenges-label"${challenges.attributes.replace(` aria-invalid="true"`, "")}>
<p class="label" id="workshop-challenges-label">${escapeHtml(copy.challenges.label)}</p>
${challenges.hintHtml}
<div>${choices}</div>
${challenges.errorHtml}
</div>
${field(
  {
    key: "challengeOther",
    label: copy.challenges.otherLabel,
    optional: !values.challenges.includes("something-else"),
  },
  fieldErrors,
  textInput(values.challengeOther, `maxlength="200"`),
)}
${field(
  {
    key: "unspokenQuestion",
    label: copy.question.label,
    hint: copy.question.hint,
    optional: true,
  },
  fieldErrors,
  (attributes) =>
    // A browser drops one newline straight after the opening tag.
    `<textarea${attributes} rows="5" maxlength="1000">\n${escapeHtml(values.unspokenQuestion)}</textarea>`,
)}
</fieldset>
<fieldset>
<legend>${escapeHtml(copy.sections.organization)}</legend>
${field(
  { key: "organizationName", label: copy.organizationName.label },
  fieldErrors,
  textInput(
    values.organizationName,
    `maxlength="150" autocomplete="organization"`,
  ),
)}
${field(
  { key: "organizationKind", label: copy.organizationKind.label },
  fieldErrors,
  selectControl(
    copy.organizationKind.placeholder,
    copy.organizationKind.options,
    values.organizationKind,
  ),
)}
${field(
  {
    key: "memberCount",
    label: copy.members.label,
    hint: copy.members.hint,
  },
  fieldErrors,
  selectControl(
    copy.members.placeholder,
    copy.members.options,
    values.memberCount,
  ),
)}
</fieldset>
<fieldset>
<legend>${escapeHtml(copy.sections.aboutYou)}</legend>
${field(
  { key: "contactName", label: copy.name.label },
  fieldErrors,
  textInput(values.contactName, `maxlength="100" autocomplete="name"`),
)}
${field(
  { key: "email", label: copy.email.label },
  fieldErrors,
  textInput(values.email, `type="email" autocomplete="email"`),
)}
${field(
  { key: "role", label: copy.role.label, optional: true },
  fieldErrors,
  selectControl(copy.role.placeholder, copy.role.options, values.role),
)}
</fieldset>
<button type="submit" aria-describedby="workshop-problem">${escapeHtml(copy.send)}</button>
<p class="assurance">${escapeHtml(copy.assurance)}</p>
</form>
</main>
</body>
</html>`;
}
