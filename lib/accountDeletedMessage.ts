import { createOneTimeMessage } from "./oneTimeMessage";

const message = createOneTimeMessage("communityrule.account-deleted");

/** Delete account ends on Home, which says it once. */
export function leaveAccountDeletedMessage(): void {
  message.leave();
}

/** Reading takes the message, so a reload of Home does not repeat it. */
export function takeAccountDeletedMessage(): boolean {
  return message.take() !== null;
}
