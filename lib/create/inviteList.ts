import type { CreateFlowState } from "../../app/(app)/create/types";
import type { RuleStakeholderListItem } from "./api";
import { uniqueInviteEmails } from "./inviteSync";
import { invitedPeople } from "./parseInviteEmails";

export type InviteList = {
  /** Nobody has tried to mail them, or nobody knows how it went. */
  waiting: string[];
  /** Their mail certainly did not go out. */
  notSent: string[];
  /** Went out in a send that others are still missing from. */
  sent: string[];
};

/** Where everyone on the invite step's own list stands. */
export function readInviteList(
  state: CreateFlowState,
  ownerEmail?: string | null,
): InviteList {
  const listed = new Set(uniqueInviteEmails(state.stakeholderEmails));
  const onList = (emails: readonly string[] | undefined) =>
    uniqueInviteEmails(emails).filter((email) => listed.has(email));
  const notSent = onList(state.failedInviteEmails);
  const sent = onList(state.inviteAttempt?.sent).filter(
    (email) => !notSent.includes(email),
  );
  return {
    waiting: invitedPeople(state.stakeholderEmails, ownerEmail).filter(
      (email) => !notSent.includes(email) && !sent.includes(email),
    ),
    notSent,
    sent,
  };
}

/**
 * People an unfinished send has tried who are not on the list any more. Their
 * link works until the server takes them off the Rule.
 */
export function takenOffInviteList(state: CreateFlowState): string[] {
  const listed = uniqueInviteEmails(state.stakeholderEmails);
  return uniqueInviteEmails([
    ...(state.inviteAttempt?.emails ?? []),
    ...(state.failedInviteEmails ?? []),
  ]).filter((email) => !listed.includes(email));
}

/**
 * The list once the server has said who is on the Rule: people who have their
 * mail leave it, and people whose mail failed are on it. `inviteAttempt` goes
 * along, since a send takes everyone off the Rule who is in it and not listed.
 */
export function listAfterReading(
  state: CreateFlowState,
  rows: readonly RuleStakeholderListItem[],
): Partial<CreateFlowState> | null {
  const statusOf = new Map(
    rows.map((row) => [row.email.trim().toLowerCase(), row.status]),
  );
  const unsent = [...statusOf.keys()].filter(
    (email) => statusOf.get(email) === "unsent",
  );
  const listed = uniqueInviteEmails([
    ...uniqueInviteEmails(state.stakeholderEmails).filter((email) => {
      const status = statusOf.get(email);
      return status !== "pending" && status !== "accepted";
    }),
    ...unsent,
  ]);
  const onList = (emails: readonly string[] | undefined) =>
    uniqueInviteEmails([...(emails ?? []), ...unsent]).filter((email) =>
      listed.includes(email),
    );
  const failed = onList(state.failedInviteEmails);
  const attempted = onList(state.inviteAttempt?.emails);
  const isSame = (next: string[], before: string[] | undefined) =>
    next.join() === (before ?? []).join();
  if (
    isSame(listed, state.stakeholderEmails) &&
    isSame(failed, state.failedInviteEmails) &&
    isSame(attempted, state.inviteAttempt?.emails)
  ) {
    return null;
  }
  return {
    stakeholderEmails: listed,
    failedInviteEmails: failed,
    inviteAttempt:
      attempted.length > 0
        ? {
            emails: attempted,
            newRule: state.inviteAttempt?.newRule ?? false,
          }
        : undefined,
  };
}
