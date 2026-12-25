import { DIRECTION_OVERRIDES } from "./howToSuggestChanges";

/** What an invitation may carry. */
export const INVITE_MESSAGE_MAX = 500;

/** What a draft may hold, so that a text that is too long is not lost. */
export const INVITE_MESSAGE_DRAFT_MAX = 8000;

/**
 * The message as it goes into the mail: plain text with its line breaks.
 * Control characters go out, and so do those that turn our own words around.
 */
export function tidyInviteMessage(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?|[\u2028\u2029]/g, "\n")
    .replace(/\t/g, " ")
    .replace(DIRECTION_OVERRIDES, "")
    .replace(/[^\P{Cc}\n]/gu, "")
    .trim();
}

/** The page and the server count the same way, or one would refuse the other's. */
export function inviteMessageIsTooLong(value: unknown): boolean {
  return [...tidyInviteMessage(value)].length > INVITE_MESSAGE_MAX;
}
