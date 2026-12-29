import type completed from "../../messages/en/create/reviewAndComplete/completed.json";
import type { CopiedNameHit } from "./copiedRuleDocument";
import { formatInviteCountWord } from "./parseInviteEmails";

type NoticeCopy = Pick<
  typeof completed,
  | "copyNameHitTitle"
  | "copyNameHitDescription"
  | "copyNameHitsTitle"
  | "copyNameHitsInOneEntry"
  | "copyNameHitsDescription"
  | "copyTeamPeople"
  | "copyTeamPeopleDescription"
>;

/** The notice on a new copy that some lines still name who it was copied from. */
export function copiedNameNotice(
  hit: CopiedNameHit,
  originalName: string,
  copy: NoticeCopy,
): { title: string; description: string } {
  const lines = hit.lines ?? 1;
  const count = formatInviteCountWord(lines);
  const name = hit.namesPeople
    ? copy.copyTeamPeople
    : (hit.name ?? originalName);

  let description = copy.copyNameHitDescription;
  if (hit.namesPeople) description = copy.copyTeamPeopleDescription;
  else if (lines > 1) {
    description = hit.isOneEntry
      ? copy.copyNameHitsInOneEntry
      : copy.copyNameHitsDescription;
  }

  return {
    title: (lines > 1 ? copy.copyNameHitsTitle : copy.copyNameHitTitle)
      .replace("{count}", count.charAt(0).toUpperCase() + count.slice(1))
      .replace("{name}", () => name),
    description: description
      .replace("{entry}", () => hit.entryTitle)
      .replace("{category}", () => hit.categoryName),
  };
}
