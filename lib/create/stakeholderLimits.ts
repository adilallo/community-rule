/**
 * Max stakeholder emails per draft + publish body.
 * Server: {@link MAX_STAKEHOLDER_EMAILS} in `lib/server/validation/createFlowSchemas.ts` must match.
 */
export const MAX_STAKEHOLDER_EMAILS = 300;

/**
 * How long Finish waits before it gives the page back. The mails go out while
 * it waits, so the wait grows with the list.
 */
export function finishTimeLimitMs(peopleInvited: number): number {
  return 30_000 + peopleInvited * 500;
}
