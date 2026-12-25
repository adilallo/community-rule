/** People one Rule can invite. `invitedPeople()` says who counts. */
export const MAX_STAKEHOLDER_EMAILS = 300;

/** Refused addresses, and the owner's own, that a list may carry besides. */
export const MAX_UNINVITED_EMAILS = 300;

/** The size of a list as it is sent, before anyone looks at what is in it. */
export const MAX_LISTED_EMAILS = MAX_STAKEHOLDER_EMAILS + MAX_UNINVITED_EMAILS;

/**
 * How long Finish waits before it gives the page back. The mails go out while
 * it waits, so the wait grows with the list.
 */
export function finishTimeLimitMs(peopleInvited: number): number {
  return 30_000 + peopleInvited * 500;
}
