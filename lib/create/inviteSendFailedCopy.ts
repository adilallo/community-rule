import { formatInviteCountWord } from "./parseInviteEmails";

export function capitalizeCountWord(count: number): string {
  const word = formatInviteCountWord(count);
  if (word.length === 0) return word;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function formatInviteAddressList(addrs: string[]): string {
  const cleaned = addrs.map((addr) => addr.trim()).filter((addr) => addr.length > 0);
  if (cleaned.length === 0) return "";
  if (cleaned.length === 1) return cleaned[0];
  if (cleaned.length === 2) return `${cleaned[0]} and ${cleaned[1]}`;
  return `${cleaned.slice(0, -1).join(", ")} and ${cleaned[cleaned.length - 1]}`;
}

export function formatInviteSendFailedCopy(
  emails: string[],
  copy: {
    sendFailedTitle: string;
    sendFailedTitleOne: string;
    sendFailedDescription: string;
  },
): { title: string; description: string } {
  const addrs = formatInviteAddressList(emails);
  const count = emails.filter((email) => email.trim().length > 0).length;
  const title =
    count === 1
      ? copy.sendFailedTitleOne
      : copy.sendFailedTitle.replace("{count}", capitalizeCountWord(count));
  return {
    title,
    description: copy.sendFailedDescription.replace("{addrs}", addrs),
  };
}
