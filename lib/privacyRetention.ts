/**
 * Periods the privacy policy states. Change a value here, then update
 * `docs/privacy-policy-facts.md` so counsel reads the same numbers.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** How long a login or save-progress link works. */
export const MAGIC_LINK_TTL_MINUTES = 60;
export const MAGIC_LINK_TTL_MS = MAGIC_LINK_TTL_MINUTES * 60 * 1000;

/** How long an email-change confirm link works. Same window as login. */
export const EMAIL_CHANGE_TTL_MS = MAGIC_LINK_TTL_MS;

/** Workshop inquiries that do not lead to a workshop. */
export const WORKSHOP_INQUIRY_RETENTION_MS = 365 * DAY_MS;

/** The link to the PDF of a deleted Rule, counted from the email it is in. */
export const DELETED_RULE_COPY_TTL_DAYS = 30;
export const DELETED_RULE_COPY_TTL_MS = DELETED_RULE_COPY_TTL_DAYS * DAY_MS;

/**
 * The link code of an invitation to a deleted Rule, so that the old email can
 * still say the Rule was deleted. The link itself ends after an hour.
 */
export const DELETED_RULE_INVITE_RETENTION_MS = 30 * DAY_MS;
