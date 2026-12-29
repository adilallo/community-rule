"use client";

import { useTranslation } from "../../../contexts/MessagesContext";
import type { InviteList } from "../../../../lib/create/inviteList";
import { formatInviteCountWord } from "../../../../lib/create/parseInviteEmails";

/** What the invite step's main button says. The long words need 640. */
export function SendInvitesLabel({
  list,
  isDone,
}: {
  list: InviteList;
  isDone: boolean;
}) {
  const t = useTranslation("create.reviewAndComplete.confirmStakeholders");
  if (isDone) return t("done");
  const count = list.notSent.length;
  if (count === 0 || list.waiting.length > 0) return t("sendInvitations");
  return (
    <>
      <span className="md:hidden">{t("sendAgain")}</span>
      <span className="max-md:hidden">
        {count === 1
          ? t("sendAgainOne")
          : t("sendAgainMany").replace("{count}", formatInviteCountWord(count))}
      </span>
    </>
  );
}
